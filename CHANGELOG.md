# Changelog

## v0.1.0 candidate (2026-12-19)
- Address-only register, unknown field preservation, exact address deduplication and missing-address review.
- Manual entry, pasted CSV/JSON, card/table, favourites, comparison, application statuses, date-based inspection agenda and directions.
- Separate attendance and agent registration; route uncertainty displayed.
- Dedicated owner-private schema migration and proposed account adapter. External services not yet verified.
- Add configurable score weights and review-before-import plain text/simple EML extraction.

- Added discovery source registration and subscription/receipt tracking, reviewed manual email history and listing provenance, and normalized exact-message replay protection. Unverified arbitrary email URLs are no longer auto-extracted as rental listings.

- Improved shared account session handling and added tests for a scoped integration adapter. Added read-only email staging transport and tests; not active or scheduled.
