"use client";

import Alert from "@mui/material/Alert";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api, money } from "../../lib/api";

export default function StatsPage() {
  const [data, setData] = useState(null);
  const [coverage, setCoverage] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/analytics").then(setData).catch((err) => setError(err.message));
    api("/catalog/coverage").then(setCoverage).catch((err) => setError(err.message));
  }, []);

  const executions = data?.executions;

  return (
    <Stack spacing={2}>
      <Alert severity="warning">{data?.winRateReason || "La tasa de acierto no se publica."}</Alert>
      {error ? <Alert severity="error">{error}</Alert> : null}
      <Card>
        <CardContent>
          <Typography variant="h4" component="h1" sx={{ mb: 1 }}>Muestra observada</Typography>
          <Typography color="text.secondary" sx={{ mb: 2 }}>
            El neto sale solo de resultados que ya traen PnL. Un neto positivo no es una tasa de acierto ni una probabilidad.
          </Typography>
          <Stack spacing={0.6}>
            <Line label="Operaciones" value={executions ? String(executions.n) : "…"} />
            <Line label="PnL observado" value={executions ? String(executions.pnlObserved) : "…"} />
            <Line label="PnL desconocido" value={executions ? String(executions.pnlUnknown) : "…"} />
            <Line label="Neto observado" value={executions ? money(executions.netUsd) : "…"} />
            <Line label="Período" value={period(executions)} />
          </Stack>
        </CardContent>
      </Card>
      <Card>
        <CardContent>
          <Typography variant="h6" sx={{ mb: 0.6 }}>Herramientas</Typography>
          <Typography color="text.secondary" sx={{ mb: 1 }}>{coverage?.note || "Leyendo las herramientas."}</Typography>
          <Stack spacing={0.4}>
            {(coverage?.timeframes || []).map((item) => (
              <Typography key={item.code}>{item.label} · {item.code}: {item.bars} {item.bars === 1 ? "vela guardada" : "velas guardadas"}</Typography>
            ))}
            {(coverage?.indicators || []).map((item) => (
              <Typography key={item.id}>
                {item.name}: {item.observed == null ? "sin código de datos" : `${item.observed} ${item.observed === 1 ? "lectura observada" : "lecturas observadas"}`}
              </Typography>
            ))}
          </Stack>
          <Typography component={Link} href="/catalogo" color="primary" sx={{ display: "inline-block", mt: 1 }}>
            Editar las herramientas
          </Typography>
        </CardContent>
      </Card>
      <Card>
        <CardContent>
          <Typography sx={{ fontWeight: 700, mb: 1 }}>Cobertura</Typography>
          <Typography variant="body2">{data?.coverage.volatilityReason || "Cargando."}</Typography>
          <Typography variant="body2">{data?.coverage.patternReason || ""}</Typography>
          <Typography variant="body2" sx={{ mt: 1 }}>
            Oportunidades registradas: {data ? data.opportunities.n : "…"}. Corridas: {data ? data.backtests.runs : "…"}. Casos medidos: {data ? data.backtests.cases : "…"}.
          </Typography>
        </CardContent>
      </Card>
    </Stack>
  );
}

function Line({ label, value }) {
  return (
    <Stack direction="row" sx={{ justifyContent: "space-between", gap: 2 }}>
      <Typography color="text.secondary">{label}</Typography>
      <Typography sx={{ fontWeight: 700 }}>{value}</Typography>
    </Stack>
  );
}

function period(executions) {
  if (!executions) return "…";
  if (!executions.periodStart) return "Sin período";
  return `${executions.periodStart.slice(0, 10)} → ${executions.periodEnd.slice(0, 10)}`;
}
