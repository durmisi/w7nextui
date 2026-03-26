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
