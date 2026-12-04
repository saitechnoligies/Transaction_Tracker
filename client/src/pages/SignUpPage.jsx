import { SignUp } from "../auth/clerk";
import AuthLayout from "./AuthLayout";

export default function SignUpPage() {
  return (
    <AuthLayout>
      <SignUp redirectUrl="/dashboard" signInUrl="/sign-in" />
    </AuthLayout>
  );
}
