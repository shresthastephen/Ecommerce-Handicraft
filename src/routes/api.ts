import axios from "axios";

const baseOrigin = (
  import.meta.env.VITE_API_URL || "http://localhost:8000"
).replace(/\/+$/, "");

const API = axios.create({
  baseURL: `${baseOrigin}/api`,
});

export default API;
