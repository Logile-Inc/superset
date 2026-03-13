# Superset Setup for Speaql Integration

This documents the configuration steps to run Superset as an embedded SQL Lab
for the Speaql project. Superset is framed inside Speaql's `/run/playground`
page via an iframe, with a postMessage bridge for pushing SQL into the editor.

## 1. Start Superset

```bash
cd pipeline/analysis/superset
docker compose up -d
```

Superset runs at `http://localhost:8088` by default.
Default admin credentials: `admin` / `admin`.

## 2. Register the Postgres Database

Speaql queries run against a Postgres database. You need to register it as a
data source in Superset so SQL Lab has a connection to execute against.

1. Log in to Superset at `http://localhost:8088`
2. Go to **Settings > Database Connections > + Database**
3. Select **PostgreSQL**
4. Enter the connection URI (e.g. `postgresql://user:pass@host:5432/dbname`)
5. Test the connection and save
6. Note the **database ID** assigned (visible in the URL after saving, e.g.
   `/databaseview/edit/2` means ID `2`)

This ID is used as `SUPERSET_DB_ID` in Speaql's `.env` so the iframe URL
pre-selects the correct database (`?dbid=2`).

## 3. Configure `SPEAQL_ORIGIN`

`SPEAQL_ORIGIN` controls two things:

- **CSP `frame-ancestors`** -- which origins are allowed to embed Superset in
  an iframe
- **postMessage validation** -- the frontend hook `useSetSqlListener` only
  accepts messages from this origin

### Where it is set

**`docker/pythonpath_dev/superset_config.py`** (line 119):

```python
SPEAQL_ORIGIN = os.getenv("SPEAQL_ORIGIN", "http://localhost:5151")
```

Default is `http://localhost:5151` (Speaql's dev server). Override via the
`SPEAQL_ORIGIN` environment variable in `docker/.env-local` if Speaql runs on
a different host/port:

```
SPEAQL_ORIGIN=http://your-speaql-host:5151
```

### What it configures

The same `superset_config.py` file uses `SPEAQL_ORIGIN` in three places:

1. **Talisman CSP** -- adds `frame-ancestors 'self' <SPEAQL_ORIGIN>` to both
   prod and dev Talisman configs, and sets `frame_options: False` to suppress
   the `X-Frame-Options: SAMEORIGIN` header that browsers enforce over the
   deprecated `ALLOW-FROM` directive.

2. **CORS** -- allows cross-origin requests from Speaql:
   ```python
   ENABLE_CORS = True
   CORS_OPTIONS = {
       "supports_credentials": True,
       "allow_headers": ["*"],
       "resources": [r"/api/*", r"/sqllab/*"],
       "origins": [SPEAQL_ORIGIN],
   }
   ```

3. **Frontend conf** -- `SPEAQL_ORIGIN` is listed in `FRONTEND_CONF_KEYS`
   (`superset/views/base.py`) so it is exposed to the React app as
   `state.common.conf.SPEAQL_ORIGIN`. The `useSetSqlListener` hook reads this
   value to validate incoming postMessage origins.

## 4. Configure Speaql Side

In **Speaql's** `.env` (at `speaql/.env`), set:

```
SUPERSET_URL=http://localhost:8088
SUPERSET_DB_ID=2
```

- `SUPERSET_URL` -- base URL of the Superset instance
- `SUPERSET_DB_ID` -- the database ID from step 2

These are served by the Speaql backend at `GET /semantic/config/superset` and
used by the frontend to construct the iframe src:
`${SUPERSET_URL}/sqllab/?sql=...&dbid=${SUPERSET_DB_ID}&schema=elm`

## 5. Restart Both Services

After configuration changes:

```bash
# Superset
cd pipeline/analysis/superset
docker compose restart

# Speaql
cd speaql
docker compose up --build -d
```

## 6. Verify

1. Open Speaql at `http://localhost:5151`
2. Navigate to **Run > SQL Playground**
3. Superset SQL Lab should load inside the iframe without `X-Frame-Options`
   errors
4. Paste SQL into the input field and click **Push to Editor** -- the SQL Lab
   editor should update without the iframe reloading
5. Open Superset standalone at `http://localhost:8088/sqllab/` -- no errors,
   the postMessage listener is not registered (not in an iframe)

## Files Modified for This Integration

| File | Purpose |
|------|---------|
| `superset/views/base.py` | Added `SPEAQL_ORIGIN` to `FRONTEND_CONF_KEYS` |
| `superset-frontend/src/SqlLab/hooks/useSetSqlListener.ts` | postMessage listener hook |
| `superset-frontend/src/pages/SqlLab/index.tsx` | Calls `useSetSqlListener()` |
| `docker/pythonpath_dev/superset_config.py` | Talisman CSP, CORS, `SPEAQL_ORIGIN` config |
