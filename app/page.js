"use client";

import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { Bell, Bot, CalendarDays, ChartColumn, CircleDashed, ExternalLink, Hash, Info, Map, Pencil, Receipt, RefreshCw, Send, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import IconTip from "../components/IconTip";
import NewsList from "../components/NewsList";
import { api, money } from "../lib/api";
import { nextRelease, quoteColor, signed, timeLabel, whenLabel } from "../lib/market-brief";

export default function HomePage() {
  const [error, setError] = useState("");
  const [brief, setBrief] = useState(null);
  const [stats, setStats] = useState(null);
  const [account, setAccount] = useState(null);
  const [newsRefreshing, setNewsRefreshing] = useState(false);
  const [newsReply, setNewsReply] = useState(null);
  const [telegramReady, setTelegramReady] = useState(false);
  const [admin, setAdmin] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    api("/auth/me")
      .then((me) => setAdmin(me.role === "ADMIN"))
      .catch(() => setAdmin(false));
    api("/market/alerts")
      .then((status) => setTelegramReady(Boolean(status?.configured)))
      .catch(() => setTelegramReady(false));
    api("/market/brief")
      .then(setBrief)
      .catch((err) => setError(err.message || "No se pudo conectar con la API."));
    api("/analytics")
      .then(setStats)
      .catch((err) => setError(err.message || "No se pudo leer el resultado."));
    api("/accounts/active")
      .then(setAccount)
      .catch(() => setAccount(null));
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      api("/market/brief")
        .then((next) => {
          setBrief((current) => (current ? { ...current, volatility: next.volatility } : next));
        })
        .catch(() => {});
    }, 5000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  async function refreshNews() {
    setNewsRefreshing(true);
    setNewsReply(null);
    try {
      const next = await api("/market/brief?refresh=1");
      setBrief((current) => (current ? { ...current, news: next.news } : next));
      const count = next.news?.items?.length || 0;
      const when = next.news?.checkedAt ? timeLabel(next.news.checkedAt) : "";
      setNewsReply(next.news?.error
        ? { ok: false, text: next.news.error }
        : { ok: true, text: `Noticias actualizadas${when ? ` a las ${when}` : ""}. ${count === 1 ? "1 evento" : `${count} eventos`}.` });
    } catch (err) {
      setError(err.message);
      setNewsReply({ ok: false, text: "No se pudo actualizar las noticias." });
    } finally {
      setNewsRefreshing(false);
    }
  }

  async function sendNotice() {
    setNewsReply(null);
    try {
      const result = await api("/market/notify", { method: "POST", body: JSON.stringify({}) });
      setTelegramReady(true);
      setNewsReply({
        ok: true,
        text: result?.count > 1
          ? `Aviso enviado al grupo de Telegram. ${result.count} noticias de esa hora.`
          : "Aviso enviado al grupo de Telegram.",
      });
    } catch (err) {
      setNewsReply({ ok: false, text: err.message });
    }
  }

  const executions = stats?.executions;
  const months = executions?.months || [];
  const currentMonth = months[months.length - 1];
  const book = stats?.accountBook;
  const coming = nextRelease(brief?.news?.items, now);

  return (
    <Stack spacing={2}>
      {error ? <Alert severity="error">{error}</Alert> : null}

      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", lg: "0.8fr 1.2fr" } }}>
        <Card>
          <CardContent>
            <Typography variant="h6" sx={{ mb: 1 }}>Volatilidad</Typography>
            <Stack direction="row" spacing={0.3} sx={{ alignItems: "center" }}>
              <Typography sx={{ fontWeight: 700 }}>Nasdaq 100 · VXN</Typography>
              {brief?.volatility?.note ? (
                <IconTip title={brief.volatility.note}>
                  <Info size={16} />
                </IconTip>
              ) : null}
            </Stack>
            {brief?.volatility?.reading ? (
              <Stack spacing={0.2}>
                <Typography sx={{ fontSize: "2.15rem", fontWeight: 800, lineHeight: 1.1, color: quoteColor(brief.volatility.reading.change) }}>
                  {brief.volatility.reading.price}
                </Typography>
                {brief.volatility.reading.change ? (
                  <Typography sx={{ fontWeight: 700, color: quoteColor(brief.volatility.reading.change) }}>
                    {signed(brief.volatility.reading.change)} ({signed(brief.volatility.reading.changePercent)}%)
                  </Typography>
                ) : null}
                {brief.volatility.reading.asOf ? (
                  <Typography color="text.secondary">Última impresión {whenLabel(brief.volatility.reading.asOf)}</Typography>
                ) : null}
              </Stack>
            ) : (
              <Typography color="text.secondary">{brief ? brief.volatility?.error || "Sin lectura." : "Leyendo la cotización."}</Typography>
            )}
            <Stack direction="row" spacing={0.4} sx={{ mt: 1.2 }}>
              <IconTip title="Investing · volatilidad Nasdaq 100" component="a" href={INVESTING_URL} target="_blank" rel="noreferrer">
                <ExternalLink size={16} />
              </IconTip>
              <IconTip title="Finviz · mercado Nasdaq 100" component="a" href={FINVIZ_URL} target="_blank" rel="noreferrer">
                <Map size={16} />
              </IconTip>
            </Stack>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <Stack direction="row" spacing={0.2} sx={{ alignItems: "center", mb: 1 }}>
              <Typography variant="h6">Por salir</Typography>
              <IconTip title={telegramReady
                ? "El aviso sale al grupo de Telegram. Quince minutos antes se manda solo, con el servidor encendido. No es una señal."
                : "El aviso sale al grupo de Telegram. El bot todavía no está conectado. No es una señal."}>
                <Info size={16} />
              </IconTip>
              <IconTip title={newsRefreshing ? "Actualizando" : "Actualizar"} onClick={refreshNews} disabled={newsRefreshing}>
                <RefreshCw size={16} />
              </IconTip>
              <IconTip title="Avisar ahora" color="primary" onClick={sendNotice} disabled={!coming.length}>
                <Send size={16} />
              </IconTip>
              {admin ? (
                <IconTip title="Configurar el bot" component={Link} href="/usuarios?panel=telegram">
                  <Bot size={16} />
                </IconTip>
              ) : null}
              <IconTip title={brief?.news?.checkedAt ? `Ver todas. Leídas a las ${timeLabel(brief.news.checkedAt)}.` : "Ver todas"} component={Link} href="/noticias">
                <Bell size={16} />
              </IconTip>
            </Stack>
            {newsReply ? <Alert severity={newsReply.ok ? "success" : "warning"} sx={{ mb: 1 }}>{newsReply.text}</Alert> : null}
            {brief?.news?.error ? <Typography color="text.secondary">{brief.news.error}</Typography> : null}
            {coming.length ? (
              <Box sx={{ mb: 1.2 }}>
                <NewsList items={coming} />
              </Box>
            ) : (
              <Typography color="text.secondary" sx={{ mb: 1.2 }}>
                {brief ? "No queda ninguna por salir en el calendario de esta semana." : "Leyendo el calendario."}
              </Typography>
            )}
          </CardContent>
        </Card>
      </Box>

      <Card>
        <CardContent>
          <Stack direction="row" spacing={1} sx={{ alignItems: "center", justifyContent: "space-between", mb: 0.6 }}>
            <Typography variant="h6">{account?.name || "Cuenta"}</Typography>
            <IconTip title={account ? `${typeLabel(account.type)}${account.provider ? ` · ${account.provider}` : ""}. Las operaciones llegan de NinjaTrader. Si cambias de empresa, el historial se queda en esta cuenta.` : "No hay cuenta activa."}>
              <Info size={16} />
            </IconTip>
            <Box sx={{ flexGrow: 1 }} />
            <IconTip title="Editar cuenta" component={Link} href="/perfil">
              <Pencil size={16} />
            </IconTip>
            <IconTip title="Órdenes" component={Link} href="/ordenes">
              <Receipt size={16} />
            </IconTip>
          </Stack>
          <Box sx={{ display: "grid", gap: 1.2, gridTemplateColumns: { xs: "1fr 1fr", md: "repeat(4, 1fr)" }, mb: 1.5 }}>
            <Mini label="Saldo" value={book?.balanceUsd ? money(book.balanceUsd) : "—"} hint={book?.netUsd ? `PnL ${money(book.netUsd)} sobre el saldo nominal` : "Escribe el saldo nominal en el perfil"} />
            <Mini label="Drawdown" value={account?.drawdownLimit ? money(account.drawdownLimit) : "Sin límite"} hint="El límite que guardaste" />
            <Mini label="Pérdida diaria" value={account?.maxDailyLoss ? money(account.maxDailyLoss) : "Sin límite"} hint="El límite que guardaste" />
            <Mini label="Días operados" value={book ? String(book.tradingDays) : "…"} hint={book?.highestDay ? `Día mayor ${book.highestDay.date} · ${money(book.highestDay.netUsd)}` : "Sin resultado por día"} />
          </Box>
        </CardContent>
      </Card>

      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr 1fr", md: "repeat(3, 1fr)" } }}>
        <Stat icon={Wallet} label="Resultado" value={resultText(executions?.netUsd)} color={resultColor(executions?.netUsd)} hint={executions?.netUsd == null ? "Sin PnL guardado" : "PnL observado"} />
        <Stat icon={CalendarDays} label="Este mes" value={resultText(currentMonth?.netUsd)} color={resultColor(currentMonth?.netUsd)} hint={currentMonth ? (currentMonth.observed ? currentMonth.label : `${currentMonth.label} · sin PnL`) : "Mes en curso"} />
        <Stat icon={Hash} label="Operaciones" value={executions ? String(executions.n) : "…"} hint={executions ? `${executions.pnlObserved} con resultado` : "Leyendo"} />
        <Stat icon={TrendingUp} label="Positivas" value={executions ? String(executions.positiveNet) : "…"} color="success.main" hint="Resultado mayor que cero" />
        <Stat icon={TrendingDown} label="Negativas" value={executions ? String(executions.negativeNet) : "…"} color="error.main" hint="Resultado menor que cero" />
        <Stat icon={CircleDashed} label="Sin resultado" value={executions ? String(executions.pnlUnknown) : "…"} hint="Todavía no tienen PnL" />
      </Box>

      <Card>
        <CardContent>
          <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", gap: 1, mb: 1 }}>
            <Typography variant="h6">Resultado por mes</Typography>
            <IconTip title="Cada barra suma el PnL que ya guardaste. Un mes vacío no es un cero del mercado.">
              <Info size={16} />
            </IconTip>
            <Box sx={{ flexGrow: 1 }} />
            <IconTip title="Ver la muestra" component={Link} href="/estadisticas">
              <ChartColumn size={16} />
            </IconTip>
          </Stack>
          <MonthChart months={months} />
        </CardContent>
      </Card>

    </Stack>
  );
}

function Mini({ label, value, hint }) {
  return (
    <Stack spacing={0.2}>
      <Typography variant="body2" color="text.secondary">{label}</Typography>
      <Typography sx={{ fontWeight: 800 }}>{value}</Typography>
      <Typography variant="caption" color="text.secondary">{hint}</Typography>
    </Stack>
  );
}

function typeLabel(type) {
  return { SIM: "Simulación", FUNDED: "Fondeo", PERSONAL: "Dinero real", DEMO: "Demo" }[type] || type;
}

function Stat({ icon: Icon, label, value, hint, color = "text.primary" }) {
  return (
    <Card>
      <CardContent>
        <Stack direction="row" spacing={0.8} sx={{ alignItems: "center", mb: 0.6 }}>
          <Icon size={16} />
          <Typography color="text.secondary">{label}</Typography>
        </Stack>
        <Typography sx={{ fontSize: "1.7rem", fontWeight: 800, lineHeight: 1.1, color }}>{value}</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.6 }}>{hint}</Typography>
      </CardContent>
    </Card>
  );
}

function MonthChart({ months }) {
  if (!months.length) return <Typography color="text.secondary">Leyendo los meses.</Typography>;
  const amounts = months.map((month) => (month.netUsd == null ? 0 : Math.abs(Number(month.netUsd))));
  const peak = Math.max(1, ...amounts);
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: "flex-end", minHeight: 160 }}>
      {months.map((month) => {
        const amount = month.netUsd == null ? 0 : Number(month.netUsd);
        const height = Math.max(4, Math.round((Math.abs(amount) / peak) * 112));
        return (
          <Stack key={month.key} sx={{ flex: 1, alignItems: "center", justifyContent: "flex-end", minWidth: 0 }}>
            <Typography variant="caption" sx={{ mb: 0.4 }}>{month.netUsd == null ? "—" : money(month.netUsd)}</Typography>
            <Box
              sx={{
                width: "70%",
                maxWidth: 36,
                height: month.observed ? height : 4,
                borderRadius: 1,
                bgcolor: amount < 0 ? "error.main" : "success.main",
                opacity: month.observed ? 1 : 0.35,
              }}
            />
            <Typography variant="caption" sx={{ mt: 0.5 }}>{month.label}</Typography>
          </Stack>
        );
      })}
    </Stack>
  );
}

function resultText(value) {
  if (value == null) return "$0.00";
  return money(value);
}

function resultColor(value) {
  if (value == null || Number(value) === 0) return "text.primary";
  return Number(value) < 0 ? "error.main" : "success.main";
}

const INVESTING_URL = "https://es.investing.com/indices/cboe-nasdaq-100-voltility";
const FINVIZ_URL = "https://finviz.com/map?t=sec_ndx";
