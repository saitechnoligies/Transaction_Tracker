/* eslint-disable react-refresh/only-export-components -- mirrors Clerk's mix of hooks and components */
/**
 * Stand-in for @clerk/clerk-react while in demo mode: always "signed in" as
 * a demo user, no network calls to Clerk.
 */
import { exitDemo } from "./session";

const user = {
  id: "demo_user",
  firstName: "Demo",
  fullName: "Demo User",
  primaryEmailAddress: { emailAddress: "demo@example.com" },
};

export const ClerkProvider = ({ children }) => children;

export const useAuth = () => ({
  isLoaded: true,
  isSignedIn: true,
  userId: user.id,
  getToken: async () => null,
});

export const useUser = () => ({ isLoaded: true, isSignedIn: true, user });

export function UserButton() {
  return (
    <span
      className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-xs font-semibold text-white"
      title="Demo user"
    >
      D
    </span>
  );
}

/** Sign-in/up screens are not used in a demo; offer the way out instead. */
export function SignIn() {
  return (
    <div className="card card-body max-w-sm space-y-3 text-center">
      <p className="font-medium text-gray-900 dark:text-gray-100">You're in demo mode</p>
      <p className="muted text-sm">Leave the demo to sign in with your own account.</p>
      <div className="flex justify-center gap-2">
        <a href="/dashboard" className="btn btn-secondary">
          Back to demo
        </a>
        <button type="button" onClick={() => exitDemo()} className="btn btn-primary">
          Exit demo
        </button>
      </div>
    </div>
  );
}
export const SignUp = SignIn;
