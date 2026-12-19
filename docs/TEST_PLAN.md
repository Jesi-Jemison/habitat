# Test plan
Executed: six Node synthetic tests covering address-only/unknown eligibility, dedup & separate units, price history, missing address queue, outside-range filter, CSV quoting/safe URLs, inspection date and conflicts. Syntax build passed.
Pending: mobile Safari/Chrome and desktop visual/manual tests, authenticated isolation and live account bridge, RLS adversarial tests, real email extraction and replay, route provider verification, calendar duplicates, household roles, secure ingestion, source terms, production release.

Browser smoke check on first deployed candidate: desktop 1865px page had no document overflow; 390px viewport had no overflow and 352px add-property dialog with all field labels. Navigation and device workspace opening passed. No Safari/native device or authenticated writes verified. Two additional synthetic tests for manual plain-email extraction and configurable score weights pass (8/8 total); updated candidate still needs browser recheck.


Continuation: existing 8/8 test baseline reproduced, plus three source/provenance/replay/non-listing URL tests passed (11/11), syntax build passed. The new UI and the cloud/authentication path still require live acceptance; no claim of end-to-end or automated success.
