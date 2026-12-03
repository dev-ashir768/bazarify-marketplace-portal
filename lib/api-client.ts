import axios from "axios";

/**
 * Shared Axios instance for portal API calls.
 * Services should use this — never call axios.create ad-hoc in features.
 */
export const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
  timeout: 30_000,
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    // Central place for auth expiry / global error handling later.
    return Promise.reject(error);
  },
);
