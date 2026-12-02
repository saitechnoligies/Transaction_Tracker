# Local test mode

Run the whole app on your machine, signed in as a fake **Test User**, against a
throwaway in-memory database. Use it to try changes and check screens without
touching real data or your Clerk account.

```powershell
cd server; npm run dev:local     # terminal 1: API on http://localhost:3000
cd client; npm run dev:local     # terminal 2: app on http://localhost:5173
```

- **Data:** an in-memory MongoDB that starts empty and is wiped when the API
  stops. `server/.env` `DBURL` is never used (the script refuses to start
  otherwise).
- **Sign-in:** Clerk is replaced by the stubs in `dev/stubs/`; every request is
  user `user_local_test`.
- **API address:** the client uses `http://localhost:3000`, not the deployed API
  in `client/.env` (override with `LOCAL_API_URL`).
- **Production is unaffected:** `npm run build`, `npm run dev`, `npm start` and
  the deployed app never load anything from `dev/`.
- **First run** downloads a MongoDB test binary into `server/node_modules/.cache`.
- **Requires** Node 22.15+ (uses `module.registerHooks`).
