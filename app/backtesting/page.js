"use client";

import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useEffect, useState } from "react";
import { api, money } from "../../lib/api";

const EMPTY = {
  symbol: "MNQ",
  timeframe: "2M",
  exitMode: "UNDECLARED",
  commissionUsd: "",
  slippagePoints: "",
  decisionTime: "",
  side: "BUY",
  entryPrice: "",
  stopPrice: "",
  targetPrice: "",
  quantity: "1",
};

const PATHS = {
  HIT_2R: "Objetivo antes que el stop",
  STOPPED: "Stop antes que el objetivo",
  AMBIGUOUS: "Ambiguo en la misma vela",
  UNRESOLVED: "Sin resolución",
  INSUFFICIENT_DATA: "Datos insuficientes",
};

export default function BacktestingPage() {
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  async function load() {
    setRows(await api("/backtests"));
  }

  useEffect(() => {
    load().catch((err) => setError(err.message));
  }, []);

  function setField(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submit(cases) {
    setError("");
    try {
      const saved = await api("/backtests", {
        method: "POST",
        body: JSON.stringify({
          symbol: form.symbol,
          timeframe: form.timeframe,
          exitMode: form.exitMode,
          commissionUsd: form.commissionUsd || null,
          slippagePoints: form.slippagePoints || null,
          cases,
        }),
      });
      setResult(saved);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function measure(event) {
    event.preventDefault();
    if (!form.decisionTime) {
      setError("Falta la hora de decisión.");
      return;
    }
    await submit([
      {
        decisionTime: new Date(form.decisionTime).toISOString(),
        side: form.side,
        entryPrice: form.entryPrice,
        stopPrice: form.stopPrice,
        targetPrice: form.targetPrice,
        quantity: form.quantity,
      },
    ]);
  }

  async function remove(id) {
    setError("");
    try {
      await api(`/backtests/${id}`, { method: "DELETE" });
      if (result?.id === id) setResult(null);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  const summary = result?.summary;

  return (
    <Stack spacing={2}>
      <Alert severity="info">
        Una corrida no inventa entradas ni optimiza el tramo de test. La salida por Nube y por EMA20 no se simulan. No se publica una tasa de acierto.
      </Alert>
      {error ? <Alert severity="error">{error}</Alert> : null}
      {summary ? (
        <Alert severity="warning">
          {result.duplicate ? "Esta configuración ya estaba guardada. " : ""}
          Muestra {summary.n}. Objetivo {summary.hit2R}. Stop {summary.stopped}. Ambiguos {summary.ambiguous}. Sin resolución {summary.unresolved}. {summary.winRateReason} {summary.entryNote}
        </Alert>
      ) : null}

      <Card>
        <CardContent>
          <Typography variant="h4" component="h1" sx={{ mb: 2 }}>Medir un caso explícito</Typography>
          <Stack component="form" spacing={1.4} onSubmit={measure}>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.2}>
              <TextField select label="Instrumento" value={form.symbol} onChange={(event) => setField("symbol", event.target.value)} fullWidth>
                <MenuItem value="MNQ">MNQ</MenuItem>
                <MenuItem value="NQ">NQ</MenuItem>
              </TextField>
              <TextField select label="Temporalidad" value={form.timeframe} onChange={(event) => setField("timeframe", event.target.value)} fullWidth>
                {["2M", "5M", "15M", "30M", "1H", "2H", "4H", "D", "W"].map((item) => (
                  <MenuItem key={item} value={item}>{item}</MenuItem>
                ))}
              </TextField>
              <TextField select label="Salida" value={form.exitMode} onChange={(event) => setField("exitMode", event.target.value)} fullWidth>
                <MenuItem value="UNDECLARED">Sin definir</MenuItem>
                <MenuItem value="EMA20">EMA20, sin simular</MenuItem>
                <MenuItem value="NUBE">Nube, sin simular</MenuItem>
              </TextField>
            </Stack>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.2}>
              <TextField label="Comisión USD" value={form.commissionUsd} onChange={(event) => setField("commissionUsd", event.target.value)} fullWidth />
              <TextField label="Deslizamiento en puntos" value={form.slippagePoints} onChange={(event) => setField("slippagePoints", event.target.value)} fullWidth />
              <TextField type="datetime-local" label="Decisión" value={form.decisionTime} onChange={(event) => setField("decisionTime", event.target.value)} slotProps={{ inputLabel: { shrink: true } }} required fullWidth />
            </Stack>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.2}>
              <TextField select label="Lado" value={form.side} onChange={(event) => setField("side", event.target.value)} fullWidth>
                <MenuItem value="BUY">Compra</MenuItem>
                <MenuItem value="SELL">Venta</MenuItem>
              </TextField>
              <TextField label="Entrada" value={form.entryPrice} onChange={(event) => setField("entryPrice", event.target.value)} required fullWidth />
              <TextField label="Stop" value={form.stopPrice} onChange={(event) => setField("stopPrice", event.target.value)} required fullWidth />
              <TextField label="Objetivo" value={form.targetPrice} onChange={(event) => setField("targetPrice", event.target.value)} required fullWidth />
              <TextField label="Contratos" value={form.quantity} onChange={(event) => setField("quantity", event.target.value)} required fullWidth />
            </Stack>
            <Stack direction="row" spacing={1}>
              <Button type="submit" variant="contained">Medir caso</Button>
              <Button type="button" onClick={() => submit([])}>Guardar corrida sin entradas</Button>
            </Stack>
          </Stack>
        </CardContent>
      </Card>

      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Corrida</TableCell>
            <TableCell>Estado</TableCell>
            <TableCell align="right">Muestra</TableCell>
            <TableCell>Neto</TableCell>
            <TableCell />
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell>{row.symbol} {row.timeframe}</TableCell>
              <TableCell>{row.status === "INSUFFICIENT_DATA" ? "Sin entradas" : "Medida"}</TableCell>
              <TableCell align="right">{row.summary?.n ?? 0}</TableCell>
              <TableCell>{money(row.summary?.netUsd)}</TableCell>
              <TableCell><Button size="small" onClick={() => remove(row.id)}>Borrar</Button></TableCell>
            </TableRow>
          ))}
          {rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={5}>No hay corridas.</TableCell>
            </TableRow>
          ) : null}
        </TableBody>
      </Table>
      {result?.cases?.length ? (
        <Stack spacing={0.5}>
          {result.cases.map((item) => (
            <Typography key={item.id} variant="body2">
              {item.side === "BUY" ? "Compra" : "Venta"} · {PATHS[item.path] || item.path} · tramo {item.split} · neto {money(item.netUsd)}
            </Typography>
          ))}
        </Stack>
      ) : null}
    </Stack>
  );
}
