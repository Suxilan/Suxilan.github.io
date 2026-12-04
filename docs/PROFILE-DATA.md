# Profile data form

The public profile source is `src/content/profile/suxilan.yml`. Empty arrays are valid and are not rendered.

Fill only facts approved for public display:

- `role`, `location`, `summary`: optional short factual fields.
- `current`, `interests`: lists of short owner-written statements.
- `education`, `experience`, `projects`: records with `id`, `title`, optional `organization`, `start`, `end`, `location`, `summary`, `links`, `featured`, `visible`, and numeric `order`.
- `featured: true` allows a record to appear on About and, when selected, the homepage.
- `visible: false` keeps a record in the source without publishing it.
- Higher `order` values appear first.

Example structure for copying only; do not publish the example as personal data:

```yaml
experience:
  - id: stable-record-id
    title: Role title
    organization: Organization
    start: YYYY-MM
    end: Present
    location: City
    summary: A factual owner-written description.
    links: []
    featured: true
    visible: true
    order: 100
```
