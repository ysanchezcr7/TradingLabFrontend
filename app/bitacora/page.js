"use client";

import Alert from "@mui/material/Alert";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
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
  venue: "SIM",
  symbol: "MNQ",
  side: "BUY",
  quantity: "1",
  entryPrice: "",
  exitPrice: "",
  stopPrice: "",
  realizedPnl: "",
  exitMode: "",
  emotion: "",
  compliance: "UNKNOWN",
  note: "",
  stopMovedToEntry: false,
};

export default function JournalPage() {
  const [rows, setRows] = useState([]);
  const [report, setReport] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");

  async function load() {
    const [executions, reconciliation] = await Promise.all([
      api("/journal/executions"),
      api("/journal/executions/reconciliation"),
    ]);
    setRows(executions);
    setReport(reconciliation);
  }

  useEffect(() => {
    load().catch((err) => setError(err.message));
  }, []);

  function setField(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function save(event) {
    event.preventDefault();
    setError("");
    try {
      await api("/journal/executions", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          exitPrice: form.exitPrice || null,
          stopPrice: form.stopPrice || null,
          realizedPnl: form.realizedPnl || null,
          exitMode: form.exitMode || null,
          emotion: form.emotion || null,
          note: form.note || null,
        }),
      });
      setForm(EMPTY);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function remove(id) {
    setError("");
    try {
      await api(`/journal/executions/${id}`, { method: "DELETE" });
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <Stack spacing={2}>
      <Alert severity="info">
        Anotar aquí no envía órdenes. El resultado neto solo aparece si lo escribís o si llega importado. El break even sigue sin clasificar.
      </Alert>
      {error ? <Alert severity="error">{error}</Alert> : null}
      {report ? (
        <Alert severity="warning">
          {report.note} Sim {report.counts.sim} · real {report.counts.live} · manual {report.counts.manual} · importadas {report.counts.imported} · PnL desconocido {report.counts.pnlUnknown}.
        </Alert>
      ) : null}

      <Card>
        <CardContent>
          <Typography variant="h4" component="h1" sx={{ mb: 2 }}>Registrar operación</Typography>
          <Stack component="form" spacing={1.4} onSubmit={save}>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.2}>
              <TextField select label="Dónde" value={form.venue} onChange={(event) => setField("venue", event.target.value)} fullWidth>
                <MenuItem value="SIM">Simulación</MenuItem>
                <MenuItem value="LIVE">Real</MenuItem>
                <MenuItem value="REPLAY">Replay</MenuItem>
              </TextField>
              <TextField select label="Instrumento" value={form.symbol} onChange={(event) => setField("symbol", event.target.value)} fullWidth>
                <MenuItem value="MNQ">MNQ</MenuItem>
                <MenuItem value="NQ">NQ</MenuItem>
              </TextField>
              <TextField select label="Lado" value={form.side} onChange={(event) => setField("side", event.target.value)} fullWidth>
                <MenuItem value="BUY">Compra</MenuItem>
                <MenuItem value="SELL">Venta</MenuItem>
              </TextField>
            </Stack>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.2}>
              <TextField label="Contratos" value={form.quantity} onChange={(event) => setField("quantity", event.target.value)} required fullWidth />
              <TextField label="Entrada" value={form.entryPrice} onChange={(event) => setField("entryPrice", event.target.value)} required fullWidth />
              <TextField label="Salida" value={form.exitPrice} onChange={(event) => setField("exitPrice", event.target.value)} fullWidth />
              <TextField label="Stop" value={form.stopPrice} onChange={(event) => setField("stopPrice", event.target.value)} fullWidth />
            </Stack>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.2}>
              <TextField label="PnL neto observado" value={form.realizedPnl} onChange={(event) => setField("realizedPnl", event.target.value)} fullWidth />
              <TextField select label="Cumplimiento" value={form.compliance} onChange={(event) => setField("compliance", event.target.value)} fullWidth>
                <MenuItem value="UNKNOWN">Desconocido</MenuItem>
                <MenuItem value="CUMPLIO">Cumplió el plan</MenuItem>
                <MenuItem value="NO_CUMPLIO">No cumplió el plan</MenuItem>
              </TextField>
              <TextField label="Emoción" value={form.emotion} onChange={(event) => setField("emotion", event.target.value)} fullWidth />
            </Stack>
            <TextField label="Nota" value={form.note} onChange={(event) => setField("note", event.target.value)} />
            <FormControlLabel
              control={<Checkbox checked={form.stopMovedToEntry} onChange={(event) => setField("stopMovedToEntry", event.target.checked)} />}
              label="Moví el stop a la entrada. Esto no clasifica el resultado."
            />
            <Button type="submit" variant="contained" sx={{ alignSelf: "flex-start" }}>Guardar registro</Button>
          </Stack>
        </CardContent>
      </Card>

      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Origen</TableCell>
            <TableCell>Lado</TableCell>
            <TableCell align="right">Entrada</TableCell>
            <TableCell align="right">Salida</TableCell>
            <TableCell align="right">PnL</TableCell>
            <TableCell>Conciliación</TableCell>
            <TableCell />
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell>{row.venue} · {row.source === "MANUAL" ? "manual" : row.source}{row.synthetic ? " · sintético" : ""}</TableCell>
              <TableCell>{row.side === "BUY" ? "Compra" : "Venta"} {row.symbol} × {row.quantity}</TableCell>
              <TableCell align="right">{row.entryPrice}</TableCell>
              <TableCell align="right">{row.exitPrice ?? "—"}</TableCell>
              <TableCell align="right">{row.pnlStatus === "OBSERVED" ? money(row.realizedPnl) : "Desconocido"}</TableCell>
              <TableCell>{row.reconciled ? `NT8 ${row.externalId}` : "Sin id de NT8"} · {row.breakeven.note}</TableCell>
              <TableCell>
                {row.source === "MANUAL" ? <Button size="small" onClick={() => remove(row.id)}>Borrar</Button> : null}
              </TableCell>
            </TableRow>
          ))}
          {rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7}>No hay operaciones registradas.</TableCell>
            </TableRow>
          ) : null}
        </TableBody>
      </Table>
    </Stack>
  );
}
