import { useAuthStore } from "@/store/authStore";
import axios from "axios";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  // Guard against SSR — localStorage only exists in the browser
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("trek_token");
    if (token) config.headers.Authorization = token;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      axios.isAxiosError(error) &&
      error.response?.status === 401 &&
      !error.config?.url?.startsWith("/auth/") &&
      typeof window !== "undefined"
    ) {
      const { token, logout } = useAuthStore.getState();
      if (token && error.config?.headers.Authorization === token) logout();
    }
    return Promise.reject(error);
  },
);
export default api;
