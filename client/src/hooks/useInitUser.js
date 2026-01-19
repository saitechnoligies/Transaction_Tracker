import { useEffect } from "react";
import { useAuth } from "@clerk/clerk-react";
import { useUser } from "../contexts/user/useUser";
import axiosInstance from "../apis/axiosInstance";

export const useInitUser = () => {
  const { isSignedIn, isLoaded } = useAuth();
  const { user, setUser, setLoading } = useUser();

  useEffect(() => {
    console.log("test");

    if (!isLoaded) return; // ⛔ wait for Clerk

    const init = async () => {
      if (!isSignedIn) {
        setUser(null);
        setLoading(false);
        return;
      }

      if (user) {
        setLoading(false);
        return;
      }

      try {
        const res = await axiosInstance.get("/user/getUser");
        console.log(res, "test");

        setUser(res.data);
      } catch (err) {
        console.error("Init user failed", err);
      } finally {
        setLoading(false);
      }
    };

    init();
  }, [isLoaded, isSignedIn]);
};
