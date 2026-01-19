// src/components/ProtectedRoute.jsx
import { useAuth } from "@clerk/clerk-react";
import { Navigate } from "react-router-dom";

export default function ProtectedRoute({ children }) {
  const { isLoaded, isSignedIn } = useAuth();

  // wait until Clerk loads
  if (!isLoaded) return null;

  // redirect if not logged in
  if (!isSignedIn) {
    return <Navigate to="/sign-in" replace />;
  }

  return children;
}
