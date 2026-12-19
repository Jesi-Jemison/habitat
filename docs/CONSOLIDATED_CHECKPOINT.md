# Habitat — consolidated continuation checkpoint

## Completed implementation
- Verandah, discovery source register, reviewed manual mail import, account adapter, manual listing media and location panels, and planned transit lookup are incorporated from the merged pull requests.
- Personal ratings (1–5 or unrated) are separate from automated suitability and are preserved on repeat listing imports. Shortlist controls, availability/type/saved/rating and maximum travel-time filters, precise inspection ordering, configured driving origin, and a ranked top-50 regional candidate view have been implemented.
- All 36 automated tests and expanded JavaScript syntax checks passed locally. No database migration is required for these backwards-compatible optional workspace fields.

## Release gates and next executable tasks
1. Confirm production deploy of the current main commit and verify real authenticated workspace load and rating persistence on mobile and desktop; never modify an existing property during QA unless authorised and reversible.
2. Verify actual server-side TfNSW response, then controlled, revision-safe enrichment. Check existing environment configuration before requesting a key. Do not invent journey estimates or use approximate coordinates as exact.
3. Verify a genuine rental alert, expected sender and approved dedicated-mailbox scope. Stage and review real alert ingestion; demonstrate idempotence, ownership and conflict protection before enabling recurring processing.
4. Fill regional candidate shortfalls using permitted sources, verify availability changes, and backfill rights-cleared listing photos, genuine floorplans, checked coordinates, driving and public transport durations. Domain API access is not required or assumed.
5. Complete filtered multi-marker map and consistent cross-view filters; assess mobile, tablet and desktop layouts and accessibility. Confirm directions and media fallbacks.
6. Review branch ancestry and equivalent squash-merged content before deleting any old branches. Preserve unique work. Keep release and handover documentation current.

This is a partial engineering checkpoint, not final production acceptance. Existing property and mailbox records, private data counts, private provider details and credentials must stay out of this public repository. Earlier documentation is historical; use this checkpoint for current implementation priorities.

## Production acceptance follow-up
- Production release was Ready and the custom domain rendered the new interface. Existing shared account loaded; a reversible personal rating save persisted after reload and was restored. Availability filtering returned the expected recorded-available set. Discover had no horizontal document overflow at 390, 768 and 1440 px. This is scoped regression acceptance, not exhaustive device or accessibility QA.
- A live authenticated transport check returned an unavailable result. No unsupported duration was stored. Added explicit, allowlisted transport failure reasons; the expanded 37-test suite and syntax build pass. Next run another real check with a different exact listing; identify whether address resolution, Central stop resolution or journey matching is blocking it. Do not assume provider success from a successful HTTP request.
- The previous checkpoint's remaining data coverage, ingestion, multi-marker maps and branch reconciliation gates are still outstanding.

### Final production transport retest
The deployed diagnostic interface was retested against another real listing. The service returned `journey-outside-reference`: a journey was available to the adapter but did not satisfy the chosen Sydney weekday arrival cutoff. Do not loosen the cutoff or save an inaccurate result. Next inspect the provider's actual planned-time semantics and evaluate all returned journey alternatives before choosing a valid on-time result; verify against the independent planner. Keep request quota enforcement and owner isolation intact.

## Transport and Gmail continuation
- Hyper transport adapter now evaluates all scheduled alternatives, rejects timezone-ambiguous timestamps, and uses a bounded earlier-query fallback without changing the 08:30 Sydney cutoff. A real production journey was successfully saved and displayed. Further property backfill and independent comparison remain outstanding; do not fabricate results.
- Verified a real dedicated-mailbox alert and completed the reviewed manual intake with a durable import receipt and source verification. A direct Gmail API test remains pending. Google OAuth branding and limited testing audience were configured with owner approval; only the read-only Gmail scope is selected; no primary mailbox has been authorized.
- Added an owner-verified, fail-closed Gmail staging route and frontend review flow. It checks the exact expected mailbox, approved active senders and prior message IDs; never stores tracking links or raw mail; requires complete addresses and canonical listing URLs before reviewed import. No autonomous jobs are enabled. Synthetic endpoint and candidate tests pass; Habitat suite now has 38 passing tests and syntax build passes.
- Remaining Gmail activation: create dedicated OAuth web client, complete the owner's dedicated-mailbox consent, install the resulting credentials into private server configuration (HABITAT_GMAIL_CLIENT_ID, HABITAT_GMAIL_CLIENT_SECRET, HABITAT_GMAIL_REFRESH_TOKEN, HABITAT_GMAIL_OWNER_ID, HABITAT_GMAIL_MAILBOX). Never commit credentials or private user IDs. Testing-mode refresh tokens can expire after seven days; review Google's personal-use verification guidance and security requirements before unattended production operation. Verify real API response and duplicate-safe import before recurring automation.
- Discovery and enrichment remain open: verify remaining alerts, regional coverage, current status, gallery rights and checked coordinates. Retain old branches until their unique work is accounted for.
