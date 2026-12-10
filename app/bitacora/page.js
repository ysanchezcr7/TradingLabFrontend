"use client";

import Alert from "@mui/material/Alert";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { Check, Info, Pencil, Plus, Trash2, X } from "lucide-react";
import { useEffect, useState } from "react";
import AgendaPanel from "../../components/AgendaPanel";
import IconTip from "../../components/IconTip";
import PlanGroup from "../../components/PlanGroup";
import { api } from "../../lib/api";

export default function JournalPage() {
  const [rules, setRules] = useState([]);
  const [ruleText, setRuleText] = useState("");
  const [ruleKind, setRuleKind] = useState("ANALYSIS");
  const [parameterText, setParameterText] = useState("");
  const [parameterParent, setParameterParent] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editingText, setEditingText] = useState("");
  const [editingKind, setEditingKind] = useState("ANALYSIS");
  const [openKinds, setOpenKinds] = useState([]);
  const [error, setError] = useState("");

  async function load() {
    setRules(await api("/plan/rules"));
  }

  useEffect(() => {
    load().catch((err) => setError(err.message));
  }, []);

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
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <Stack spacing={2}>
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

      <AgendaPanel />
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

function childRules(rules, parentId) {
  return (rules || []).filter((rule) => rule.parentId === parentId);
}

