"use client";

import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import Chip from "@mui/material/Chip";
import NewsList from "../components/NewsList";
import PlanGroup from "../components/PlanGroup";
import StatusChip from "../components/StatusChip";
import { api, money, percent } from "../lib/api";
import { principalNews, quoteColor, signed, timeLabel, whenLabel } from "../lib/market-brief";

const OUTCOMES = [
  { id: "POSITIVE", label: "Positiva" },
  { id: "NEGATIVE", label: "Negativa" },
  { id: "BREAKEVEN_UNKNOWN", label: "Break even sin clasificar" },
];

const ACCOUNT_TYPES = [
  { id: "SIM", label: "Simulación" },
  { id: "FUNDED", label: "Fondeo" },
  { id: "PERSONAL", label: "Dinero real" },
  { id: "DEMO", label: "Demo" },
];

export default function HomePage() {
  const [account, setAccount] = useState(null);
  const [journal, setJournal] = useState(null);
  const [market, setMarket] = useState(null);
  const [risk, setRisk] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [loss, setLoss] = useState("");
  const [exposure, setExposure] = useState("");
  const [sheet, setSheet] = useState(null);
  const [dayNote, setDayNote] = useState("");
  const [brief, setBrief] = useState(null);
  const [newsRefreshing, setNewsRefreshing] = useState(false);
  const [newsReply, setNewsReply] = useState(null);

  const load = useCallback(async () => {
    const [active, today, context, plan, marketBrief] = await Promise.all([
      api("/accounts/active"),
      api("/journal/today"),
      api("/market/context"),
      api("/plan/today"),
      api("/market/brief"),
    ]);
    setBrief(marketBrief);
    setSheet(plan);
    setDayNote(plan?.note || "");
    setAccount(active);
    setJournal(today);
    setMarket(context);
    setLoss(today?.realizedLoss ?? "");
    setExposure(today?.openExposure ?? "");
    if (active?.id) {
      setRisk(await api(`/accounts/${active.id}/risk`));
    }
  }, []);

  useEffect(() => {
    load().catch((err) => setError(err.message || "No se pudo conectar con la API."));
  }, [load]);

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

  async function saveReview(body) {
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      const next = await api("/plan/today", { method: "PATCH", body: JSON.stringify(body) });
      setSheet(next);
      setDayNote(next.note || "");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function toggleRule(rule) {
    const reviewedRuleIds = sheetItems(sheet?.rules)
      .filter((item) => (item.id === rule.id ? !item.reviewed : item.reviewed))
      .map((item) => item.id);
    saveReview({ reviewedRuleIds });
  }

  async function patch(body) {
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      const next = await api("/journal/today", { method: "PATCH", body: JSON.stringify(body) });
      setJournal(next);
      setLoss(next.realizedLoss ?? "");
      setExposure(next.openExposure ?? "");
      if (account?.id) setRisk(await api(`/accounts/${account.id}/risk`));
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Stack spacing={2}>
      <Alert severity="info">
        El día se resume aquí. Antes de operar, repasa la hoja del Trading Plan. Las reglas y las operaciones se escriben en la bitácora. No se envían órdenes.
      </Alert>
      {error ? <Alert severity="error">{error}</Alert> : null}
      {market ? (
        <Alert severity="warning">
          Conexión de datos: desconocida. {market.note}
        </Alert>
      ) : null}

      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: "1fr" }}>
        <Card>
          <CardContent>
            <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 1, flexWrap: "wrap" }}>
              <Typography variant="h6">Hoja del Trading Plan</Typography>
              {sheet?.rules?.length ? (
                <Chip size="small" color={sheet.complete ? "success" : "warning"} label={sheet.complete ? "Revisión de hoy hecha" : `Pendiente · faltan ${sheet.pendingCount}`} />
              ) : null}
            </Stack>
            <Typography color="text.secondary" sx={{ mb: 1 }}>
              {sheet ? `${sheet.sessionDate} · ${sheet.timezone}. ` : ""}
              Repasa tus reglas antes de la sesión. Marcarlas no autoriza una entrada.
            </Typography>
            {sheet?.rules?.length ? (
              <Stack>
                {rulesByKind(sheet.rules).map((group) => (
                  <PlanGroup key={group.id} title={group.label} detail={groupDetail(group.rules)}>
                    <Stack spacing={0.2}>
                    {group.rules.map((rule) => (
                      <Stack key={rule.id} spacing={0.2}>
                        <FormControlLabel
                          control={<Checkbox checked={rule.reviewed} disabled={saving} onChange={() => toggleRule(rule)} />}
                          label={rule.text}
                        />
                        {(rule.parameters || []).map((parameter) => (
                          <FormControlLabel
                            key={parameter.id}
                            sx={{ pl: 3 }}
                            control={<Checkbox checked={parameter.reviewed} disabled={saving} onChange={() => toggleRule(parameter)} />}
                            label={`Parámetro · ${parameter.text}`}
                          />
                        ))}
                      </Stack>
                    ))}
                    </Stack>
                  </PlanGroup>
                ))}
                <TextField
                  label="Nota de hoy"
                  value={dayNote}
                  onChange={(event) => setDayNote(event.target.value)}
                  fullWidth
                  size="small"
                  sx={{ mt: 1 }}
                  helperText="Lo escribes tú. No es una señal."
                />
                <Button variant="contained" disabled={saving} onClick={() => saveReview({ note: dayNote })} sx={{ alignSelf: "flex-start" }}>
                  Guardar nota
                </Button>
                <Typography sx={{ fontWeight: 700, mt: 0.6 }}>Seguimiento</Typography>
                <Typography color="text.secondary">
                  Hoy {sheet.sessionDate}: {sheet.complete ? "chequeado" : `incompleto, ${sheet.reviewedCount} de ${sheet.rules.length}`}. El registro solo dice que marcaste la hoja.
                </Typography>
                {(sheet.history || []).filter((day) => day.sessionDate !== sheet.sessionDate).map((day) => (
                  <Typography key={day.sessionDate}>
                    {day.sessionDate} · {day.checked ? "Chequeado" : "Incompleto"} · {day.reviewedCount} de {day.ruleCount}
                  </Typography>
                ))}
              </Stack>
            ) : (
              <Typography color="text.secondary">Escribe primero tus reglas en la bitácora. La hoja del día sale de ellas.</Typography>
            )}
            <Button component={Link} href="/bitacora" variant="outlined" sx={{ alignSelf: "flex-start", mt: 1.2 }}>
              Editar el plan
            </Button>
          </CardContent>
        </Card>
      </Box>

      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", lg: "0.8fr 1.2fr" } }}>
        <Card>
          <CardContent>
            <Typography variant="h6" sx={{ mb: 1 }}>Volatilidad</Typography>
            <Typography sx={{ fontWeight: 700 }}>Nasdaq 100 · VXN</Typography>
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
            <Typography color="text.secondary" sx={{ mt: 0.8, mb: 1.2 }}>{brief?.volatility?.note}</Typography>
            <Stack spacing={0.8}>
              <Typography component="a" href={INVESTING_URL} target="_blank" rel="noreferrer" color="primary">
                Investing · volatilidad Nasdaq 100
              </Typography>
              <Typography component="a" href={TRADINGVIEW_URL} target="_blank" rel="noreferrer" color="primary">
                TradingView · mercado Nasdaq 100
              </Typography>
            </Stack>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 1, flexWrap: "wrap" }}>
              <Typography variant="h6">Noticias principales</Typography>
              <Button size="small" variant="outlined" onClick={refreshNews} disabled={newsRefreshing}>
                {newsRefreshing ? "Actualizando" : "Actualizar"}
              </Button>
            </Stack>
            {newsReply ? <Alert severity={newsReply.ok ? "success" : "warning"} sx={{ mb: 1 }}>{newsReply.text}</Alert> : null}
            <Typography color="text.secondary" sx={{ mb: 1 }}>
              Las tres más próximas. Alto es la marca de Forex Factory. No es una señal.
              {brief?.news?.checkedAt ? ` Leídas a las ${timeLabel(brief.news.checkedAt)}.` : ""}
            </Typography>
            {brief?.news?.error ? <Typography color="text.secondary">{brief.news.error}</Typography> : null}
            {principalNews(brief?.news?.items).length ? (
              <Box sx={{ mb: 1.2 }}>
                <NewsList items={principalNews(brief.news.items)} />
              </Box>
            ) : (
              <Typography color="text.secondary" sx={{ mb: 1.2 }}>
                {brief ? "Hoy no hay eventos High en el calendario de esta semana." : "Leyendo el calendario."}
              </Typography>
            )}
            <Button component={Link} href="/noticias" variant="outlined">Ver todas</Button>
          </CardContent>
        </Card>
      </Box>

      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", lg: "1fr 1fr" } }}>
        <Card>
          <CardContent>
            <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 1, flexWrap: "wrap" }}>
              <Typography variant="h6">Tu cuenta</Typography>
              {account?.isSynthetic ? <Chip size="small" label="Referencia" color="info" sx={{ fontWeight: 700 }} /> : null}
              {account ? <Chip size="small" label={typeLabel(account.type)} /> : null}
            </Stack>
            {account ? (
              <Stack spacing={0.6}>
                <Typography sx={{ fontWeight: 700 }}>{account.name}</Typography>
                <Typography color="text.secondary">{account.provider || "Sin firma o bróker"}</Typography>
                <Typography>Base {money(account.baseAmount)} · riesgo {percent(account.riskPercent)}</Typography>
                <Typography>Tope por trade {money(account.maxLossPerTrade)} · pérdida diaria {money(account.maxDailyLoss)}</Typography>
                <Typography>Objetivo {money(account.dailyProfitTarget)} · saldo nominal {money(account.nominalBalance)} (no se usa)</Typography>
                <Typography color="text.secondary">
                  Zona {account.timezone}. {account.drawdownLimit ? `Drawdown ${money(account.drawdownUsed)} de ${money(account.drawdownLimit)}.` : "Drawdown no configurado."}
                </Typography>
                <Button component={Link} href="/perfil" variant="outlined" sx={{ alignSelf: "flex-start", mt: 0.6 }}>
                  Editar en el perfil
                </Button>
              </Stack>
            ) : (
              <Typography color="text.secondary">No hay cuenta activa.</Typography>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 1, flexWrap: "wrap" }}>
              <Typography variant="h6">Límites de hoy</Typography>
              {risk ? <StatusChip status={risk.status} /> : null}
              {journal?.evaluation ? <StatusChip status={journal.evaluation.status} /> : null}
            </Stack>
            {risk ? (
              <Stack spacing={0.6}>
                <Typography>Base × porcentaje: {money(risk.components.basePercent.amount)}</Typography>
                <Typography>Tope por trade: {money(risk.components.maxLossPerTrade.amount)}</Typography>
                <Typography>Presupuesto diario restante: {money(risk.components.remainingDaily.amount)}</Typography>
                <Typography>
                  Drawdown: {risk.components.drawdownMargin.applicable ? money(risk.components.drawdownMargin.amount) : "No configurado"}
                </Typography>
                <Typography>Riesgo permitido: {money(risk.allowedRisk)}</Typography>
                {risk.reasons.map((reason) => (
                  <Typography key={reason} color="text.secondary">{reason}</Typography>
                ))}
                {risk.notes.map((note) => (
                  <Typography key={note} color="text.secondary">{note}</Typography>
                ))}
              </Stack>
            ) : (
              <Typography color="text.secondary">Los límites aparecen cuando la API responde.</Typography>
            )}
          </CardContent>
        </Card>
      </Box>

      <Card>
        <CardContent>
          <Typography variant="h6" sx={{ mb: 1 }}>Resultados de la jornada</Typography>
          <Typography color="text.secondary" sx={{ mb: 1.5 }}>
            {journal ? `${journal.sessionDate} · ${journal.timezone}` : "Sin jornada"}
            {journal ? ` · ${journal.evaluation.tradeCount} ${journal.evaluation.tradeCount === 1 ? "registro" : "registros"}` : ""}
          </Typography>
          <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap", mb: 1.5 }}>
            {OUTCOMES.map((outcome) => (
              <Button key={outcome.id} variant="outlined" disabled={saving} onClick={() => patch({ recordOutcome: outcome.id })}>
                {outcome.label}
              </Button>
            ))}
            <Button color="inherit" onClick={() => patch({ clearTrades: true })}>Limpiar</Button>
          </Stack>
          <Typography sx={{ mb: 1.5 }}>
            {(journal?.trades || []).map((trade, index) => `${index + 1}. ${labelOutcome(trade)}`).join(" · ") || "Sin resultados registrados."}
          </Typography>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.2}>
            <TextField label="Pérdida realizada USD" value={loss} onChange={(event) => setLoss(event.target.value)} size="small" />
            <TextField label="Exposición abierta USD" value={exposure} onChange={(event) => setExposure(event.target.value)} size="small" />
            <Button variant="contained" onClick={() => patch({ realizedLoss: loss === "" ? null : loss, openExposure: exposure === "" ? null : exposure })}>
              Guardar importes
            </Button>
            <Button onClick={() => patch({ realizedLoss: "0.00", openExposure: "0.00" })}>Aún en cero</Button>
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  );
}

const INVESTING_URL = "https://es.investing.com/indices/cboe-nasdaq-100-voltility";
const TRADINGVIEW_URL = "https://www.tradingview.com/heatmap/stock/#{\"dataSource\":\"NASDAQ100\",\"blockColor\":\"change\",\"blockSize\":\"market_cap_basic\",\"grouping\":\"sector\"}";

const RULE_KINDS = [
  { id: "ROUTINE", label: "Rutina" },
  { id: "ANALYSIS", label: "Análisis" },
  { id: "ENTRY", label: "Entrada" },
  { id: "EXIT", label: "Salida" },
  { id: "RISK", label: "Riesgo" },
];

function sheetItems(rules) {
  return (rules || []).flatMap((rule) => [rule, ...(rule.parameters || [])]);
}

function groupDetail(rules) {
  const items = rules.flatMap((rule) => [rule, ...(rule.parameters || [])]);
  const done = items.filter((item) => item.reviewed).length;
  return `${done}/${items.length}`;
}

function rulesByKind(rules) {
  return RULE_KINDS.map((kind) => ({
    ...kind,
    rules: (rules || []).filter((rule) => (rule.kind || "ANALYSIS") === kind.id),
  })).filter((group) => group.rules.length);
}

function labelOutcome(outcome) {
  return OUTCOMES.find((item) => item.id === outcome)?.label || outcome;
}

function typeLabel(type) {
  return ACCOUNT_TYPES.find((item) => item.id === type)?.label || type;
}
