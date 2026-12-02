export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3010";

export async function api(path, options = {}) {
  const token = typeof window === "undefined" ? "" : localStorage.getItem("trading-lab-token") || "";
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      "ngrok-skip-browser-warning": "true",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
    cache: "no-store",
  });
  if (!response.ok) {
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
  return response.json();
}

export function money(value) {
  if (value == null || value === "") return "Desconocido";
  return new Intl.NumberFormat("es-US", { style: "currency", currency: "USD" }).format(Number(value));
}

export function percent(value) {
  if (value == null) return "Desconocido";
  return `${(Number(value) * 100).toFixed(2)}%`;
}
