# Database migrations

The initial schema is database/schema.sql, loaded only when the PostgreSQL Docker volume is first created. For later changes, create one numbered or timestamped SQL migration with your feature suffix (e.g. 20261205_01_accounts.sql). Agree on ordering and dependencies with the integration coordinator. Apply migrations in order to local databases with psql or an agreed migration runner; no automated runner is included yet. Do not drop a teammate's data or reset a shared database. Test on a local database before integration.
