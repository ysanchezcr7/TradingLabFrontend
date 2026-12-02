"use client";

import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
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
import StatusChip from "../../components/StatusChip";
import { api } from "../../lib/api";

const EMPTY = {
  symbol: "MNQ",
  direction: "BUY",
  predominantTrend: "UNKNOWN",
  weeklyTrend: "",
  patterns: [],
  insideRange: "UNKNOWN",
  firstOpeningCandle: "",
  betweenNoonAndOne: "",
  slPoints: "",
  estimatedCostPerContract: "",
  disposition: "RECORDED",
  note: "",
};

const DISPOSITION = {
  TAKEN: "Tomada",
  NOT_TAKEN: "No tomada",
  RECORDED: "Registro",
  REJECTED: "Rechazada",
};

export default function OpportunitiesPage() {
  const [catalog, setCatalog] = useState(null);
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  async function load() {
    const [nextCatalog, nextRows] = await Promise.all([api("/opportunities/catalog"), api("/opportunities")]);
    setCatalog(nextCatalog);
    setRows(nextRows);
  }

  useEffect(() => {
    load().catch((err) => setError(err.message));
  }, []);

  function setField(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function togglePattern(id) {
    setForm((current) => ({
      ...current,
      patterns: current.patterns.includes(id) ? current.patterns.filter((item) => item !== id) : [...current.patterns, id],
    }));
  }

  async function evaluate(event) {
    event.preventDefault();
    setError("");
    try {
      const saved = await api("/opportunities/evaluate", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          weeklyTrend: form.weeklyTrend || null,
          firstOpeningCandle: triState(form.firstOpeningCandle),
          betweenNoonAndOne: triState(form.betweenNoonAndOne),
          slPoints: form.slPoints || null,
          estimatedCostPerContract: form.estimatedCostPerContract || null,
          note: form.note || null,
        }),
      });
      setResult(saved);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function remove(id) {
    setError("");
    try {
      await api(`/opportunities/${id}`, { method: "DELETE" });
      if (result?.id === id) setResult(null);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <Stack spacing={2}>
      <Alert severity="info">
        Evaluar una observación no envía órdenes. Un patrón pendiente no puede quedar validado. La preparación y su confirmación cuentan como una sola oportunidad.
      </Alert>
      {error ? <Alert severity="error">{error}</Alert> : null}
      {result ? (
        <Alert severity={result.status === "REJECTED" ? "error" : "warning"}>
          {result.duplicate ? "Esta observación ya estaba registrada. " : ""}
          {result.direction === "BUY" ? "Compra" : result.direction === "SELL" ? "Venta" : "Sin dirección"} {result.symbol}
          {Array.isArray(result.labels) && result.labels.length ? ` · ${result.labels.join(", ")}` : ""}. Cuenta como {result.tradeCount} {result.tradeCount === 1 ? "operación" : "operaciones"}.
          {" "}{(result.reasons || []).join(" ")}
        </Alert>
      ) : null}

      {catalog ? (
        <Stack spacing={1}>
          {catalog.patterns.map((pattern) => (
            <Card key={pattern.id} variant="outlined">
              <CardContent sx={{ py: 1.4, "&:last-child": { pb: 1.4 } }}>
                <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 0.4 }}>
                  <Typography sx={{ fontWeight: 700 }}>{pattern.id}</Typography>
                  <StatusChip status="PENDING" />
                  <Typography variant="body2" color="text.secondary">{pattern.timeframe}</Typography>
                </Stack>
                <Typography variant="body2">{pattern.summary} Pendiente: {pattern.pending.join(", ")}.</Typography>
              </CardContent>
            </Card>
          ))}
        </Stack>
      ) : null}

      <Card>
        <CardContent>
          <Typography variant="h4" component="h1" sx={{ mb: 2 }}>Registrar observación</Typography>
          <Stack component="form" spacing={1.4} onSubmit={evaluate}>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.2}>
              <TextField select label="Instrumento" value={form.symbol} onChange={(event) => setField("symbol", event.target.value)} fullWidth>
                <MenuItem value="MNQ">MNQ</MenuItem>
                <MenuItem value="NQ">NQ</MenuItem>
              </TextField>
              <TextField select label="Dirección" value={form.direction} onChange={(event) => setField("direction", event.target.value)} fullWidth>
                <MenuItem value="BUY">Compra</MenuItem>
                <MenuItem value="SELL">Venta</MenuItem>
              </TextField>
              <TextField select label="Tendencia predominante" value={form.predominantTrend} onChange={(event) => setField("predominantTrend", event.target.value)} fullWidth>
                <MenuItem value="BULLISH">Alcista</MenuItem>
                <MenuItem value="BEARISH">Bajista</MenuItem>
                <MenuItem value="UNKNOWN">Desconocida</MenuItem>
              </TextField>
              <TextField select label="Semanal" value={form.weeklyTrend} onChange={(event) => setField("weeklyTrend", event.target.value)} fullWidth>
                <MenuItem value="">Sin informar</MenuItem>
                <MenuItem value="BULLISH">Alcista</MenuItem>
                <MenuItem value="BEARISH">Bajista</MenuItem>
                <MenuItem value="UNKNOWN">Desconocido</MenuItem>
              </TextField>
            </Stack>
            <Stack direction="row" sx={{ flexWrap: "wrap" }}>
              {(catalog?.patterns || []).map((pattern) => (
                <FormControlLabel
                  key={pattern.id}
                  control={<Checkbox checked={form.patterns.includes(pattern.id)} onChange={() => togglePattern(pattern.id)} />}
                  label={pattern.id}
                />
              ))}
            </Stack>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.2}>
              <TextField select label="Rango" value={form.insideRange} onChange={(event) => setField("insideRange", event.target.value)} fullWidth>
                <MenuItem value="UNKNOWN">No sé</MenuItem>
                <MenuItem value="INSIDE">Dentro</MenuItem>
                <MenuItem value="OUTSIDE">Fuera</MenuItem>
              </TextField>
              <TextField select label="Primera vela de apertura" value={form.firstOpeningCandle} onChange={(event) => setField("firstOpeningCandle", event.target.value)} fullWidth>
                <MenuItem value="">No sé</MenuItem>
                <MenuItem value="true">Sí</MenuItem>
                <MenuItem value="false">No</MenuItem>
              </TextField>
              <TextField select label="Entre 12 y 1" value={form.betweenNoonAndOne} onChange={(event) => setField("betweenNoonAndOne", event.target.value)} fullWidth>
                <MenuItem value="">No sé</MenuItem>
                <MenuItem value="true">Sí</MenuItem>
                <MenuItem value="false">No</MenuItem>
              </TextField>
            </Stack>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.2}>
              <TextField label="Stop en puntos" value={form.slPoints} onChange={(event) => setField("slPoints", event.target.value)} fullWidth />
              <TextField label="Costo por contrato" value={form.estimatedCostPerContract} onChange={(event) => setField("estimatedCostPerContract", event.target.value)} fullWidth />
              <TextField select label="Qué hiciste" value={form.disposition} onChange={(event) => setField("disposition", event.target.value)} fullWidth>
                <MenuItem value="RECORDED">Solo registro</MenuItem>
                <MenuItem value="TAKEN">La tomé</MenuItem>
                <MenuItem value="NOT_TAKEN">No la tomé</MenuItem>
              </TextField>
            </Stack>
            <TextField label="Nota" value={form.note} onChange={(event) => setField("note", event.target.value)} />
            <Button type="submit" variant="contained" sx={{ alignSelf: "flex-start" }}>Evaluar</Button>
          </Stack>
        </CardContent>
      </Card>

      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Dirección</TableCell>
            <TableCell>Etiquetas</TableCell>
            <TableCell>Estado</TableCell>
            <TableCell>Disposición</TableCell>
            <TableCell align="right">Operaciones</TableCell>
            <TableCell />
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell>{row.direction === "BUY" ? "Compra" : row.direction === "SELL" ? "Venta" : "Sin dirección"} {row.symbol}</TableCell>
              <TableCell>{Array.isArray(row.labels) && row.labels.length ? row.labels.join(", ") : "—"}</TableCell>
              <TableCell><StatusChip status={row.status} /></TableCell>
              <TableCell>{DISPOSITION[row.disposition] || row.disposition}</TableCell>
              <TableCell align="right">{row.tradeCount}</TableCell>
              <TableCell><Button size="small" onClick={() => remove(row.id)}>Borrar</Button></TableCell>
            </TableRow>
          ))}
          {rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6}>No hay oportunidades registradas.</TableCell>
            </TableRow>
          ) : null}
        </TableBody>
      </Table>
    </Stack>
  );
}

function triState(value) {
  if (value === "true") return true;
  if (value === "false") return false;
  return null;
}
