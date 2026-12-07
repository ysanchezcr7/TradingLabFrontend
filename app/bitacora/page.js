"use client";

import Alert from "@mui/material/Alert";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { Check, Info, Pencil, Plus, Trash2, X } from "lucide-react";
import { useEffect, useState } from "react";
import IconTip from "../../components/IconTip";
import PlanGroup from "../../components/PlanGroup";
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

export default function JournalPage() {
  const [rows, setRows] = useState([]);
  const [report, setReport] = useState(null);
  const [rules, setRules] = useState([]);
  const [results, setResults] = useState(null);
  const [ruleText, setRuleText] = useState("");
  const [ruleKind, setRuleKind] = useState("ANALYSIS");
  const [parameterText, setParameterText] = useState("");
  const [parameterParent, setParameterParent] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editingText, setEditingText] = useState("");
  const [editingKind, setEditingKind] = useState("ANALYSIS");
  const [form, setForm] = useState(EMPTY);
  const [drafts, setDrafts] = useState({});
  const [registerOpen, setRegisterOpen] = useState(false);
  const [openKinds, setOpenKinds] = useState([]);
  const [error, setError] = useState("");

  async function load() {
    const [executions, reconciliation, plan, summary] = await Promise.all([
      api("/journal/executions"),
      api("/journal/executions/reconciliation"),
      api("/plan/rules"),
      api("/plan/results"),
    ]);
    setRows(executions);
    setReport(reconciliation);
    setRules(plan);
    setResults(summary);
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

  async function addRule(event) {
    event.preventDefault();
    setError("");
    try {
      await api("/plan/rules", { method: "POST", body: JSON.stringify({ text: ruleText, kind: ruleKind }) });
      setRuleText("");
      revealKind(ruleKind);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function addParameter(event, parentId) {
    event.preventDefault();
    setError("");
    try {
      await api("/plan/rules", { method: "POST", body: JSON.stringify({ text: parameterText, parentId }) });
      setParameterText("");
      setParameterParent(null);
      revealKind("ENTRY");
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  function revealKind(id) {
    setOpenKinds((current) => (current.includes(id) ? current : [...current, id]));
  }

  function toggleKind(id) {
    setOpenKinds((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  function startEdit(rule) {
    setEditingId(rule.id);
    setEditingText(rule.text);
    setEditingKind(rule.kind || "ANALYSIS");
    revealKind(rule.kind || "ANALYSIS");
  }

  async function saveEdit(event) {
    event.preventDefault();
    setError("");
    try {
      const current = rules.find((rule) => rule.id === editingId);
      const body = current?.parentId ? { text: editingText } : { text: editingText, kind: editingKind };
      await api(`/plan/rules/${editingId}`, { method: "PATCH", body: JSON.stringify(body) });
      if (!current?.parentId) revealKind(editingKind);
      setEditingId(null);
      setEditingText("");
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function toggleActive(rule) {
    setError("");
    try {
      await api(`/plan/rules/${rule.id}`, { method: "PATCH", body: JSON.stringify({ active: !rule.active }) });
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function removeRule(id) {
    setError("");
    try {
      await api(`/plan/rules/${id}`, { method: "DELETE" });
      setForm((current) => {
        const ruleMarks = { ...current.ruleMarks };
        delete ruleMarks[id];
        return { ...current, ruleMarks };
      });
      await load();
    } catch (err) {
      setError(err.message);
    }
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
      [row.id]: {
        ...blankDraft(row),
        ...current[row.id],
        [key]: value,
      },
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
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <Stack spacing={2}>
      <Stack direction="row" sx={{ justifyContent: "flex-end" }}>
        <IconTip title="Cada operación guarda el lado, los precios, los puntos, cuánto arriesgaste, el resultado y las reglas. Si NinjaTrader manda la orden, completas aquí el recorrido. Desde aquí no se envían órdenes.">
          <Info size={18} />
        </IconTip>
      </Stack>
      {error ? <Alert severity="error">{error}</Alert> : null}

      <Card>
        <CardContent>
          <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", mb: 1 }}>
            <Typography variant="h4" component="h1">Trading Plan</Typography>
            <IconTip title="Rutina, análisis, entrada, salida o riesgo. Una entrada puede llevar parámetros. Activar una regla no autoriza la entrada.">
              <Info size={18} />
            </IconTip>
          </Stack>
          <Stack component="form" direction={{ xs: "column", sm: "row" }} spacing={1.2} onSubmit={addRule} sx={{ mb: 1.5, alignItems: "center" }}>
            <TextField select label="Tipo" value={ruleKind} onChange={(event) => setRuleKind(event.target.value)} sx={{ minWidth: 140 }}>
              {RULE_KINDS.map((kind) => <MenuItem key={kind.id} value={kind.id}>{kind.label}</MenuItem>)}
            </TextField>
            <TextField label="Nueva regla" value={ruleText} onChange={(event) => setRuleText(event.target.value)} fullWidth />
            <IconTip title="Agregar regla" type="submit" color="primary"><Plus size={18} /></IconTip>
          </Stack>
          <Stack>
            {rulesByKind(rules).map((group) => (
              <PlanGroup
                key={group.id}
                title={group.label}
                detail={String(group.rules.length)}
                expanded={openKinds.includes(group.id)}
                onChange={() => toggleKind(group.id)}
              >
                <Stack spacing={0.4}>
                {group.rules.map((rule) => (
                  <Stack key={rule.id} spacing={0.6}>
                    {editingId === rule.id ? (
                      <Stack component="form" direction={{ xs: "column", sm: "row" }} spacing={1} onSubmit={saveEdit} sx={{ alignItems: "center" }}>
                        <TextField select label="Tipo" value={editingKind} onChange={(event) => setEditingKind(event.target.value)} sx={{ minWidth: 140 }} size="small">
                          {RULE_KINDS.map((kind) => <MenuItem key={kind.id} value={kind.id}>{kind.label}</MenuItem>)}
                        </TextField>
                        <TextField value={editingText} onChange={(event) => setEditingText(event.target.value)} fullWidth size="small" label="Texto" />
                        <IconTip title="Guardar" type="submit" color="primary"><Check size={18} /></IconTip>
                        <IconTip title="Cancelar" onClick={() => setEditingId(null)}><X size={18} /></IconTip>
                      </Stack>
                    ) : (
                      <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                        <FormControlLabel
                          sx={{ flexGrow: 1, mr: 0 }}
                          control={<Checkbox checked={rule.active} onChange={() => toggleActive(rule)} />}
                          label={rule.text}
                        />
                        <IconTip title="Editar" onClick={() => startEdit(rule)}><Pencil size={18} /></IconTip>
                        <IconTip title="Quitar" onClick={() => removeRule(rule.id)}><Trash2 size={18} /></IconTip>
                      </Stack>
                    )}
                    {rule.kind === "ENTRY" ? (
                      <Stack spacing={0.6} sx={{ pl: { xs: 0, sm: 4 } }}>
                        {childRules(rules, rule.id).map((parameter) => (
                          editingId === parameter.id ? (
                            <Stack key={parameter.id} component="form" direction={{ xs: "column", sm: "row" }} spacing={1} onSubmit={saveEdit} sx={{ alignItems: "center" }}>
                              <TextField value={editingText} onChange={(event) => setEditingText(event.target.value)} fullWidth size="small" label="Texto" />
                              <IconTip title="Guardar" type="submit" color="primary"><Check size={18} /></IconTip>
                              <IconTip title="Cancelar" onClick={() => setEditingId(null)}><X size={18} /></IconTip>
                            </Stack>
                          ) : (
                            <Stack key={parameter.id} direction="row" spacing={1} sx={{ alignItems: "center" }}>
                              <FormControlLabel
                                sx={{ flexGrow: 1, mr: 0 }}
                                control={<Checkbox checked={parameter.active} onChange={() => toggleActive(parameter)} />}
                                label={parameter.text}
                              />
                              <IconTip title="Editar parámetro" onClick={() => startEdit(parameter)}><Pencil size={18} /></IconTip>
                              <IconTip title="Quitar parámetro" onClick={() => removeRule(parameter.id)}><Trash2 size={18} /></IconTip>
                            </Stack>
                          )
                        ))}
                        <Stack component="form" direction={{ xs: "column", sm: "row" }} spacing={1} onSubmit={(event) => addParameter(event, rule.id)}>
                          <TextField
                            size="small"
                            value={parameterParent === rule.id ? parameterText : ""}
                            onChange={(event) => {
                              setParameterParent(rule.id);
                              setParameterText(event.target.value);
                            }}
                            fullWidth
                            placeholder="Parámetro"
                            slotProps={{ htmlInput: { "aria-label": "Parámetro de esta entrada" } }}
                          />
                          <IconTip title="Agregar parámetro" type="submit" color="primary"><Plus size={18} /></IconTip>
                        </Stack>
                      </Stack>
                    ) : null}
                  </Stack>
                ))}
                </Stack>
              </PlanGroup>
            ))}
            {rules.length === 0 ? <Typography color="text.secondary">Todavía no hay reglas.</Typography> : null}
          </Stack>
        </CardContent>
      </Card>

      <Dialog open={registerOpen} onClose={() => setRegisterOpen(false)} fullWidth maxWidth="md">
        <DialogTitle>Registrar operación</DialogTitle>
        <DialogContent>
          <Stack component="form" id="registrar-operacion" spacing={1.4} onSubmit={save} sx={{ pt: 0.5 }}>
            {error ? <Alert severity="error">{error}</Alert> : null}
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
            <Typography color="text.secondary">{pointLabel(tradePoints(form.side, form.entryPrice, form.exitPrice)) || "Los puntos aparecen al escribir la entrada y la salida. Positivo es ganancia y negativo es pérdida."}</Typography>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.2}>
              <TextField label="Recorrido a favor" value={form.favorablePoints} onChange={(event) => setField("favorablePoints", event.target.value)} fullWidth helperText="Puntos que se movió a tu favor. Vacío si no lo sabes." />
              <TextField label="Recorrido en contra" value={form.adversePoints} onChange={(event) => setField("adversePoints", event.target.value)} fullWidth helperText="Puntos que se movió en tu contra. El sistema no los inventa." />
            </Stack>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.2}>
              <TextField label="Comisión USD" value={form.commission} onChange={(event) => setField("commission", event.target.value)} fullWidth />
              <TextField label="Deslizamiento USD" value={form.slippage} onChange={(event) => setField("slippage", event.target.value)} fullWidth />
              <TextField label="Hora de entrada" type="datetime-local" value={form.openedAt} onChange={(event) => setField("openedAt", event.target.value)} fullWidth slotProps={{ inputLabel: { shrink: true } }} />
              <TextField label="Hora de salida" type="datetime-local" value={form.closedAt} onChange={(event) => setField("closedAt", event.target.value)} fullWidth slotProps={{ inputLabel: { shrink: true } }} />
            </Stack>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.2}>
              <TextField label="Cuánto se arriesgó USD" value={form.riskAmount} onChange={(event) => setField("riskAmount", event.target.value)} fullWidth />
              <TextField label="Cuánto se ganó o se perdió USD" value={form.realizedPnl} onChange={(event) => setField("realizedPnl", event.target.value)} fullWidth helperText="Negativo si se perdió" />
            </Stack>
            <TextField label="Por qué salió así" value={form.note} onChange={(event) => setField("note", event.target.value)} fullWidth placeholder="Si salió mal, escribe el motivo. Si salió bien, qué hiciste." />
            <Typography sx={{ fontWeight: 700 }}>Reglas de esta operación</Typography>
            <Typography color="text.secondary">Si salió mal, marca la que no se cumplió. Si salió bien, marca las que sí.</Typography>
            {topRules(rules).length ? (
              <Stack spacing={0.6}>
                {topRules(rules).map((rule) => (
                  <Stack key={rule.id} spacing={0.4}>
                    <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                      <Typography sx={{ flexGrow: 1 }}>{kindLabel(rule.kind)} · {rule.text}</Typography>
                      <Button type="button" size="small" variant={form.ruleMarks[rule.id] === "FOLLOWED" ? "contained" : "outlined"} onClick={() => chooseRule(rule.id, "FOLLOWED")}>Se cumplió</Button>
                      <Button type="button" size="small" color="warning" variant={form.ruleMarks[rule.id] === "VIOLATED" ? "contained" : "outlined"} onClick={() => chooseRule(rule.id, "VIOLATED")}>No se cumplió</Button>
                    </Stack>
                    {childRules(rules, rule.id).filter((parameter) => parameter.active).map((parameter) => (
                      <Stack key={parameter.id} direction="row" spacing={1} sx={{ alignItems: "center", pl: 2 }}>
                        <Typography sx={{ flexGrow: 1 }}>Parámetro · {parameter.text}</Typography>
                        <Button type="button" size="small" variant={form.ruleMarks[parameter.id] === "FOLLOWED" ? "contained" : "outlined"} onClick={() => chooseRule(parameter.id, "FOLLOWED")}>Se cumplió</Button>
                        <Button type="button" size="small" color="warning" variant={form.ruleMarks[parameter.id] === "VIOLATED" ? "contained" : "outlined"} onClick={() => chooseRule(parameter.id, "VIOLATED")}>No se cumplió</Button>
                      </Stack>
                    ))}
                  </Stack>
                ))}
              </Stack>
            ) : (
              <Typography color="text.secondary">Agrega una regla arriba para poder marcarla.</Typography>
            )}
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

      <Card>
        <CardContent>
          <Typography variant="h6" sx={{ mb: 0.6 }}>Resultados por regla</Typography>
          <Typography color="text.secondary" sx={{ mb: 1.2 }}>{results?.note}</Typography>
          <Stack spacing={0.8}>
            {(results?.rules || []).map((rule) => (
              <Typography key={rule.id}>
                {rule.parentId ? "Parámetro" : kindLabel(rule.kind)} · {rule.text}: cumplida {rule.followed.trades} {rule.followed.netUsd != null ? `· neto ${money(rule.followed.netUsd)}` : ""}
                {" · "}violada {rule.violated.trades} {rule.violated.netUsd != null ? `· neto ${money(rule.violated.netUsd)}` : ""}
              </Typography>
            ))}
            {results && results.rules.length === 0 ? <Typography color="text.secondary">Cuando marques una regla en una operación, el neto aparece aquí.</Typography> : null}
          </Stack>
          {report ? (
            <Typography color="text.secondary" sx={{ mt: 1.2 }}>
              Simulación {report.counts.sim} · real {report.counts.live} · replay {report.counts.replay} · sin resultado escrito {report.counts.pnlUnknown}.
            </Typography>
          ) : null}
        </CardContent>
      </Card>

      <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", gap: 1 }}>
        <Typography variant="h6">Historial</Typography>
        <Button variant="contained" onClick={() => setRegisterOpen(true)}>Registrar operación</Button>
      </Stack>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Operación</TableCell>
            <TableCell>Puntos</TableCell>
            <TableCell>Arriesgado</TableCell>
            <TableCell>Ganado o perdido</TableCell>
            <TableCell>Por qué</TableCell>
            <TableCell>Reglas</TableCell>
            <TableCell />
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row) => {
            const draft = drafts[row.id] || blankDraft(row);
            const negative = draft.realizedPnl !== "" && Number(draft.realizedPnl) < 0;
            const reviewed = (row.rules || []).some((rule) => rule.result === "VIOLATED");
            return (
              <TableRow key={row.id}>
                <TableCell>
                  {sideLabel(row.side)} {row.symbol} × {row.quantity} · {venueLabel(row.venue)}
                  {row.orderType ? ` · ${orderTypeLabel(row.orderType)}` : ""}
                  {row.source !== "MANUAL" ? " · NinjaTrader" : ""}
                  <Typography variant="body2" color="text.secondary">
                    Entrada {row.entryPrice}{row.exitPrice ? ` · salida ${row.exitPrice}` : ""}
                    {row.stopPrice ? ` · stop ${row.stopPrice}` : ""}
                    {row.targetPrice ? ` · objetivo ${row.targetPrice}` : ""}
                    {row.limitPrice ? ` · límite ${row.limitPrice}` : ""}
                  </Typography>
                  {row.openedAt || row.closedAt || row.exitOrderType || row.orderName || row.commission ? (
                    <Typography variant="body2" color="text.secondary">
                      {clock(row.openedAt)}{row.closedAt ? ` → ${clock(row.closedAt)}` : ""}
                      {row.exitOrderType ? ` · salió ${orderTypeLabel(row.exitOrderType)}` : ""}
                      {row.orderName ? ` · ${row.orderName}` : ""}
                      {row.commission ? ` · comisión ${money(row.commission)}` : ""}
                    </Typography>
                  ) : null}
                </TableCell>
                <TableCell sx={{ minWidth: 150 }}>
                  <Typography>{pointLabel(row.points ? { points: row.points, result: row.pointResult } : null) || "Sin salida"}</Typography>
                  <TextField size="small" label="A favor" value={draft.favorablePoints} onChange={(event) => changeRow(row, "favorablePoints", event.target.value)} sx={{ mt: 0.6 }} />
                  <TextField size="small" label="En contra" value={draft.adversePoints} onChange={(event) => changeRow(row, "adversePoints", event.target.value)} sx={{ mt: 0.6 }} />
                </TableCell>
                <TableCell sx={{ minWidth: 120 }}>
                  <TextField size="small" label="USD" value={draft.riskAmount} onChange={(event) => changeRow(row, "riskAmount", event.target.value)} />
                </TableCell>
                <TableCell sx={{ minWidth: 120 }}>
                  <TextField size="small" label="USD" value={draft.realizedPnl} onChange={(event) => changeRow(row, "realizedPnl", event.target.value)} />
                </TableCell>
                <TableCell sx={{ minWidth: 220 }}>
                  <TextField size="small" fullWidth placeholder="Por qué salió así" value={draft.note} onChange={(event) => changeRow(row, "note", event.target.value)} />
                  {negative && !reviewed ? <Typography color="warning.main" variant="body2">Marca la regla que no se cumplió.</Typography> : null}
                  {(row.limitNotes || []).map((note) => <Typography key={note} color="warning.main" variant="body2">{note}</Typography>)}
                </TableCell>
                <TableCell>
                  <Stack spacing={0.4}>
                    {topRules(rules).map((rule) => {
                      const markState = (row.rules || []).find((item) => item.id === rule.id);
                      return (
                        <Stack key={rule.id} spacing={0.3}>
                          <Stack direction="row" spacing={0.6} sx={{ alignItems: "center" }}>
                            <Typography variant="body2" sx={{ flexGrow: 1 }}>{kindLabel(rule.kind)} · {rule.text}</Typography>
                            <Button size="small" variant={markState?.result === "FOLLOWED" ? "contained" : "text"} onClick={() => mark(row, rule.id, "FOLLOWED")}>Se cumplió</Button>
                            <Button size="small" color="warning" variant={markState?.result === "VIOLATED" ? "contained" : "text"} onClick={() => mark(row, rule.id, "VIOLATED")}>No se cumplió</Button>
                          </Stack>
                          {childRules(rules, rule.id).filter((parameter) => parameter.active).map((parameter) => {
                            const parameterMark = (row.rules || []).find((item) => item.id === parameter.id);
                            return (
                              <Stack key={parameter.id} direction="row" spacing={0.6} sx={{ alignItems: "center", pl: 1.5 }}>
                                <Typography variant="body2" sx={{ flexGrow: 1 }}>Parámetro · {parameter.text}</Typography>
                                <Button size="small" variant={parameterMark?.result === "FOLLOWED" ? "contained" : "text"} onClick={() => mark(row, parameter.id, "FOLLOWED")}>Se cumplió</Button>
                                <Button size="small" color="warning" variant={parameterMark?.result === "VIOLATED" ? "contained" : "text"} onClick={() => mark(row, parameter.id, "VIOLATED")}>No se cumplió</Button>
                              </Stack>
                            );
                          })}
                        </Stack>
                      );
                    })}
                  </Stack>
                </TableCell>
                <TableCell>
                  <Stack spacing={0.6}>
                    <Button size="small" variant="contained" onClick={() => saveRow(row)}>Guardar</Button>
                    <Button size="small" onClick={() => remove(row.id)}>Borrar</Button>
                  </Stack>
                </TableCell>
              </TableRow>
            );
          })}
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

const RULE_KINDS = [
  { id: "ROUTINE", label: "Rutina" },
  { id: "ANALYSIS", label: "Análisis" },
  { id: "ENTRY", label: "Entrada" },
  { id: "EXIT", label: "Salida" },
  { id: "RISK", label: "Riesgo" },
];

function rulesByKind(rules) {
  return RULE_KINDS.map((kind) => ({
    ...kind,
    rules: (rules || []).filter((rule) => !rule.parentId && (rule.kind || "ANALYSIS") === kind.id),
  })).filter((group) => group.rules.length);
}

function topRules(rules) {
  return (rules || []).filter((rule) => rule.active && !rule.parentId);
}

function childRules(rules, parentId) {
  return (rules || []).filter((rule) => rule.parentId === parentId);
}

function kindLabel(kind) {
  return RULE_KINDS.find((item) => item.id === kind)?.label || "Análisis";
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
  if (value.result === "GAIN") return `+${value.points} puntos · ganancia`;
  if (value.result === "LOSS") return `${value.points} puntos · pérdida`;
  return `${value.points} puntos`;
}

function clock(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("es", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}

function markedIds(marks, result) {
  return Object.entries(marks || {}).filter(([, value]) => value === result).map(([id]) => Number(id));
}

function venueLabel(venue) {
  if (venue === "LIVE") return "real";
  if (venue === "REPLAY") return "replay";
  return "simulación";
}
