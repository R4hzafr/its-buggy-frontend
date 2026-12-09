// Helper Fetch API (tanpa Axios). Base URL diambil dari .env -> VITE_API_URL
const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3000/api";

export async function api(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });

  let body = null;
  try {
    body = await res.json();
  } catch {
    /* response tanpa body */
  }

  if (!res.ok) {
    const err = new Error(
      body?.message || body?.error || `Permintaan gagal (${res.status})`
    );
    err.status = res.status;
    err.details = body?.errors || null;
    throw err;
  }
  return body;
}

// Backend boleh mengirim { data: ... } atau langsung datanya
export const unwrap = (body) => body?.data ?? body;
