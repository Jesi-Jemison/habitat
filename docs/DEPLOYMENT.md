# Deployment
Public repository Jesi-Jemison/habitat. Target habitat.jesicat.online on existing Jesicat Vercel team. Use normal Git or direct deployment; no Actions. Static output public; npm run build validates modules. Account mode is intentionally fail-closed pending separate Hyper bridge release. Verify deployed URL and record deployment ID; do not claim private cloud readiness until authenticated tests pass.

Vercel project ID prj_RBsLuzNc0kV7r6pglNOcsFbW8WoM created. Shared DB migration applied and access metadata verified. The Hyper module is a proposed integration, not an active endpoint.

First candidate deployment: dpl_7w72pGcSjEozyP3NsfmKAhtJE1Km (commit 6f3ffd3c32ecda8d17176bc1da75a55b7735f177), Ready. https://habitat-188gbwjdt-jesicat.vercel.app returned HTTP 200 and rendered in connected desktop browser. Mobile 390px responsive smoke check passed. External DNS record added by user; Vercel verifies the correct CNAME and no conflicts, but HTTPS connection closed on the last direct check. Recheck before declaring custom-domain access complete.

Final code deployment verified: dpl_CPzSNfk1AHjgsDf3jQeNha9AboZp, commit 956e3cfe7a4fd1a7f02d149143e7da7244f76865, Ready. Custom domain and deployment URL each returned HTTP 200 with Habitat title after user DNS update. This is a manual-first candidate, not integrated release acceptance.
