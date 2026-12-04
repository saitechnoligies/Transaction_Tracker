import { useEffect } from "react";
import { useAuth } from "../auth/clerk";
import { setupInterceptors } from "../apis/axiosInstance";

const useAxiosAuth = () => {
  const { getToken, isLoaded } = useAuth();

  useEffect(() => {
    if (isLoaded) {
      setupInterceptors(getToken);
    }
  }, [isLoaded, getToken]);

  return isLoaded; // ✅ ADD THIS
};

export default useAxiosAuth;
