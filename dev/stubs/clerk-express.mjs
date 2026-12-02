// LOCAL TEST MODE ONLY — stands in for @clerk/express when the API is started
// with dev/start-api.mjs. Every request is the fake "Test User".
// Never imported by server/server.js or any production build.
const TEST_USER = "user_local_test";

export const clerkMiddleware = () => (req, res, next) => {
  req.auth = () => ({
    userId: TEST_USER,
    sessionClaims: { email: "test.user@example.test", name: "Test User" },
  });
  next();
};

export const requireAuth = () => (req, res, next) => next();
