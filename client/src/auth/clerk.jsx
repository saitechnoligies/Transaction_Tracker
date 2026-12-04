/* eslint-disable react-refresh/only-export-components -- re-exports hooks next to components */
/**
 * The app imports Clerk from here, never from "@clerk/clerk-react" directly.
 * In demo mode (decided once per page load) these are the demo stand-ins,
 * so demo visitors need no account and Clerk is never contacted.
 */
import * as RealClerk from "@clerk/clerk-react";
import * as DemoClerk from "../demo/demoClerk";
import { isDemoSession } from "../demo/session";

export const IS_DEMO = isDemoSession();
const impl = IS_DEMO ? DemoClerk : RealClerk;

export const ClerkProvider = (props) => <impl.ClerkProvider {...props} />;
export const UserButton = (props) => <impl.UserButton {...props} />;
export const SignIn = (props) => <impl.SignIn {...props} />;
export const SignUp = (props) => <impl.SignUp {...props} />;

// The choice never changes while the page is open, so hooks keep their order.
export const useAuth = () => impl.useAuth();
export const useUser = () => impl.useUser();
