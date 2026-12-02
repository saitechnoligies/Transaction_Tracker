// LOCAL TEST MODE ONLY — stands in for @clerk/clerk-react when the client is
// started with dev/start-client.mjs. Always "signed in" as a fake Test User.
// Never used by `npm run build` or `npm run dev` (they use the real Clerk).
const user = {
  id: "user_local_test",
  firstName: "Test",
  fullName: "Test User",
  primaryEmailAddress: { emailAddress: "test.user@example.test" },
};

export const ClerkProvider = ({ children }) => children;
export const useAuth = () => ({
  isLoaded: true,
  isSignedIn: true,
  userId: user.id,
  getToken: async () => "local-test-token",
});
export const useUser = () => ({ isLoaded: true, isSignedIn: true, user });
export const UserButton = () => "TU";
export const SignIn = () => "Signed in as Test User (local test mode)";
export const SignUp = SignIn;
