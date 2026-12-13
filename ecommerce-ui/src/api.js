export const API_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api";

export function apiRequest(path, options = {}, token) {
  const headers = {
    Accept: "application/json",
    ...(options.body ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  return fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });
}
