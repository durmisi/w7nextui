# w7nextui

[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Docker Compose](https://img.shields.io/badge/Docker%20Compose-v2+-blue.svg)](https://docs.docker.com/compose/)
[![Next.js](https://img.shields.io/badge/Next.js-16.2+-black.svg)](https://nextjs.org/)
[![WordPress](https://img.shields.io/badge/WordPress-6.6+-blue.svg)](https://wordpress.org/)

A practical headless WordPress starter for developers and agencies.

Combine WordPress scripting, Docker automation, and a Next.js frontend to build a clean JAMstack workflow where content editors stay in WordPress and developers ship fast, modern sites.

## Why this stack

This repo is built for teams that want:

- a familiar WordPress CMS for content editing
- a modern React frontend with SEO-friendly rendering
- GraphQL-driven content delivery
- Docker Compose orchestration for local development
- an agency-ready platform for faster prototypes and handoffs

By separating the backend CMS from the frontend, you get the best of both worlds: WordPress content management and Next.js performance.

## What this project includes

- `docker-compose.yml`: starts `mysql`, `wordpress`, `phpmyadmin`, and `nextjs`.
- `scripts/wordpress-init.sh`: bootstraps WordPress, installs plugins, enables WPGraphQL, registers custom post types, and syncs ACF field groups.
- `scripts/wordpress-config.json`: default site config, admin credentials, and plugin list.
- `ui/`: Next.js app using Apollo Client to fetch WP GraphQL data.
- `ui/lib/graphql/queries.ts`: GraphQL schema queries for posts, projects, landing pages, and slugs.
- `ui/components/ClientBlogList.tsx`: live blog feed built from WP GraphQL data.

## Architecture

- **WordPress** runs as a Docker container and uses `wp-graphql` to expose content.
- **MySQL** stores WordPress data.
- **phpMyAdmin** provides optional database access.
- **Next.js** renders pages on `localhost:3000` and fetches content from WordPress GraphQL.

### Stack flow

1. WordPress starts in Docker and boots with `scripts/wordpress-init.sh`.
2. The script installs and activates plugins, including `wp-graphql`, `advanced-custom-fields`, and project-specific mu-plugins.
3. Next.js connects to WordPress via the GraphQL endpoint and renders the frontend.
4. Content updates in WordPress are reflected on the Next.js site via GraphQL queries.

## Quick start

```bash
git clone <your-repo-url>
cd w7nextui
docker compose up -d --build
```

### Open the services

- WordPress: `http://localhost:8081`
- WordPress Admin: `http://localhost:8081/wp-admin`
- phpMyAdmin: `http://localhost:8082`
- Next.js: `http://localhost:3000`

### Default WordPress credentials

- Username: `admin`
- Password: `localadminpass`

> The WordPress container uses `scripts/wordpress-config.json` and the bootstrap script to auto-install WordPress, install plugins, and sync ACF field groups.

## Content workflow for developers and agencies

1. Add or edit content in WordPress admin.
2. Publish blog posts, projects, or homepage sections.
3. Next.js loads the content from WP GraphQL and shows it on the frontend.

This is the JAMstack workflow in action: WordPress supplies content, while Next.js provides the performant rendered experience.

## Live GraphQL-powered blog

The blog page screenshot at `docs/blog.png` shows the frontend consuming WordPress posts through GraphQL and rendering a live archive page.

![Blog list powered by WP GraphQL](docs/blog.png)

### Example GraphQL query

The frontend uses queries like `GET_ALL_POSTS` in `ui/lib/graphql/queries.ts`:

```graphql
query GetAllPosts {
  posts(first: 100, where: { orderby: { field: DATE, order: DESC } }) {
    nodes {
      id
      title
      slug
      excerpt
      date
      author {
        node {
          name
        }
      }
      categories {
        nodes {
          name
          slug
        }
      }
      tags {
        nodes {
          name
          slug
        }
      }
      featuredImage {
        node {
          sourceUrl
          altText
        }
      }
    }
  }
}
```

## Developer workflow

### Run the full stack

```bash
docker compose up -d --build
```

### Optional frontend development

```bash
cd ui
npm install
npm run dev
```

### Where to edit

- Frontend pages: `ui/app/`
- Components: `ui/components/`
- GraphQL queries: `ui/lib/graphql/queries.ts`
- WP bootstrap logic: `scripts/wordpress-init.sh`
- Custom post types: `scripts/register-cpt.php`
- ACF configuration: `scripts/acf.php`

## Deployment guidance

- Deploy the Next.js frontend to platforms like Vercel, Netlify, or any Node.js host.
- Keep WordPress containerized for CMS editing, or migrate it to a managed WordPress host that supports WPGraphQL.
- Separate frontend and backend deployments for better scalability and agency delivery.

## Notes for agencies

- Use WordPress for client content editing and preview.
- Use Next.js for modern, brand-safe frontend presentation.
- Use Docker Compose for a reproducible local environment.
- Add new custom post types and ACF fields without changing the frontend rendering model.

## License

MIT License. See `LICENSE`.
