export const ALERTS_KEY = "trading-lab-alerts";
const SEEN_NEWS_KEY = "trading-lab-news-seen";
const SEEN_VXN_KEY = "trading-lab-vxn-seen";

export const HOME_NEWS_LIMIT = 3;

export function principalNews(items) {
  return (items || []).slice(0, HOME_NEWS_LIMIT);
}

export function timeLabel(iso) {
  const when = new Date(iso);
  if (Number.isNaN(when.getTime())) return iso;
  return new Intl.DateTimeFormat("es-ES", {
    timeZone: "America/New_York",
    hour: "2-digit",
    minute: "2-digit",
  }).format(when);
}

export function dayKey(iso) {
  const when = new Date(iso);
  if (Number.isNaN(when.getTime())) return iso;
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(when);
}

export function dayLabel(iso) {
  const when = new Date(iso);
  if (Number.isNaN(when.getTime())) return iso;
  return new Intl.DateTimeFormat("es-ES", {
    timeZone: "America/New_York",
    weekday: "long",
    day: "numeric",
    month: "short",
  }).format(when);
}

export function whenLabel(iso) {
  const when = new Date(iso);
  if (Number.isNaN(when.getTime())) return iso;
  return new Intl.DateTimeFormat("es-ES", {
    timeZone: "America/New_York",
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(when);
}

export function signed(value) {
  if (value == null || value === "") return "";
  return String(value).startsWith("-") ? value : `+${value}`;
}

export function quoteColor(change) {
  if (change == null || change === "") return "info.main";
  return String(change).startsWith("-") ? "error.main" : "success.main";
}

export function impactLabel(impact) {
  if (impact === "High") return "Alto";
  if (impact === "Medium") return "Medio";
  if (impact === "Low") return "Bajo";
  return "";
}

export function freshNotices(brief) {
  if (typeof window === "undefined" || !brief) return [];
  const items = brief.news?.items || [];
  const ids = items.map((item) => item.id);
  let previous = null;
  try {
    previous = JSON.parse(window.localStorage.getItem(SEEN_NEWS_KEY) || "null");
  } catch {
    previous = null;
  }
  window.localStorage.setItem(SEEN_NEWS_KEY, JSON.stringify(ids));
  const fresh = Array.isArray(previous) ? items.filter((item) => !previous.includes(item.id)) : [];
  const price = brief.volatility?.reading?.price || "";
  const lastPrice = window.localStorage.getItem(SEEN_VXN_KEY);
  if (price) window.localStorage.setItem(SEEN_VXN_KEY, price);
  const volChanged = Boolean(lastPrice && price && lastPrice !== price);
  const lines = fresh.map((item) => `${item.country} · ${item.title}`);
  if (volChanged) lines.push(`VXN ${price}`);
  if (window.localStorage.getItem(ALERTS_KEY) === "1" && window.Notification?.permission === "granted") {
    for (const item of fresh) {
      new window.Notification("Evento marcado High", { body: `${item.country} · ${item.title}. No es una señal.` });
    }
    if (volChanged) new window.Notification("Lectura del VXN", { body: `VXN ${price}. Lectura del índice, no es una señal.` });
  }
  return lines;
}
