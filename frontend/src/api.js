const BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";

export async function api(path, params = {}) {
  const qs = new URLSearchParams(
    Object.entries(params).filter(([, v]) => v !== null && v !== undefined && v !== "")
  );
  const res = await fetch(`${BASE}/api/${path}?${qs}`);
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).detail || `Error ${res.status}`);
  return res.json();
}
