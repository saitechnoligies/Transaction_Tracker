// LOCAL TEST MODE — runs the real API (server/server.js) against a throwaway
// in-memory MongoDB, with Clerk replaced by dev/stubs/clerk-express.mjs.
// Your real database (server/.env DBURL) and Clerk are never used.
// Data is lost when it stops. Start with:  cd server && npm run dev:local
import { createRequire, registerHooks } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const DEV_DIR = path.dirname(fileURLToPath(import.meta.url));
const SERVER_DIR = path.resolve(DEV_DIR, "../server");
const stubUrl = pathToFileURL(path.join(DEV_DIR, "stubs/clerk-express.mjs")).href;

registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "@clerk/express") return { url: stubUrl, shortCircuit: true };
    return next(specifier, context);
  },
});

const require = createRequire(path.join(SERVER_DIR, "package.json"));
const { MongoMemoryReplSet } = require("mongodb-memory-server");

const rs = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: "wiredTiger" } });
process.env.DBURL = rs.getUri("tracker_local_test"); // set before dotenv loads, so .env can't override it
process.env.PORT = process.env.PORT || "3000";
if (!process.env.DBURL.startsWith("mongodb://127.0.0.1")) throw new Error("Refusing to start: not the in-memory database");
console.log(`Local test mode: in-memory MongoDB, Clerk stubbed as "Test User", API on port ${process.env.PORT}`);

process.chdir(SERVER_DIR);
await import(pathToFileURL(path.join(SERVER_DIR, "server.js")).href);

const stop = async () => {
  await rs.stop();
  process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
