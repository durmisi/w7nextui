# ACF Schema JSON-LD Integration Guide

This document describes how to manage ACF Pro 6.8+ Schema.org JSON-LD configuration for the w7nextui site.

## Source files

The ACF local JSON field definitions are stored in:

- `aspire/w7nextui.AppHost/acf-json/homepage-sections.json`
- `aspire/w7nextui.AppHost/acf-json/project-details.json`
- `aspire/w7nextui.AppHost/acf-json/options.json`

Each file now includes:

- `acf_schema` top-level block (`enabled: true`, `schema_type: <SchemaType>`)
- `schema_property` on fields, mapped to Schema.org properties like `headline`, `description`, `image`, `url`, `telephone`, `sameAs`, etc.

## Adding Custom Post Types and Taxonomies

The platform bootstrap already supports custom post type and taxonomy registration in `aspire/w7nextui.AppHost/scripts/wordpress-init.sh` via `functions.php` injection. The ready-made example registers:

- `w7nextui_project` as custom post type
- `w7nextui_project_category` as taxonomy

If you want to add your own, either edit your theme's `functions.php` or add one of these WP-CLI snippets in a custom mu-plugin:

```php
add_action('init', function () {
  register_post_type('your_cpt', [
    'label' => 'Your CPT',
    'public' => true,
    'supports' => ['title', 'editor', 'thumbnail', 'excerpt', 'custom-fields'],
    'show_in_rest' => true,
  ]);

  register_taxonomy('your_tax', 'your_cpt', [
    'label' => 'Your Taxonomy',
    'hierarchical' => true,
    'show_in_rest' => true,
  ]);
});
```

Then create or update ACF field group location to `post_type == your_cpt` and/or `taxonomy == your_tax`.

## Flexible config approach (preferred)

The init script now supports external configuration from:

- `aspire/w7nextui.AppHost/scripts/custom-post-types.json`
- `aspire/w7nextui.AppHost/scripts/custom-post-types.sh` (load custom shell logic)

For next dev iteration, you can manage post types/taxonomies purely in JSON and avoid embedding registration code directly in `wordpress-init.sh`.

## Live ACF settings that enable this feature

In WordPress (theme or mu-plugin):

```php
add_filter('acf/settings/enable_schema', '__return_true');
```

In ACF admin:

1. ACF -> Post Types -> select your post type
2. Enable "Auto JSON-LD"
3. Map each field in the field group to a Schema property via the "Schema Property" dropdown

## Workflow to update `acf-json` files

1. Edit field group in WP admin.
2. Save and allow ACF local-json sync into `.acf-json` folder.
3. Copy resulting JSON to `aspire/w7nextui.AppHost/acf-json/` and commit.
4. If needed, manually set `acf_schema` and `schema_property` values to polish mapping.

## Validate output

1. Load a page containing these field groups.
2. Inspect page source for `<script type="application/ld+json">`.
3. Validate via https://validator.schema.org and https://search.google.com/test/rich-results.

## Helpful references

- https://www.advancedcustomfields.com/resources/acf-pro-6-8-beta-2-schema-org-json-ld-testing-guide/
- https://schema.org/
- https://validator.schema.org/
- https://search.google.com/test/rich-results
