"use client";

import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Checkbox from "@mui/material/Checkbox";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import FormControlLabel from "@mui/material/FormControlLabel";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { ChevronLeft, ChevronRight, Info } from "lucide-react";
import { useEffect, useState } from "react";
import IconTip from "../../components/IconTip";
import { api, money } from "../../lib/api";

const EMPTY = {
  venue: "SIM",
  symbol: "MNQ",
  side: "BUY",
  orderType: "",
  exitOrderType: "",
  orderName: "",
  quantity: "1",
  entryPrice: "",
  exitPrice: "",
  stopPrice: "",
  targetPrice: "",
  limitPrice: "",
  favorablePoints: "",
  adversePoints: "",
  commission: "",
  slippage: "",
  openedAt: "",
  closedAt: "",
  realizedPnl: "",
  riskAmount: "",
  exitMode: "",
  emotion: "",
  compliance: "UNKNOWN",
  note: "",
  stopMovedToEntry: false,
  ruleMarks: {},
};

const WEEKDAYS = ["D", "L", "M", "X", "J", "V", "S"];
const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

export default function JournalPage() {
  const [rows, setRows] = useState([]);
  const [rules, setRules] = useState([]);
  const [book, setBook] = useState(null);
  const [account, setAccount] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [drafts, setDrafts] = useState({});
  const [registerOpen, setRegisterOpen] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [listMode, setListMode] = useState("recent");
  const [pickedDate, setPickedDate] = useState("");
  const [monthCursor, setMonthCursor] = useState(() => monthKey(new Date()));
  const [error, setError] = useState("");

  async function load() {
    const [executions, plan, stats, active] = await Promise.all([
      api("/journal/executions"),
      api("/plan/rules"),
      api("/analytics"),
      api("/accounts/active").catch(() => null),
    ]);
    setRows(executions);
    setRules(plan);
    setBook(stats?.accountBook || null);
    setAccount(active);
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
          targetPrice: form.targetPrice || null,
          limitPrice: form.limitPrice || null,
          orderType: form.orderType || null,
          exitOrderType: form.exitOrderType || null,
          orderName: form.orderName || null,
          favorablePoints: form.favorablePoints || null,
          adversePoints: form.adversePoints || null,
          commission: form.commission || null,
          slippage: form.slippage || null,
          openedAt: form.openedAt || null,
          closedAt: form.closedAt || null,
          realizedPnl: form.realizedPnl || null,
          riskAmount: form.riskAmount || null,
          exitMode: form.exitMode || null,
          emotion: form.emotion || null,
          note: form.note || null,
          ruleIds: markedIds(form.ruleMarks, "FOLLOWED"),
          violatedRuleIds: markedIds(form.ruleMarks, "VIOLATED"),
        }),
      });
      setForm(EMPTY);
      setRegisterOpen(false);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  function chooseRule(id, result) {
    setForm((current) => ({
      ...current,
      ruleMarks: { ...current.ruleMarks, [id]: current.ruleMarks[id] === result ? undefined : result },
    }));
  }

  async function mark(row, ruleId, result) {
    const current = row.rules || [];
    const existing = current.find((item) => item.id === ruleId);
    const next = current.filter((item) => item.id !== ruleId);
    if (!existing || existing.result !== result) next.push({ id: ruleId, result });
    setError("");
    try {
      await api(`/journal/executions/${row.id}/rules`, {
        method: "PATCH",
        body: JSON.stringify({
          followedIds: next.filter((item) => item.result === "FOLLOWED").map((item) => item.id),
          violatedIds: next.filter((item) => item.result === "VIOLATED").map((item) => item.id),
        }),
      });
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  function changeRow(row, key, value) {
    setDrafts((current) => ({
      ...current,
      [row.id]: { ...blankDraft(row), ...current[row.id], [key]: value },
    }));
  }

  async function saveRow(row) {
    const draft = drafts[row.id] || blankDraft(row);
    setError("");
    try {
      await api(`/journal/executions/${row.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          riskAmount: draft.riskAmount || null,
          realizedPnl: draft.realizedPnl || null,
          favorablePoints: draft.favorablePoints || null,
          adversePoints: draft.adversePoints || null,
          note: draft.note || null,
        }),
      });
      setDrafts((current) => {
        const next = { ...current };
        delete next[row.id];
        return next;
      });
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function remove(id) {
    setError("");
    try {
      await api(`/journal/executions/${id}`, { method: "DELETE" });
      setSelectedId(null);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  const zone = account?.timezone || "America/New_York";
  const today = sessionDate(new Date().toISOString(), zone);
  const days = new Map((book?.days || []).map((day) => [day.date, day]));
  const visible = rows
    .filter((row) => (listMode === "open" ? row.realizedPnl == null : row.realizedPnl != null))
    .filter((row) => !pickedDate || tradeDate(row, zone) === pickedDate)
    .sort((left, right) => tradeStamp(right) - tradeStamp(left));
  const selected = rows.find((row) => row.id === selectedId) || null;

  return (
    <Stack spacing={2}>
      <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", gap: 1 }}>
        <Stack direction="row" spacing={0.4} sx={{ alignItems: "center" }}>
          <Typography variant="h4" component="h1">Órdenes</Typography>
          <IconTip title="Cada operación guarda el lado, los precios y el resultado. Si NinjaTrader la manda, aquí completas el recorrido. Desde aquí no se envían órdenes.">
            <Info size={18} />
          </IconTip>
        </Stack>
        <Button variant="contained" onClick={() => setRegisterOpen(true)}>Registrar</Button>
      </Stack>
      {error ? <Alert severity="error">{error}</Alert> : null}

      <Box sx={{ display: "grid", gap: 1.2, gridTemplateColumns: { xs: "1fr 1fr", md: "repeat(3, 1fr)" } }}>
        <Metric label="Neto" value={book?.netUsd == null ? "—" : money(book.netUsd)} color={pnlColor(book?.netUsd)} hint={book?.highestDay ? `Día mayor ${shortDate(book.highestDay.date)} · ${money(book.highestDay.netUsd)}` : "Sin resultado guardado"} />
        <Metric label="Positivas" value={book ? String(book.positiveCount) : "…"} color="success.main" hint={book?.avgPositiveUsd ? `Promedio ${money(book.avgPositiveUsd)}` : "Sin resultado positivo"} />
        <Metric label="Negativas" value={book ? String(book.negativeCount) : "…"} color="error.main" hint={book?.avgNegativeUsd ? `Promedio ${money(book.avgNegativeUsd)}` : "Sin resultado negativo"} />
        <Metric label="Abiertas" value={book ? String(book.openCount) : "…"} hint="Todavía no tienen salida" />
        <Metric label="Racha de días" value={streakText(book?.dayStreak, "día", "días")} color={streakColor(book?.dayStreak)} hint="Días seguidos con el mismo signo" />
        <Metric label="Racha de operaciones" value={streakText(book?.tradeStreak, "operación", "operaciones")} color={streakColor(book?.tradeStreak)} hint="Cierres seguidos con el mismo signo" />
      </Box>

      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", lg: "1.15fr 0.85fr" }, alignItems: "start" }}>
        <Card>
          <CardContent>
            <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", mb: 1 }}>
              <Typography variant="h6" sx={{ textTransform: "capitalize" }}>{monthTitle(monthCursor)}</Typography>
              <Stack direction="row">
                <IconTip title="Mes anterior" onClick={() => setMonthCursor((current) => shiftMonth(current, -1))}>
                  <ChevronLeft size={18} />
                </IconTip>
                <IconTip title="Mes siguiente" onClick={() => setMonthCursor((current) => shiftMonth(current, 1))}>
                  <ChevronRight size={18} />
                </IconTip>
              </Stack>
            </Stack>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1.2 }}>
              Cada día suma el resultado guardado de la cuenta activa. Un día vacío no es un cero.
            </Typography>
            <Box sx={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 0.6 }}>
              {WEEKDAYS.map((label) => (
                <Typography key={label} variant="caption" color="text.secondary" sx={{ textAlign: "center" }}>{label}</Typography>
              ))}
              {monthCells(monthCursor).map((day, index) => {
                if (!day) return <Box key={`empty-${index}`} />;
                const key = `${monthCursor}-${String(day).padStart(2, "0")}`;
                const entry = days.get(key);
                const picked = pickedDate === key;
                return (
                  <Box
                    key={key}
                    component="button"
                    type="button"
                    onClick={() => setPickedDate((current) => (current === key ? "" : key))}
                    sx={{
                      minHeight: 62,
                      border: "1px solid",
                      borderColor: picked ? "primary.main" : key === today ? "text.secondary" : "divider",
                      borderRadius: 1,
                      bgcolor: "transparent",
                      color: "inherit",
                      cursor: "pointer",
                      p: 0.4,
                      textAlign: "left",
                    }}
                  >
                    <Typography variant="caption" color="text.secondary">{day}</Typography>
                    {entry?.netUsd != null ? (
                      <Typography variant="caption" sx={{ display: "block", fontWeight: 700, color: pnlColor(entry.netUsd), lineHeight: 1.15 }}>
                        {money(entry.netUsd)}
                      </Typography>
                    ) : entry ? (
                      <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>Abierta</Typography>
                    ) : null}
                  </Box>
                );
              })}
            </Box>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Stack direction="row" spacing={1} sx={{ mb: 1.2 }}>
              <Button size="small" variant={listMode === "recent" ? "contained" : "text"} onClick={() => setListMode("recent")}>Recientes</Button>
              <Button size="small" variant={listMode === "open" ? "contained" : "text"} onClick={() => setListMode("open")}>Abiertas</Button>
            </Stack>
            {pickedDate ? (
              <Button size="small" onClick={() => setPickedDate("")} sx={{ mb: 1 }}>{shortDate(pickedDate)} · ver todas</Button>
            ) : null}
            <Stack direction="row" sx={{ px: 1, mb: 0.6 }}>
              <Typography variant="caption" color="text.secondary" sx={{ flex: 1 }}>Símbolo</Typography>
              <Typography variant="caption" color="text.secondary" sx={{ flex: 1 }}>Cierre</Typography>
              <Typography variant="caption" color="text.secondary" sx={{ flex: 1, textAlign: "right" }}>Resultado</Typography>
            </Stack>
            <Stack spacing={0.6}>
              {visible.map((row) => (
                <Box
                  key={row.id}
                  component="button"
                  type="button"
                  onClick={() => setSelectedId(row.id)}
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    width: "100%",
                    border: "1px solid",
                    borderColor: "divider",
                    borderRadius: 1,
                    bgcolor: "transparent",
                    color: "inherit",
                    cursor: "pointer",
                    px: 1,
                    py: 0.9,
                    textAlign: "left",
                  }}
                >
                  <Typography sx={{ flex: 1, fontWeight: 700 }}>{row.symbol}</Typography>
                  <Typography sx={{ flex: 1 }} color="text.secondary">{shortDate(tradeDate(row, zone)) || "Sin fecha"}</Typography>
                  <Typography sx={{ flex: 1, textAlign: "right", fontWeight: 700, color: row.realizedPnl == null ? "text.secondary" : pnlColor(row.realizedPnl) }}>
                    {row.realizedPnl == null ? "Abierta" : money(row.realizedPnl)}
                  </Typography>
                </Box>
              ))}
              {visible.length === 0 ? (
                <Typography color="text.secondary">
                  {rows.length === 0 ? "Todavía no hay operaciones. Llegan de NinjaTrader o las registras aquí." : "No hay operaciones en esta vista."}
                </Typography>
              ) : null}
            </Stack>
          </CardContent>
        </Card>
      </Box>

      <Dialog open={registerOpen} onClose={() => setRegisterOpen(false)} fullWidth maxWidth="md">
        <DialogTitle>Registrar operación</DialogTitle>
        <DialogContent>
          <Stack component="form" id="registrar-operacion" spacing={1.4} onSubmit={save} sx={{ pt: 0.5 }}>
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
              <TextField select label="Dirección" value={form.side} onChange={(event) => setField("side", event.target.value)} fullWidth>
                <MenuItem value="BUY">Largo</MenuItem>
                <MenuItem value="SELL">Corto</MenuItem>
              </TextField>
              <TextField select label="Tipo de entrada" value={form.orderType} onChange={(event) => setField("orderType", event.target.value)} fullWidth>
                <MenuItem value="">Sin indicar</MenuItem>
                {ORDER_TYPES.map((item) => <MenuItem key={item.value} value={item.value}>{item.label}</MenuItem>)}
              </TextField>
            </Stack>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.2}>
              <TextField label="Contratos" value={form.quantity} onChange={(event) => setField("quantity", event.target.value)} required fullWidth />
              <TextField label="Entrada" value={form.entryPrice} onChange={(event) => setField("entryPrice", event.target.value)} required fullWidth />
              <TextField label="Salida" value={form.exitPrice} onChange={(event) => setField("exitPrice", event.target.value)} fullWidth />
              <TextField label="Stop" value={form.stopPrice} onChange={(event) => setField("stopPrice", event.target.value)} fullWidth />
            </Stack>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.2}>
              <TextField label="Objetivo" value={form.targetPrice} onChange={(event) => setField("targetPrice", event.target.value)} fullWidth />
              <TextField label="Precio límite" value={form.limitPrice} onChange={(event) => setField("limitPrice", event.target.value)} fullWidth />
              <TextField select label="Tipo de salida" value={form.exitOrderType} onChange={(event) => setField("exitOrderType", event.target.value)} fullWidth>
                <MenuItem value="">Sin indicar</MenuItem>
                {ORDER_TYPES.map((item) => <MenuItem key={item.value} value={item.value}>{item.label}</MenuItem>)}
              </TextField>
              <TextField label="Nombre de la orden" value={form.orderName} onChange={(event) => setField("orderName", event.target.value)} fullWidth />
            </Stack>
            <Typography color="text.secondary">{pointLabel(tradePoints(form.side, form.entryPrice, form.exitPrice)) || "Los puntos aparecen al escribir la entrada y la salida."}</Typography>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.2}>
              <TextField label="Recorrido a favor" value={form.favorablePoints} onChange={(event) => setField("favorablePoints", event.target.value)} fullWidth />
              <TextField label="Recorrido en contra" value={form.adversePoints} onChange={(event) => setField("adversePoints", event.target.value)} fullWidth />
              <TextField label="Comisión USD" value={form.commission} onChange={(event) => setField("commission", event.target.value)} fullWidth />
              <TextField label="Deslizamiento USD" value={form.slippage} onChange={(event) => setField("slippage", event.target.value)} fullWidth />
            </Stack>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.2}>
              <TextField label="Hora de entrada" type="datetime-local" value={form.openedAt} onChange={(event) => setField("openedAt", event.target.value)} fullWidth slotProps={{ inputLabel: { shrink: true } }} />
              <TextField label="Hora de salida" type="datetime-local" value={form.closedAt} onChange={(event) => setField("closedAt", event.target.value)} fullWidth slotProps={{ inputLabel: { shrink: true } }} />
              <TextField label="Cuánto se arriesgó USD" value={form.riskAmount} onChange={(event) => setField("riskAmount", event.target.value)} fullWidth />
              <TextField label="Resultado USD" value={form.realizedPnl} onChange={(event) => setField("realizedPnl", event.target.value)} fullWidth helperText="Negativo si se perdió" />
            </Stack>
            <TextField label="Por qué salió así" value={form.note} onChange={(event) => setField("note", event.target.value)} fullWidth />
            <RuleMarks rules={rules} marks={form.ruleMarks} onChoose={chooseRule} />
            <FormControlLabel
              control={<Checkbox checked={form.stopMovedToEntry} onChange={(event) => setField("stopMovedToEntry", event.target.checked)} />}
              label="Moví el stop a la entrada. Esto no clasifica el resultado."
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRegisterOpen(false)}>Cerrar</Button>
          <Button type="submit" form="registrar-operacion" variant="contained">Guardar registro</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(selected)} onClose={() => setSelectedId(null)} fullWidth maxWidth="sm">
        {selected ? (
          <>
            <DialogTitle>{selected.symbol} · {sideLabel(selected.side)} · {moneyOrOpen(selected.realizedPnl)}</DialogTitle>
            <DialogContent>
              <Stack spacing={1.2} sx={{ pt: 0.5 }}>
                <Typography color="text.secondary">
                  {venueLabel(selected.venue)} · {selected.quantity} contrato{Number(selected.quantity) === 1 ? "" : "s"}
                  {selected.source !== "MANUAL" ? " · NinjaTrader" : " · manual"}
                  {selected.orderType ? ` · ${orderTypeLabel(selected.orderType)}` : ""}
                </Typography>
                <Typography>
                  Entrada {selected.entryPrice}{selected.exitPrice ? ` · salida ${selected.exitPrice}` : " · sin salida"}
                  {selected.stopPrice ? ` · stop ${selected.stopPrice}` : ""}
                  {selected.targetPrice ? ` · objetivo ${selected.targetPrice}` : ""}
                </Typography>
                <Typography color="text.secondary">{pointLabel({ points: selected.points, result: selected.pointResult }) || "Sin puntos hasta que haya salida."}</Typography>
                <TextField size="small" label="Recorrido a favor" value={(drafts[selected.id] || blankDraft(selected)).favorablePoints} onChange={(event) => changeRow(selected, "favorablePoints", event.target.value)} />
                <TextField size="small" label="Recorrido en contra" value={(drafts[selected.id] || blankDraft(selected)).adversePoints} onChange={(event) => changeRow(selected, "adversePoints", event.target.value)} />
                <TextField size="small" label="Cuánto se arriesgó USD" value={(drafts[selected.id] || blankDraft(selected)).riskAmount} onChange={(event) => changeRow(selected, "riskAmount", event.target.value)} />
                <TextField size="small" label="Resultado USD" value={(drafts[selected.id] || blankDraft(selected)).realizedPnl} onChange={(event) => changeRow(selected, "realizedPnl", event.target.value)} helperText="Negativo si se perdió" />
                <TextField size="small" label="Por qué salió así" value={(drafts[selected.id] || blankDraft(selected)).note} onChange={(event) => changeRow(selected, "note", event.target.value)} />
                {(selected.limitNotes || []).map((note) => <Typography key={note} color="warning.main">{note}</Typography>)}
                <RuleMarks
                  rules={rules}
                  marks={Object.fromEntries((selected.rules || []).map((rule) => [rule.id, rule.result]))}
                  onChoose={(id, result) => mark(selected, id, result)}
                />
              </Stack>
            </DialogContent>
            <DialogActions>
              <Button color="warning" onClick={() => remove(selected.id)}>Borrar</Button>
              <Button onClick={() => setSelectedId(null)}>Cerrar</Button>
              <Button variant="contained" onClick={() => saveRow(selected)}>Guardar</Button>
            </DialogActions>
          </>
        ) : null}
      </Dialog>
    </Stack>
  );
}

function Metric({ label, value, hint, color = "text.primary" }) {
  return (
    <Card>
      <CardContent>
        <Typography variant="body2" color="text.secondary">{label}</Typography>
        <Typography sx={{ fontSize: "1.45rem", fontWeight: 800, lineHeight: 1.2, color, mt: 0.4 }}>{value}</Typography>
        <Typography variant="caption" color="text.secondary">{hint}</Typography>
      </CardContent>
    </Card>
  );
}

function RuleMarks({ rules, marks, onChoose }) {
  const parents = topRules(rules);
  if (!parents.length) return <Typography color="text.secondary">Las reglas se escriben en la bitácora.</Typography>;
  return (
    <Stack spacing={0.7}>
      <Typography sx={{ fontWeight: 700 }}>Reglas de esta operación</Typography>
      {parents.map((rule) => (
        <Stack key={rule.id} spacing={0.4}>
          <MarkRow text={rule.text} value={marks[rule.id]} onChoose={(result) => onChoose(rule.id, result)} />
          {childRules(rules, rule.id).filter((parameter) => parameter.active).map((parameter) => (
            <Box key={parameter.id} sx={{ pl: 1.5 }}>
              <MarkRow text={parameter.text} value={marks[parameter.id]} onChoose={(result) => onChoose(parameter.id, result)} />
            </Box>
          ))}
        </Stack>
      ))}
    </Stack>
  );
}

function MarkRow({ text, value, onChoose }) {
  return (
    <Stack direction="row" spacing={0.6} sx={{ alignItems: "center" }}>
      <Typography variant="body2" sx={{ flexGrow: 1 }}>{text}</Typography>
      <Button size="small" variant={value === "FOLLOWED" ? "contained" : "text"} onClick={() => onChoose("FOLLOWED")}>Sí</Button>
      <Button size="small" color="warning" variant={value === "VIOLATED" ? "contained" : "text"} onClick={() => onChoose("VIOLATED")}>No</Button>
    </Stack>
  );
}

function topRules(rules) {
  return (rules || []).filter((rule) => rule.active && !rule.parentId);
}

function childRules(rules, parentId) {
  return (rules || []).filter((rule) => rule.parentId === parentId);
}

const ORDER_TYPES = [
  { value: "MARKET", label: "Mercado" },
  { value: "LIMIT", label: "Límite" },
  { value: "STOP", label: "Stop" },
  { value: "STOP_LIMIT", label: "Stop límite" },
  { value: "MIT", label: "MIT" },
];

function blankDraft(row) {
  return {
    riskAmount: row.riskAmount || "",
    realizedPnl: row.realizedPnl || "",
    favorablePoints: row.favorablePoints || "",
    adversePoints: row.adversePoints || "",
    note: row.note || "",
  };
}

function sideLabel(side) {
  return side === "SELL" ? "Corto" : "Largo";
}

function orderTypeLabel(value) {
  return ORDER_TYPES.find((item) => item.value === value)?.label || value;
}

function tradePoints(side, entryPrice, exitPrice) {
  const entry = Number(entryPrice);
  const exit = Number(exitPrice);
  if (!entryPrice || !exitPrice || !Number.isFinite(entry) || !Number.isFinite(exit) || entry <= 0 || exit <= 0) return null;
  const raw = side === "SELL" ? entry - exit : exit - entry;
  const points = Math.round(raw * 10000) / 10000;
  return { points: String(points), result: points > 0 ? "GAIN" : points < 0 ? "LOSS" : "FLAT" };
}

function pointLabel(value) {
  if (!value?.points) return "";
  if (value.result === "GAIN") return `+${value.points} puntos`;
  if (value.result === "LOSS") return `${value.points} puntos`;
  return `${value.points} puntos`;
}

function markedIds(marks, result) {
  return Object.entries(marks || {}).filter(([, value]) => value === result).map(([id]) => Number(id));
}

function venueLabel(venue) {
  if (venue === "LIVE") return "Real";
  if (venue === "REPLAY") return "Replay";
  return "Simulación";
}

function pnlColor(value) {
  if (value == null || value === "" || Number(value) === 0) return "text.primary";
  return Number(value) < 0 ? "error.main" : "success.main";
}

function moneyOrOpen(value) {
  return value == null || value === "" ? "Abierta" : money(value);
}

function streakText(streak, one, many) {
  if (!streak || streak.direction === "NONE" || !streak.count) return "Sin racha";
  const word = streak.count === 1 ? one : many;
  return `${streak.count} ${word} ${streak.direction === "POSITIVE" ? "a favor" : "en contra"}`;
}

function streakColor(streak) {
  if (!streak || streak.direction === "NONE") return "text.primary";
  return streak.direction === "POSITIVE" ? "success.main" : "error.main";
}

function sessionDate(value, timeZone) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

function tradeDate(row, timeZone) {
  return sessionDate(row.closedAt || row.openedAt, timeZone);
}

function tradeStamp(row) {
  const value = row.closedAt || row.openedAt;
  const time = value ? new Date(value).getTime() : 0;
  return Number.isNaN(time) ? 0 : time;
}

function shortDate(value) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return "";
  const [, month, day] = value.split("-");
  return `${Number(day)} ${MONTHS[Number(month) - 1]?.slice(0, 3) || ""}`;
}

function monthKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function shiftMonth(key, delta) {
  const [year, month] = key.split("-").map(Number);
  const next = new Date(year, month - 1 + delta, 1);
  return monthKey(next);
}

function monthTitle(key) {
  const [year, month] = key.split("-").map(Number);
  return `${MONTHS[month - 1]} ${year}`;
}

function monthCells(key) {
  const [year, month] = key.split("-").map(Number);
  const first = new Date(Date.UTC(year, month - 1, 1));
  const count = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells = Array(first.getUTCDay()).fill(null);
  for (let day = 1; day <= count; day += 1) cells.push(day);
  while (cells.length % 7) cells.push(null);
  return cells;
}
