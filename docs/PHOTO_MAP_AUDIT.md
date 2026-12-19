# Photography and mapping audit

Checkpoint: 19 December 2026. Branch started from main commit 143876bd7a7e617efd007a30b8f131201afcffa5 after the transport adapter landed. Main and production data may continue to change; recheck before implementation and merge.

## Existing state

- Habitat is a dependency-free static ES-module app. It stores the shared account workspace as a revisioned JSON snapshot and also supports independent browser-local workspaces. The shared snapshot is not necessarily the only property collection.
- During this audit the shared workspace grew from 42 to 48 properties while the discovery work continued. A read-only aggregate found no media or coordinate fields under common field names and 15 nonempty floorplan links. A floorplan link is not evidence of a verified floorplan image. Do not assume these counts remain current.
- `cleanRecord` deliberately selects fields, so new fields must be incorporated explicitly; existing imports and property editing must retain user-curated media and locations. Deduplication currently uses normalised address. Media matching additionally needs confirmed listing identity and must never rely on address similarity alone.
- The current Content Security Policy permits images only from the app and data URLs. Any external image or map integration requires a deliberate, narrowly scoped CSP and privacy review. The app currently sends `Referrer-Policy: no-referrer`.
- Existing Verandah cards use region artwork, and external directions are available. The transport adapter is separate and no verified transit duration should be replaced by a map integration.
- Local baseline after recovering the exact repository tree: 22 Node tests pass and `npm run build` succeeds. This is not production or end-to-end acceptance.

## Provider constraints

- OpenStreetMap's standard tile servers are best-effort and subject to attribution, caching and usage conditions; their policy requires a valid Referer from websites, conflicting with Habitat's existing no-referrer policy. Do not simply enable those tiles or bulk-download them. https://operations.osmfoundation.org/policies/tiles/
- MapTiler documents hosted maps and geocoding, but provider terms, coordinate retention, Australian address performance, free-tier limits, account setup and disclosure remain to be assessed before choosing it. https://docs.maptiler.com/cloud/api/geocoding/
- Domain API data access depends on the package and access granted. Listings management access does not by itself establish a right to acquire, cache or redistribute third-party rental listing photographs. Verify the exact read API, access, attribution, and image storage rights. https://developer.domain.com.au/docs/latest/conventions/access/

## Next steps

1. Inspect live app and current workspace revision and inventory the distinct local workspaces without overwriting either. Check active branches and main again.
2. Confirm permitted listing image and geocoding sources, rates, retention and privacy; avoid paid activation without approval. Select a mapping provider only after these checks.
3. Design additive, revision-safe enrichment with provenance, confidence, retries and manual overrides. Validate compatibility with `cleanRecord`, import/update, edit, exports and account synchronisation; never let enrichment failure block an import.
4. Verify a representative cross-region sample against the exact listing before any resumable backfill. Do not publish raw private addresses in this public repository.
5. Implement Verandah UI, tests, accessible mobile/desktop checks, production verification and a handover to the discovery workstream. Refresh against main before release.

No image retrieval, geocoding, live backfill or changes to subscriptions, schedules or property data were performed during this audit.
