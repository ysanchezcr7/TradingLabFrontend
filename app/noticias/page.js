"use client";

import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { Info } from "lucide-react";
import { useEffect, useState } from "react";
import IconTip from "../../components/IconTip";
import NewsList from "../../components/NewsList";
import { api } from "../../lib/api";
import { ALERTS_KEY, timeLabel } from "../../lib/market-brief";

const FOREX_FACTORY_URL = "https://www.forexfactory.com/";

function updateMessage(news) {
  const count = news?.items?.length || 0;
  const when = news?.checkedAt ? timeLabel(news.checkedAt) : "";
  const events = count === 1 ? "1 evento" : `${count} eventos`;
  return `Noticias actualizadas${when ? ` a las ${when}` : ""}. ${events}.`;
}

export default function NewsPage() {
  const [brief, setBrief] = useState(null);
  const [error, setError] = useState("");
  const [alertsOn, setAlertsOn] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [reply, setReply] = useState(null);

  async function loadNews(refresh, announce) {
    setRefreshing(true);
    if (announce) setReply(null);
    try {
      const next = await api(refresh ? "/market/brief?refresh=1" : "/market/brief");
      setBrief(next);
      setError("");
      if (announce) {
        setReply(next.news?.error
          ? { ok: false, text: next.news.error }
          : { ok: true, text: updateMessage(next.news) });
      }
    } catch (err) {
      setError(err.message);
      if (announce) setReply({ ok: false, text: "No se pudo actualizar las noticias." });
    } finally {
      setRefreshing(false);
    }
  }

  useEffect(() => {
    setAlertsOn(window.localStorage.getItem(ALERTS_KEY) === "1" && window.Notification?.permission === "granted");
    loadNews(false);
    const timer = window.setInterval(() => loadNews(true), 2 * 60 * 1000);
    return () => window.clearInterval(timer);
  }, []);

  async function enableAlerts() {
    if (!window.Notification) return;
    const permission = await window.Notification.requestPermission();
    const on = permission === "granted";
    if (on) window.localStorage.setItem(ALERTS_KEY, "1");
    else window.localStorage.removeItem(ALERTS_KEY);
    setAlertsOn(on);
  }

  const items = brief?.news?.items || [];
  const note = [
    brief?.news?.note || "Eventos que Forex Factory marca como High. No es una señal.",
    "La franja roja y la etiqueta Alto son esa marca.",
    "El aviso del navegador sale con el sitio abierto, cuando aparece un evento nuevo.",
  ].join(" ");

  return (
    <Stack spacing={2}>
      {error ? <Alert severity="error">{error}</Alert> : null}
      <Card>
        <CardContent>
          <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 1, flexWrap: "wrap" }}>
            <Typography variant="h4" component="h1">Noticias</Typography>
            <IconTip title={note}>
              <Info size={16} />
            </IconTip>
            <Chip size="small" color={alertsOn ? "success" : "default"} label={alertsOn ? "Avisos activos" : "Avisos apagados"} />
            <Button variant="contained" onClick={() => loadNews(true, true)} disabled={refreshing}>
              {refreshing ? "Actualizando" : "Actualizar"}
            </Button>
          </Stack>
          {reply ? <Alert severity={reply.ok ? "success" : "warning"} sx={{ mb: 1 }}>{reply.text}</Alert> : null}
          {brief?.news?.checkedAt ? (
            <Typography color="text.secondary" sx={{ mb: 1 }}>
              Leídas a las {timeLabel(brief.news.checkedAt)}. Con la página abierta se vuelven a pedir cada 2 minutos.
            </Typography>
          ) : null}
          {brief?.news?.error ? <Typography color="text.secondary" sx={{ mb: 1 }}>{brief.news.error}</Typography> : null}
          {items.length ? (
            <Box sx={{ mb: 1.4 }}>
              <NewsList items={items} />
            </Box>
          ) : (
            <Typography color="text.secondary" sx={{ mb: 1.4 }}>
              {brief ? "Hoy no hay eventos High en el calendario de esta semana." : "Leyendo el calendario."}
            </Typography>
          )}
          <Button variant="outlined" onClick={enableAlerts} disabled={alertsOn} sx={{ mr: 1, mb: 1 }}>
            {alertsOn ? "Avisos activos" : "Activar avisos"}
          </Button>
          <Typography component="a" href={FOREX_FACTORY_URL} target="_blank" rel="noreferrer" color="primary" sx={{ display: "block" }}>
            Forex Factory · noticias
          </Typography>
        </CardContent>
      </Card>
    </Stack>
  );
}
