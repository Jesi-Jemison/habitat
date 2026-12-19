# Public transport adapter checkpoint

The server-side TfNSW Trip Planner adapter builds arrival-by requests from verified coordinates and a verified destination stop ID, and summarises planned journeys including elapsed time, walking, modes and transfers. The adapter is not connected to the app, ingestion, a scheduler or the workspace database. It has only synthetic tests; no provider request or actual journey is verified.

Next: obtain a TfNSW Open Data API key, securely configure a server-side runtime, resolve and verify coordinates and the Central stop ID, then test real provider responses and on-demand handling. Confirm the reference weekday and 8:30 am Sydney arrival with the owner as needed. Record the exact comparison date, source and calculation timestamp; timetables change. Keep unknown values unknown and protect the key and private property information. Verify owner isolation, revision conflicts, replay and non-overwriting merges before saving any results.

Provider documentation: https://opendata.transport.nsw.gov.au/dataset/trip-planner-apis and https://opendata.transport.nsw.gov.au/developers/api-basics.
