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
PLUGINS="akismet jetpack advanced-custom-fields wp-graphql wp-graphql-jwt-authentication"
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

disable_schema_line="add_filter('acf/settings/enable_schema', '__return_true');"
FUNCTIONS_FILE="$WP_PATH/wp-content/themes/$(wp theme list --status=active --field=name --path=$WP_PATH --allow-root 2>/dev/null | head -n 1)/functions.php"
if [ -f "$FUNCTIONS_FILE" ]; then
  if ! grep -q "acf/settings/enable_schema" "$FUNCTIONS_FILE" 2>/dev/null; then
    echo "Enabling ACF schema in $FUNCTIONS_FILE"
    echo "\n// ACF Schema.org JSON-LD auto-enable" >> "$FUNCTIONS_FILE"
    echo "$disable_schema_line" >> "$FUNCTIONS_FILE"
  else
    echo "ACF schema already enabled in $FUNCTIONS_FILE"
  fi
fi

# Also set enable_schema at runtime for this init execution (if ACF is loaded) via WP CLI
if command -v wp >/dev/null 2>&1; then
  wp eval --path=$WP_PATH --allow-root "if (function_exists('add_filter')) { add_filter('acf/settings/enable_schema', '__return_true'); echo 'ACF schema filter added runtime'; }" || true
fi

# Determine ACF JSON source path (explicit > argument)
ACF_JSON_SOURCE="${ACF_JSON_PATH:-$1}"

if [ -z "$ACF_JSON_SOURCE" ]; then
  echo "[w7nextui-init] WARNING: ACF_JSON_PATH not provided"
  echo "[w7nextui-init] Skipping ACF JSON loading"
  ACF_JSON_SOURCE=""
elif [ ! -d "$ACF_JSON_SOURCE" ]; then
  echo "[w7nextui-init] WARNING: ACF JSON path does not exist: $ACF_JSON_SOURCE"
  ACF_JSON_SOURCE=""
else
  echo "[w7nextui-init] Using ACF JSON source path: $ACF_JSON_SOURCE"
fi

# Optional: determine destination only if you still want copy-based sync
if [ -n "$ACF_JSON_SOURCE" ]; then
  ACTIVE_THEME=$(wp theme list --status=active --field=name --path=$WP_PATH --allow-root 2>/dev/null | head -n 1 || true)

  if [ -n "$ACTIVE_THEME" ] && [ -d "$WP_PATH/wp-content/themes/$ACTIVE_THEME" ]; then
    ACF_JSON_DEST="$WP_PATH/wp-content/themes/$ACTIVE_THEME/acf-json"
  else
    ACF_JSON_DEST="$WP_PATH/wp-content/uploads/acf-json"
  fi

  mkdir -p "$ACF_JSON_DEST"
  echo "[w7nextui-init] ACF JSON destination path: $ACF_JSON_DEST"
fi

if [ -z "$FOUND_ACF_JSON_PATH" ]; then
  echo "[w7nextui-init] trying find-based fallback for acf-json folder"
  FOUND_FILE=$(find / -path '*/acf-json/*.json' -type f 2>/dev/null | head -n 1)
  if [ -n "$FOUND_FILE" ]; then
    FOUND_ACF_JSON_PATH=$(dirname "$FOUND_FILE")
  fi
fi

if [ -z "$FOUND_ACF_JSON_PATH" ]; then
  echo "[w7nextui-init] WARNING: ACF JSON source folder not found. Tried: $CANDIDATE_PATHS"
  echo "[w7nextui-init] no ACF JSON files loaded, please mount/copy your acf-json folder to the container and re-run."
  FOUND_ACF_JSON_PATH=""
else
  echo "[w7nextui-init] ACF JSON source path found: $FOUND_ACF_JSON_PATH"
  echo "[w7nextui-init] copying ACF JSON files into ACF destination folder"
  ls -l "$FOUND_ACF_JSON_PATH" || true
  cp -v "$FOUND_ACF_JSON_PATH"/*.json "$ACF_JSON_DEST/" 2>/dev/null || true
  echo "[w7nextui-init] copied files into $ACF_JSON_DEST"
  ls -l "$ACF_JSON_DEST" || true
fi

# ACF sync path: try ACF CLI then native ACF API fallback
if command -v wp >/dev/null 2>&1; then
  echo "[w7nextui-init] Checking ACF sync capabilities"

  # Primary: wp acf sync (when wp-cli/acf-command plugin exists)
  if wp help acf --path=$WP_PATH --allow-root >/dev/null 2>&1; then
    echo "[w7nextui-init] Running wp acf sync"
    wp acf sync --path=$WP_PATH --allow-root
    sync_exit=$?
    if [ $sync_exit -eq 0 ]; then
      echo "[w7nextui-init] wp acf sync succeeded"
    else
      echo "[w7nextui-init] WARNING: wp acf sync failed with exit code $sync_exit"
    fi
  else
    sync_exit=1
    echo "[w7nextui-init] wp acf command not found; ACF CLI unavailable"
  fi

  # Secondary: use ACF PHP API directly if wp acf sync is unavailable/failed
  if [ $sync_exit -ne 0 ]; then
    echo "[w7nextui-init] Fallback: use wp eval to call ACF sync API"
    wp eval --path=$WP_PATH --allow-root 'if (function_exists("acf_sync")) { acf_sync(); echo "acf_sync() executed"; } elseif (function_exists("acf_get_local_field_groups") && function_exists("acf_import_field_group")) { $groups = acf_get_local_field_groups(); if (is_array($groups)) { foreach ($groups as $group) { if (is_array($group) && isset($group["key"])) { acf_import_field_group($group); } } echo "acf_import_field_group fallback executed"; } else { echo "acf_get_local_field_groups returned non-array"; } } else { echo "ACF sync API not available"; }' || true
  fi
else
  echo "[w7nextui-init] WARNING: wp-cli not available, skipping ACF sync"
fi

# Debug: list WP ACF field groups in DB
if command -v wp >/dev/null 2>&1; then
  echo "[w7nextui-init] ACF field groups in DB (post_type=acf-field-group):"
  wp post list --path=$WP_PATH --post_type=acf-field-group --fields=ID,post_name,post_title --allow-root --format=table || true

  # Ensure all ACF fields are exposed in REST API
  echo "[w7nextui-init] Enabling ACF show_in_rest for all field groups and fields"
  wp eval --path=$WP_PATH --allow-root '
    add_filter("acf/rest_api/field_settings/show_in_rest", "__return_true");
    $groups = acf_get_local_field_groups();
    if (is_array($groups)) {
      foreach ($groups as $group) {
        if (isset($group["key"])) {
          $fields = acf_get_fields($group["key"]);
          if (is_array($fields)) {
            foreach ($fields as &$field) {
              $field["show_in_rest"] = 1;
            }
          }
        }
      }
    }
    echo "ACF REST show_in_rest set via filter.";
  ' || true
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


