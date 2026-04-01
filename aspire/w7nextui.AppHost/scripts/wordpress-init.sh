#!/usr/bin/env bash
# Keep compatibility with /bin/sh if script is invoked via sh -c.
# Use only options that are widely supported in POSIX sh (no pipefail, no -u in some minimal shs).
set -e
WP_PATH=/var/www/html
READY_MARKER="$WP_PATH/.aspire-wordpress-ready"

# Ensure wp-cli is available in container (official WordPress images may omit it)
if ! command -v wp >/dev/null 2>&1; then
  echo 'wp-cli not found, installing...'
  curl -sS https://raw.githubusercontent.com/wp-cli/builds/gh-pages/phar/wp-cli.phar -o /usr/local/bin/wp
  chmod +x /usr/local/bin/wp
fi

# Start the official entrypoint process in the background to initialize WordPress files and config.
/usr/local/bin/docker-entrypoint.sh apache2-foreground &
APACHE_PID=$!

# Wait until WordPress codebase is present (populated by entrypoint init process).
until [ -f "$WP_PATH/wp-load.php" ]; do
  echo 'WordPress files not present yet, waiting...'
  sleep 2
done

# Ensure WordPress is installed and reachable via WP CLI
if ! wp core is-installed --path=$WP_PATH --allow-root >/dev/null 2>&1; then
  echo 'WordPress not installed; running core install...'
  wp core install \
    --url="${WORDPRESS_URL:-http://localhost:8081}" \
    --title="${WORDPRESS_SITE_TITLE:-wordpress}" \
    --admin_user="${WORDPRESS_ADMIN_USER:-admin}" \
    --admin_password="${WORDPRESS_ADMIN_PASSWORD:-localadminpass}" \
    --admin_email="${WORDPRESS_ADMIN_EMAIL:-admin@example.com}" \
    --skip-email --path=$WP_PATH --allow-root
  echo 'WordPress core installation command finished.'
fi

# Poll for installation state (max 30 seconds)
for i in $(seq 1 15); do
  if wp core is-installed --path=$WP_PATH --allow-root >/dev/null 2>&1; then
    echo "WordPress core confirmed installed (attempt $i)."
    break
  fi
  echo "Waiting for WordPress core install to become ready (attempt $i)..."
  sleep 2
done

if ! wp core is-installed --path=$WP_PATH --allow-root >/dev/null 2>&1; then
  echo 'ERROR: WordPress core is still not installed after retries. See logs.'
  exit 1
fi

# Ensure plugins are installed and active (idempotent)
PLUGINS="akismet jetpack wp-graphql wp-graphql-jwt-authentication"
for plugin in $PLUGINS; do
  if ! wp plugin is-installed $plugin --path=$WP_PATH --allow-root >/dev/null 2>&1; then
    echo "Installing plugin: $plugin"
    wp plugin install $plugin --activate --path=$WP_PATH --allow-root || true
  else
    echo "Activating plugin: $plugin"
    wp plugin activate $plugin --path=$WP_PATH --allow-root || true
  fi

done

# Ensure WPGraphQL endpoint is available before proceeding
for i in $(seq 1 15); do
  if wp eval --path=$WP_PATH --allow-root 'echo defined("WPGRAPHQL_VERSION") ? "ok" : "missing";' 2>/dev/null | grep -q ok; then
    echo "WPGraphQL plugin is active (attempt $i)."
    break
  fi
  echo "Waiting for WPGraphQL to become active (attempt $i)..."
  sleep 2
done

if ! wp eval --path=$WP_PATH --allow-root 'echo defined("WPGRAPHQL_VERSION") ? "ok" : "missing";' 2>/dev/null | grep -q ok; then
  echo 'WARNING: WPGraphQL did not become active; verify plugin installation and activation.'
fi

# Optional custom plugins from env var (space separated)
if [ -n "$WORDPRESS_PLUGINS" ]; then
  for plugin in $WORDPRESS_PLUGINS; do
    if ! wp plugin is-installed $plugin --path=$WP_PATH --allow-root >/dev/null 2>&1; then
      echo "Installing plugin: $plugin"
      wp plugin install $plugin --activate --path=$WP_PATH --allow-root || true
    else
      echo "Activating plugin: $plugin"
      wp plugin activate $plugin --path=$WP_PATH --allow-root || true
    fi
done
fi

# Mark the install as complete so health checks can rely on it.
touch "$READY_MARKER"

# Keep the container running while the entrypoint child process continues.
wait $APACHE_PID


