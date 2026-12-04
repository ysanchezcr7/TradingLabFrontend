export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3010";

function authHeaders() {
  const token = typeof window === "undefined" ? "" : localStorage.getItem("trading-lab-token") || "";
  return {
    "ngrok-skip-browser-warning": "true",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function fail(path, response) {
  if (response.status === 401 && typeof window !== "undefined" && !path.startsWith("/auth/login") && !window.location.pathname.startsWith("/login")) {
    localStorage.removeItem("trading-lab-token");
    window.location.href = "/login";
  }
  let message = response.statusText;
  try {
    const body = await response.json();
    message = body.message || message;
  } catch {
    message = await response.text();
  }
  throw new Error(Array.isArray(message) ? message.join(" ") : message || "Error de API");
}

export async function api(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...authHeaders(),
      ...(options.headers || {}),
    },
    cache: "no-store",
  });
  if (!response.ok) await fail(path, response);
  return response.json();
}

export async function apiForm(path, form) {
  const response = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: authHeaders(),
    body: form,
    cache: "no-store",
  });
  if (!response.ok) await fail(path, response);
  return response.json();
}

export async function apiBlob(path) {
  const response = await fetch(`${API_URL}${path}`, {
    headers: authHeaders(),
    cache: "no-store",
  });
  if (!response.ok) await fail(path, response);
  return response.blob();
}

export function money(value) {
  if (value == null || value === "") return "Desconocido";
  return new Intl.NumberFormat("es-US", { style: "currency", currency: "USD" }).format(Number(value));
}

export function percent(value) {
  if (value == null) return "Desconocido";
  return `${(Number(value) * 100).toFixed(2)}%`;
}
