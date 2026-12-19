# Habitat shared authentication acceptance — 2026-12-19

Jesicat Platform access recovered via the intended linked account. Existing private habitat.workspaces table has RLS enabled and forced; four authenticated owner policies also exclude anonymous JWTs. Existing read/write invoker RPCs deny anon execute; authenticated execute is enabled. No new migration was required.

Rollback-only transaction used the single existing non-anonymous account as owner and a synthetic unregistered identity as the cross-owner caller. Verified create/read, duplicate create rejection, correct revision advancement, stale revision conflict, foreign-identity read and update returning no rows, anonymous JWT read denial. After rollback, zero Habitat workspaces remained. This is policy-level testing, not a second real-user account login.

Prepared scoped Hyper route, exactly matching production Habitat origin and ?habitat=1, isolated from all general Hyper actions. Existing Hyper provider verifies the JWT through the invoker RPCs and handles HttpOnly cookies. Adapter validates owner, revision, structure and UTF-8 size. Targeted Hyper adapter and origin tests passed 7/7. Full Hyper verification workflow and production release require approval per previous handover. No Hyper push or workflow started pending approval.

Habitat client handles session resumption on the same tab after reload, protects workspace close from stale in-flight results, fails closed, clears private workspace on 401, and links to Hyper's existing shared account settings/sign-out. 15/15 total local tests passed; deployed account flow still needs live acceptance.
