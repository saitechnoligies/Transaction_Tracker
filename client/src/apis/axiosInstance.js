import axios from "axios";

const axiosInstance = axios.create({
  // Either name works (the local .env uses VITE_API_BASE_URL).
  baseURL: import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL,
});

let interceptorAdded = false;

export const setupInterceptors = (getToken) => {
  if (interceptorAdded) return;

  // 🔐 REQUEST: attach Clerk token + debug log
  axiosInstance.interceptors.request.use(
    async (config) => {
      const token = await getToken({ template: "NameAndEmail" });

      if (token) {
        config.headers = config.headers || {};
        config.headers.Authorization = `Bearer ${token}`;
      }

      

      return config;
    },
    (error) => Promise.reject(error),
  );

  // 🔁 RESPONSE: handle real auth failure only
  axiosInstance.interceptors.response.use(
    (response) => response,
    (error) => {
      const isAuthError =
        error.response?.status === 401 &&
        error.response?.data?.code === "AUTH_INVALID";

      if (isAuthError) {
        console.warn("Session invalid → redirecting to sign-in");

        // ⚠️ Works, but hard navigation
        window.location.href = "/sign-in";
      }

      return Promise.reject(error);
    },
  );

  interceptorAdded = true;
};

export default axiosInstance;
