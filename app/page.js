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
import { useCallback, useEffect, useState } from "react";
import Chip from "@mui/material/Chip";
import StatusChip from "../components/StatusChip";
import { api, money, percent } from "../lib/api";

const OUTCOMES = [
  { id: "POSITIVE", label: "Positiva" },
  { id: "NEGATIVE", label: "Negativa" },
  { id: "BREAKEVEN_UNKNOWN", label: "Break even sin clasificar" },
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

  const load = useCallback(async () => {
    const [active, today, context] = await Promise.all([
      api("/accounts/active"),
      api("/journal/today"),
      api("/market/context"),
    ]);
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
        Fase 1: checklist, cuenta y límites. No se envían órdenes y no hay señales de entrada. Los patrones siguen pendientes.
      </Alert>
      {error ? <Alert severity="error">{error}</Alert> : null}
      {market ? (
        <Alert severity="warning">
          Conexión de datos: desconocida. {market.note}
        </Alert>
      ) : null}

      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", lg: "1fr 1fr" } }}>
        <Card>
          <CardContent>
            <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 1 }}>
              <Typography variant="h6">Cuenta activa</Typography>
              {account?.isSynthetic ? <Chip size="small" label="Dato sintético" color="info" sx={{ fontWeight: 700 }} /> : null}
            </Stack>
            {account ? (
              <Stack spacing={0.6}>
                <Typography sx={{ fontWeight: 700 }}>{account.name}</Typography>
                <Typography color="text.secondary">{account.provider}</Typography>
                <Typography>Base {money(account.baseAmount)} · riesgo {percent(account.riskPercent)}</Typography>
                <Typography>Tope por trade {money(account.maxLossPerTrade)} · pérdida diaria {money(account.maxDailyLoss)}</Typography>
                <Typography>Objetivo {money(account.dailyProfitTarget)} · saldo nominal {money(account.nominalBalance)} (no se usa)</Typography>
                <Typography color="text.secondary">Zona {account.timezone}. Drawdown no configurado.</Typography>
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

      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", lg: "1.2fr 0.8fr" } }}>
        <Card>
          <CardContent>
            <Typography variant="h6" sx={{ mb: 1 }}>Checklist del día</Typography>
            <Stack>
              {(journal?.checklist || []).map((item) => (
                <FormControlLabel
                  key={item.id}
                  control={<Checkbox checked={item.done} onChange={(event) => patch({ checklist: { [item.id]: event.target.checked } })} />}
                  label={item.label}
                />
              ))}
            </Stack>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <Typography variant="h6" sx={{ mb: 1 }}>Fuentes para revisar</Typography>
            <Typography color="text.secondary" sx={{ mb: 1 }}>No hay titulares cargados.</Typography>
            <Stack spacing={0.8}>
              {(market?.sources || []).map((source) => (
                <Typography key={source.id} component="a" href={source.url} target="_blank" rel="noreferrer" color="primary">
                  {source.label}
                </Typography>
              ))}
            </Stack>
          </CardContent>
        </Card>
      </Box>
    </Stack>
  );
}

function labelOutcome(outcome) {
  return OUTCOMES.find((item) => item.id === outcome)?.label || outcome;
}
