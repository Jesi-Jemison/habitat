# Roadmap

## Verandah · approved 19 December 2026

- [x] Shared identity, local fonts, day/night controls, labelled SVGs, regional artwork, mobile sheets and keyboard focus.
- [x] Today, Discover, Saved, Plan and More. Keep every legacy hash route, workspace choice and lock action. Expose Sources & imports in More and the desktop sidebar.
- [x] Sydney inspection summary, recent eligible homes, configured regions, reversible session hiding, attribute comparison, filters, application tracking and planning tabs.
- [x] Integrate with the enrichment baseline (223ef38). Keep agency contacts, original and floorplan links, inspection metadata, travel fields, AC evidence, two-bathroom preference and existing source/ingestion history. No record migration. Theme uses only habitat.theme. Hiding resets on lock or reload.
- [x] Preview checks: Today at 320/390/430, 768 and desktop widths. Mobile Discover, Plan, Saved, More and Sources & imports. Day/night switch. Synthetic flows verified unchanged sources and ingestion history.
- [ ] Verify VoiceOver and TalkBack on physical devices.
- [ ] Media and provider follow-up: introduce licensed listing-photo metadata and accessible galleries once real imagery is available. Use regional illustrations meanwhile. Require coordinates/provider verification for embedded maps, scheduled delivery verification for alerts and authenticated acceptance for shared accounts. Keep external directions and manual mail review available.
- [ ] Keep the agency directory, ten independent subscriptions, verified delivery, automated intake and 50-candidate coverage per region on the discovery track. UI completion does not certify any delivery, ingestion run or source count.

Rollback the design through its merge commit only. Retain newer discovery changes, all saved criteria and stored workspaces.

### Existing delivery history


| Phase | Status / next executable step |
|---|---|
| 0 Foundation | Public repo created; shared Supabase project and Hyper bridge investigated. Verify deployment, account route, private schema, Hyper registration. |
| 1 Discovery | Manual entry and structured imports implemented/tested locally. Actual subscriptions, agency directory, initial collection, Gmail labels/filter setup pending authenticated browser access. |
| 2 Core | Device-mode overview, register, detail, favourites and comparison implemented. Cloud sync, shared household, embedded map and responsive visual test pending. |
| 3 Inspections | Session status, date-specific sorted agenda, manual inter-stop duration and timing warnings built. Route optimisation, maps, itinerary sharing, calendars and actual routing pending. |
| 4 Automation | Gmail OAuth, mail extraction, source adapters, queue, ingestion endpoint and real alert tests not completed. No schedules active. |
| 5 Location | Google Maps directions link only; Locus, predicted Saturday driving, Central transit data, cache and estimates pending. |
| 6 CRM | Application status selector and general notes built; agent directory, application history, reviews and integrations pending. |
| 7 Intelligence | Provider access, scoring weight editing, market analysis and notifications pending. |
| 8 Release | Six synthetic core tests pass, JS syntax build passes. Full mobile/desktop, production auth, RLS, real ingestion, monitoring verification outstanding. Never activate monitoring before all specified gates. |

Update: first production build Ready and deployment URL browser-verified, external DNS configured but custom HTTPS outstanding. Manual reviewed text/simple EML import and configurable scoring weights implemented and tested. Hyper registration attempted but not persisted. Dedicated Gmail account found; authorised tab switch needs user assistance. Shared account bridge, household schema and real source subscriptions remain release blockers.

Latest status: custom production URL verified HTTP 200. Hyper registered as Active (habitat-810b2992, persisted). Gmail parent + nine nested labels verified. Domain Sutherland Shire search confirmed exact price and bedroom filters; daily alert registration needs user completion of account sign-up/consent, then actual delivery verification. No live automated ingestion. Next: safe reviewed Hyper bridge deployment, test account isolation, Domain account registration and remaining platform searches, Gmail OAuth.


### 2026-12-19 continuation
- Domain: Sutherland Shire, two or more bedrooms, $600–$850/week, daily alert activated using dedicated mailbox; 126 results at verification. Initial broader alert deleted and replaced; no duplicate broad subscription remains. Actual alert delivery and sender not yet verified.
- Discovery: editable source register and reviewed manual email history, SHA-256 replay prevention and per-listing provenance implemented. Existing device/account workspace formats remain backward compatible.
- Gmail: mailbox access and all existing labels verified; Google Domain sign-in notice received, not a rental alert. No speculative sender filters. OAuth and server automation remain blocked until authorised.
- Shared account: recovered existing Hyper route and reviewed proposed Habitat bridge; no deployment of Hyper changes, no verified shared database access in current connector (only CMR projects visible). Do not touch CMR.

### Follow-up after account connections restored
- Major platform setup: all six saved searches active across Domain and Realestate.com.au; dedicated REA mailbox verified, saved-search email notifications on. Search register updated. Wait for real alert and verify sender; agencies remain pending.
- Shared platform SQL metadata and rollback tests passed. Existing schema retained. Prepared scoped Hyper adapter and client session/revision handling; deployment of Hyper bridge pending approval of its automatic verification workflow.
- Gmail: read-only transport and review staging prepared and tested but inactive; no approved sender yet, no real ingestion. Google Cloud current project inventory contains unrelated projects; dedicated API project setup pending owner decision. No paid resources or automation activated.


## Photography and location augmentation — 19 December 2026

- [ ] HAB-IMG-01: Audit current architecture, data and provider permissions. Baseline: shared revision 5 contains 42 properties; device workspaces may differ.
- [ ] HAB-IMG-02–05: Safely preserve listing media, implement gallery and backfill verified images with provider permissions.
- [ ] HAB-MAP-01–05: Select authorised map and geocoding providers; add verified location, discover, region and inspection maps.
- [ ] HAB-ENR-01–03: Integrate independent, resumable media and location enrichment with existing ingestion and account workspace.
- [ ] HAB-QA-01 / HAB-REL-01: Regression, accessibility, responsive and production acceptance; merge after refreshing main.

Keep subscription schedules, device/account workspaces, manual selections, transport data and concurrent changes intact. No unverified provider access, listing matches or travel times.

### Manual photo foundation — branch only
- Implemented a user-reviewed listing-photo association, display on cards, a simple gallery, and regional artwork fallback for expired covers. The user must confirm the listing identity and permission; no acquisition or backfill is automated.
- Synthetic tests cover exact listing matching, URL validation, duplicate links and preservation during repeat imports. 25 tests and syntax build passed locally.
- Outstanding before release: browser and accessibility checks, CSP/privacy review, account-sync verification, real licensed images, image acquisition, floorplans, maps, geocoding and full acceptance. Local browser test could not run because the installed Chromium wrapper has no executable. Keep the PR in draft.

### Domain adapter checkpoint
- Added an inactive, server-side Domain Listings Management candidate adapter with explicit access gate, fixed API host, exact listing ID and full-address checks, image-host restrictions, separate floorplans and unverified coordinates. It makes no workspace writes and is not connected to an ingestion job. No live API access or image rights have been verified.
- Domain documents listing-read scopes and agency-level access for full listing details: https://developer.domain.com.au/docs/latest/apis/pkg_listing_management/references/listings_get/ and https://developer.domain.com.au/docs/latest/apis/pkg_listing_management/guides/agency-authorisation/.
- On a Vercel preview, synthetic device-only property and photo entry were exercised, with layout checked at 320px and 390px. This is not real photo, account sync, cross-browser or full responsive acceptance. Added unavailable-image handling after preview. 27 Node tests and build passed locally.
- Shared workspace observed at revision 26 while parallel discovery continued. Do not replace it with a stale snapshot. No production record writes or schedule changes were made.

### Location and provider review
- Added manually checked/approximate coordinate fields bound to the current property address, external map link, and tests for stale addresses and repeat-import preservation. Approximate locations are never fed into travel calculations. Synthetic preview save and display verified in device-only mode; interactive maps and geocoding remain unimplemented.
- Domain's documented free Listings Management package is for agency/CRM integrations; no free entitlement for personal cross-agency rental search and image rights has been established. Developer registration requires a corporate email. Contact Domain before relying on access. See https://developer.domain.com.au/docs/latest/support/faq/ and https://developer.domain.com.au/docs/latest/apis/pkg_listing_management/.
- Maps options: MapTiler offers free API keys with quotas and attribution requirements; Google Maps Embed has no usage charge but needs an API key and billing account. Provider terms, geocoding retention and approval remain open. No paid plan activated.
- 29 Node tests and build pass. No live workspace or scheduled automation changed.

### Key-free map and alert investigation
- Added an opt-in OpenStreetMap share iframe for manually checked property coordinates. Exact locations receive a pin; approximate locations use a wider area with no pin. The map only loads after a user action and displays attribution. Existing external directions remain available.
- Preview test with a synthetic approximate location: direct navigation to the OSM embed displays zoom controls, but the embed inside Habitat displayed a browser-blocked error. Cause is not yet established; do not merge or claim the map works until the frame and tile requests are verified in the deployed environment.
- The dedicated mailbox has genuine Domain alerts for all three regions. One inspected HTML alert has image elements, but images include potential tracking and no property/photo association, image rights or automatic import has been verified. Do not reuse links until identity, privacy and permitted usage are checked; do not disturb alert scheduling or mailbox state.
- 30 Node tests and syntax build pass locally. No production property data was modified. User intends a solution without the Domain API; the experimental API adapter remains inactive.

### TfNSW transport integration checkpoint
- A separate Hyper draft provides an owner-scoped lookup using the server-only TfNSW key. Habitat has a manual transport check for a future weekday arrival by 8:30am Sydney time, saving the planned building-address estimate only when the workspace revision and address remain unchanged.
- Synthetic tests cover address matching, account failures, Sydney reference dates and preserving other property fields. Live TfNSW connectivity, provider response matching, rate controls, account-to-account isolation, preview and production acceptance and bulk enrichment remain outstanding. The key is never included in client code.
- The photography and map branch remains intact. The embedded map preview issue and permissions for real listing photographs still require resolution; do not claim either is complete.

### Release verification update
- In the connected Chrome browser, an opt-in OpenStreetMap embed loaded map tiles and zoom controls for a synthetic approximate location in the combined preview. The earlier blocked result in another preview environment remains an environment-specific limitation; map coverage depends on checked coordinates.
- A database-backed transport quota was deployed after a rollback-only test: per-account and global request limits are checked atomically. The Hyper adapter fails closed if the quota service is unavailable. Live TfNSW journey validation is still required.
- Photography still uses user-reviewed exact-listing URLs; automated rights-cleared acquisition and backfill are not implemented.

### Phase 2 continuation · 20 December 2026
- Filtered area map for Discover, Saved, regional candidates and the selected inspection day. Derive approximate areas locally from a GeoNames locality index for the configured Sydney suburbs. Keep exact pins exclusive to checked locations. Keep the existing trip planner, filtering and scoring contracts.
- Stage matching, untracked Domain alert image references privately for review. Do not auto-load candidate URLs or treat an email as permission to reproduce a photograph. Preserve prior media, cover choices and import receipts. Show coverage in Sources & imports.
- Test duplicate handling, stale associations, filter parity, tile failure fallback, keyboard access and mobile sizing. Recheck main before merge. No new data service or schedule.

## 20 December continuation — transport and Gmail
- Created the dedicated OAuth web client using Google's official own-credentials authorization flow. Production-only client, secret, owner and mailbox settings are securely provisioned in Hyper; no credentials are committed. Consent is blocked by Google 403 tester access: the Audience table still has no saved tester after submission. Resolve the Audience save before retrying consent. Refresh-token provisioning and live Gmail stage remain pending. Testing mode is temporary; unattended ingestion must not be marked verified until durable authorization is secured.
- Added a user-initiated, bounded transit enrichment action for the current filtered Discover or Saved view. It checks at most five missing journeys per batch, skips already attempted unavailable results during the session, protects against workspace changes, saves only planned results and stops on provider, rate-limit or account failures. Individual retries remain possible. The merged 45-test suite and syntax checks pass. Production verification follows deployment. Exact locations, listing availability, verified media and permanent Gmail authorization remain open.

### Production verification follow-up
The bounded batch release is deployed and verified on the signed-in production workspace; successive batches saved genuine provider-confirmed planned journeys and kept unavailable results unknown. Regional Domain alerts have been reviewed against canonical listing pages and new nonduplicate records imported. The dedicated OAuth test user now appears in the Google Cloud Audience table and Google accepts the account as an invited tester. The consent warning is awaiting explicit mailbox authorization; no refresh token is installed and recurring Gmail intake remains disabled. Current private coverage is available in the app, not this repository. Do not widen the audience or authorize any other mailbox. The verified map and photo-suggestion changes from the intervening release were preserved. Continue exact-coordinate, approved photo, listing and transport coverage work.

### Dedicated Gmail live activation
Google accepted the dedicated tester's explicitly authorized read-only consent. The refresh token and other connection settings were installed as protected production-only values in Hyper; the connection was redeployed and the actual Gmail stage returned genuine approved-sender messages. Their HTML-only format initially yielded no candidates; Hyper now safely extracts visible HTML table text without loading external media, executing markup or storing tracking URLs. Retest real alert candidates after deployment. The property import normalizer now handles common NSW separator and street-suffix variations while retaining the original unit, address and checked journey/media identity. 46 frontend tests and 13 targeted integration tests pass. Testing-mode authorization expires; durable production audience configuration and recurring automation are pending. All credentials remain outside Git.

### Live Gmail acceptance and OAuth policy pages
Production testing confirmed live HTML alert candidate extraction, two reviewed imports with valid canonical listings, and message-receipt replay exclusion. One single-property alert format remains unsupported; it can be reviewed manually. TfNSW batch enrichment has saved additional verified planned journeys in production. Public informational, privacy and terms pages are now provided for the private Gmail app; the owner has explicitly authorised limited-audience production OAuth with the existing server-side owner and mailbox restrictions. Google branding and post-publication token behaviour still need verification. No unattended ingestion enabled; exact locations, photo reviews, current listing verification and remaining transport coverage stay open.

### OAuth production audience confirmed
The authorised private OAuth project now shows In production (External, unverified, one consenting user). The public app introduction, privacy policy and terms links were deployed and verified; branding was saved. The server still rejects any Jesicat account other than the configured owner and any Google profile other than the dedicated mailbox. A live mailbox check after publishing succeeded and correctly excluded receipts for processed messages. Google retains a restricted-scope verification warning; the deployment is intended solely for personal use, not general distribution. The installed refresh credential was originally issued while Testing: do not infer its seven-day lifetime was extended by publishing. Re-authorize offline access once production consent has propagated, replace the protected refresh credential, and verify the new grant before enabling scheduled intake. Preserve the current working credential until its replacement is verified. Final rerun: 46 Habitat tests, syntax build and 13 targeted Hyper integration tests pass. Remaining enrichment: verified exact coordinates, reviewed media, remaining journey checks and listing availability, additional sender verification and unsupported alert formats. No automatic data writes or jobs are enabled.

### 21 December — scheduled Gmail intake operational
The dedicated read-only production OAuth grant has been reissued and live-tested; the token exchange did not return a seven-day refresh expiry. It is not a guarantee against future revocation. Hyper now has a protected daily schedule (00:00 UTC), a separate authenticated background identity and invoker-RPC queue; no anonymous access, owner impersonation or service-role key. Rollback-only RLS checks demonstrated scheduler candidate insertion, duplicate exclusion, owner-only candidate read and no owner-workspace read by the job identity. The first unattended production run on 21 December completed successfully. Habitat provides Review scheduled alerts alongside manual Gmail checks, displays last-run status, and excludes reviewed message receipts. Scheduled candidates are not verified listings: confirm direct canonical listing URLs before saving. The queue shows the recent 14-day window; physical expiry needs a verified cleanup job. Additional sender verification is conditional on genuine received messages. Remaining gates: user-interface live acceptance, full property enrichment, exact coordinates and permitted photography. Test rerun: 46 frontend tests and 16 targeted Hyper tests passed. Keep all account identifiers and credentials out of Git.

### Scheduled alert format follow-up
Hyper’s featured-home parser now handles the Domain single-property subject format, including already-staged rows whose body yielded no candidates. It preserves explicit unit and full NSW address, while leaving price, attributes and canonical URL unknown for review. Both main-branch production releases are Ready. The database confirms the first scheduled run and matching staged subject format; 46 Habitat tests, the syntax build and 17 targeted Hyper tests pass. The signed-in review screen could not be reconfirmed in the current browser because the shared session returned to the workspace sign-in screen; previous authenticated acceptance remains historical, not a new acceptance. No new rental-alert sender has been validated from a genuine incoming alert; do not activate unverified senders. Exact point enrichment needs owner authorization for a scoped official NSW address-point lookup and must distinguish property centroids from true building points. Photo candidates must not be represented as reviewed or displayed without verified exact-listing match and permission. Listing availability and remaining journey coverage are still open. No private property, mailbox or account details are committed.
