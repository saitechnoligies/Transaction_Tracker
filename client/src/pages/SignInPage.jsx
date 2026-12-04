import { PlayCircle } from "lucide-react";
import { IS_DEMO, SignIn } from "../auth/clerk";
import AuthLayout from "./AuthLayout";

export default function SignInPage() {
  return (
    <AuthLayout>
      <SignIn redirectUrl="/dashboard" signUpUrl="/sign-up" />
      {!IS_DEMO && <DemoInvite />}
    </AuthLayout>
  );
}

/** Lets visitors try the app with sample data, no account needed. */
function DemoInvite() {
  return (
    <div className="card card-body flex w-full max-w-[25rem] flex-col items-center gap-3 text-center">
      <div>
        <p className="font-medium text-gray-900 dark:text-gray-100">Just looking around?</p>
        <p className="muted mt-1 text-sm">
          Try the demo with a sample company: dashboards, tenders, debits, payments and reports. No sign-up; anything you
          enter stays in this browser tab only.
        </p>
      </div>
      {/* A full page load, so the app starts in demo mode */}
      <a href="/demo" className="btn btn-primary w-full justify-center">
        <PlayCircle className="h-4 w-4" /> Try the demo
      </a>
    </div>
  );
}
