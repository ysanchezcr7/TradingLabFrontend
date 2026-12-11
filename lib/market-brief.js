export const ALERTS_KEY = "trading-lab-alerts";
const SEEN_NEWS_KEY = "trading-lab-news-seen";
const SEEN_VXN_KEY = "trading-lab-vxn-seen";
const DUE_KEY = "trading-lab-news-due";
const DUE_LEAD_MS = 15 * 60 * 1000;

export const HOME_NEWS_LIMIT = 3;

export function principalNews(items) {
  return (items || []).slice(0, HOME_NEWS_LIMIT);
}

/** La hora más cercana que todavía no salió. Si varias coinciden, van juntas. */
export function nextRelease(items, now = Date.now()) {
  const upcoming = (items || []).filter((item) => {
    const time = new Date(item.at).getTime();
    return Number.isFinite(time) && time > now;
  });
  if (!upcoming.length) return [];
  upcoming.sort((left, right) => new Date(left.at) - new Date(right.at));
  const slot = timeLabel(upcoming[0].at);
  return upcoming.filter((item) => timeLabel(item.at) === slot);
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
  const due = dueSoon(items).filter((item) => !warnedIds().includes(item.id) && !fresh.some((row) => row.id === item.id));
  rememberDue(due);
  const lines = fresh.map((item) => `${item.country} · ${item.title}`);
  if (due.length) lines.push(dueLine(due));
  if (volChanged) lines.push(`VXN ${price}`);
  if (alertsOn()) {
    for (const item of fresh) {
      new window.Notification("Evento marcado High", { body: `${item.country} · ${item.title}. No es una señal.` });
    }
    if (due.length) new window.Notification("Noticia por salir", { body: `${dueLine(due)} No es una señal.` });
    if (volChanged) new window.Notification("Lectura del VXN", { body: `VXN ${price}. Lectura del índice, no es una señal.` });
  }
  return lines;
}

export function alertsOn() {
  return window.localStorage.getItem(ALERTS_KEY) === "1" && window.Notification?.permission === "granted";
}

export async function enableAlerts() {
  if (!window.Notification) return false;
  const permission = await window.Notification.requestPermission();
  const on = permission === "granted";
  if (on) window.localStorage.setItem(ALERTS_KEY, "1");
  else window.localStorage.removeItem(ALERTS_KEY);
  return on;
}

export function notifyRelease(items) {
  if (!window.Notification || window.Notification.permission !== "granted") return false;
  if (!items?.length) return false;
  new window.Notification("Noticia por salir", { body: `${dueLine(items)} No es una señal.` });
  return true;
}

function dueSoon(items) {
  const now = Date.now();
  return (items || []).filter((item) => {
    const time = new Date(item.at).getTime();
    return Number.isFinite(time) && time > now && time - now <= DUE_LEAD_MS;
  });
}

function warnedIds() {
  try {
    const stored = JSON.parse(window.localStorage.getItem(DUE_KEY) || "[]");
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
}

function rememberDue(items) {
  if (!items.length) return;
  const next = [...warnedIds(), ...items.map((item) => item.id)].slice(-40);
  window.localStorage.setItem(DUE_KEY, JSON.stringify(next));
}

function dueLine(items) {
  const names = items.map((item) => `${item.country} · ${item.title}`).join(", ");
  return `Por salir a las ${timeLabel(items[0].at)}: ${names}.`;
}
