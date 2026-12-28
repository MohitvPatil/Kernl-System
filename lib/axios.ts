import axios from "axios";

const api = axios.create({
  // Use same-origin relative URLs in browser to prevent localhost/127.0.0.1/port cookie & CORS mismatches.
  baseURL: typeof window !== "undefined" ? "" : process.env.NEXT_PUBLIC_API_URL,
  withCredentials: true,
});

export default api;
