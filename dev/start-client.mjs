// LOCAL TEST MODE — starts the Vite dev server for the client, pointed at the
// local test API (http://localhost:3000) instead of the deployed one in
// client/.env, with Clerk replaced by dev/stubs/clerk-react.js.
// Start with:  cd client && npm run dev:local   (after the API is running)
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const DEV_DIR = path.dirname(fileURLToPath(import.meta.url));
const CLIENT_DIR = path.resolve(DEV_DIR, "../client");
const API = process.env.LOCAL_API_URL || "http://localhost:3000";

// Process env beats .env files in Vite, so the deployed API is never used.
process.env.VITE_API_URL = API;
process.env.VITE_API_BASE_URL = API;
process.env.VITE_CLERK_PUBLISHABLE_KEY = "pk_local_test_stub";

const require = createRequire(path.join(CLIENT_DIR, "package.json"));
const vite = await import(pathToFileURL(require.resolve("vite")).href);

const server = await vite.createServer({
  root: CLIENT_DIR,
  configFile: path.join(CLIENT_DIR, "vite.config.js"),
  server: { port: 5173, strictPort: true, fs: { allow: [CLIENT_DIR, DEV_DIR] } },
  resolve: { alias: { "@clerk/clerk-react": path.join(DEV_DIR, "stubs/clerk-react.js") } },
  optimizeDeps: { exclude: ["@clerk/clerk-react"] },
});
await server.listen();
server.printUrls();
console.log(`Local test mode: signed in as "Test User", API → ${API}`);
