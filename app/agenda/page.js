"use client";

import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import Chip from "@mui/material/Chip";
import FormControlLabel from "@mui/material/FormControlLabel";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { ImageOff, ImagePlus, Info, Save, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import IconTip, { Tip } from "../../components/IconTip";
import PlanGroup from "../../components/PlanGroup";
import { api, apiBlob, apiForm } from "../../lib/api";

const KIND_ORDER = ["ROUTINE", "ANALYSIS", "ENTRY", "EXIT", "RISK"];
const KIND_LABEL = {
  ROUTINE: "Rutina",
  ANALYSIS: "Análisis",
  ENTRY: "Entrada",
  EXIT: "Salida",
  RISK: "Riesgo",
};

function groupDetail(rules, checked) {
  const ids = rules.flatMap((rule) => [rule.id, ...(rule.parameters || []).map((item) => item.id)]);
  const done = ids.filter((id) => checked.includes(id)).length;
  return `${done}/${ids.length}`;
}

function fulfilledIds(rules) {
  return (rules || []).flatMap((rule) => [
    ...(rule.fulfilled ? [rule.id] : []),
    ...(rule.parameters || []).filter((item) => item.fulfilled).map((item) => item.id),
  ]);
}

function paintRule(rules, updated) {
  return (rules || []).map((item) => (
    item.id === updated.id
      ? { ...item, hasImage: updated.hasImage, imageVersion: updated.imageVersion }
      : { ...item, parameters: paintRule(item.parameters, updated) }
  ));
}

function dayTitle(iso) {
  const [year, month, day] = iso.split("-").map(Number);
  const label = new Intl.DateTimeFormat("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day)));
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function RulePicture({ ruleId, imageVersion }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    let active = true;
    let url = "";
    apiBlob(`/plan/rules/${ruleId}/image?v=${imageVersion}`)
      .then((blob) => {
        url = URL.createObjectURL(blob);
        if (active) setSrc(url);
      })
      .catch(() => {
        if (active) setSrc("");
      });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [ruleId, imageVersion]);
  if (!src) return null;
  return (
    <Box
      component="img"
      src={src}
      alt="Imagen de referencia de la regla"
      sx={{ width: "100%", maxWidth: 280, maxHeight: 160, objectFit: "contain", borderRadius: 1, bgcolor: "action.hover" }}
    />
  );
}

export default function AgendaPage() {
  const [agenda, setAgenda] = useState(null);
  const [note, setNote] = useState("");
  const [checked, setChecked] = useState([]);
  const [times, setTimes] = useState([]);
  const [indicators, setIndicators] = useState([]);
  const [error, setError] = useState("");
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);

  async function load(date) {
    const data = await api(date ? `/plan/agenda?date=${date}` : "/plan/agenda");
    setAgenda(data);
    setNote(data.note || "");
    setChecked(fulfilledIds(data.rules));
    setTimes((data.catalog?.timeframes || []).filter((item) => item.used).map((item) => item.code));
    setIndicators((data.catalog?.indicators || []).filter((item) => item.used).map((item) => item.id));
    return data;
  }

  useEffect(() => {
    let active = true;
    api("/plan/agenda")
      .then((data) => {
        if (!active) return;
        setAgenda(data);
        setNote(data.note || "");
        setChecked(fulfilledIds(data.rules));
        setTimes((data.catalog?.timeframes || []).filter((item) => item.used).map((item) => item.code));
        setIndicators((data.catalog?.indicators || []).filter((item) => item.used).map((item) => item.id));
      })
      .catch((err) => {
        if (active) setError(err.message);
      });
    return () => {
      active = false;
    };
  }, []);

  function toggle(id) {
    setChecked((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  function toggleList(setter, id) {
    setter((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  async function save() {
    setBusy(true);
    setError("");
    setReply("");
    try {
      const data = await api("/plan/agenda", {
        method: "PUT",
        body: JSON.stringify({ sessionDate: agenda.sessionDate, note, fulfilledRuleIds: checked, timeframeCodes: times, indicatorIds: indicators }),
      });
      setAgenda(data);
      setNote(data.note || "");
      setChecked(fulfilledIds(data.rules));
      setTimes((data.catalog?.timeframes || []).filter((item) => item.used).map((item) => item.code));
      setIndicators((data.catalog?.indicators || []).filter((item) => item.used).map((item) => item.id));
      setReply("Análisis guardado.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function openDay(date) {
    setError("");
    setReply("");
    try {
      await load(date);
    } catch (err) {
      setError(err.message);
    }
  }

  async function upload(rule, file) {
    if (!file) return;
    if (file.size > 2_000_000) {
      setError("La imagen admite hasta 2 MB.");
      return;
    }
    setError("");
    setReply("");
    const form = new FormData();
    form.append("image", file);
    try {
      const updated = await apiForm(`/plan/rules/${rule.id}/image`, form);
      setAgenda((current) => ({
        ...current,
        rules: paintRule(current.rules, updated),
      }));
      setReply("Imagen de referencia guardada.");
    } catch (err) {
      setError(err.message);
    }
  }

  async function clearImage(rule) {
    setError("");
    setReply("");
    try {
      const updated = await api(`/plan/rules/${rule.id}/image`, { method: "DELETE" });
      setAgenda((current) => ({
        ...current,
        rules: paintRule(current.rules, updated),
      }));
    } catch (err) {
      setError(err.message);
    }
  }

  const groups = KIND_ORDER.map((kind) => ({
    kind,
    label: KIND_LABEL[kind],
    rules: (agenda?.rules || []).filter((rule) => rule.kind === kind),
  })).filter((group) => group.rules.length);

  return (
    <Stack spacing={2}>
      <Box>
        <Typography variant="h4">Agenda</Typography>
        <Typography color="text.secondary">
          Arma el análisis del día con las reglas de tu Trading Plan. La imagen es la referencia que subes para reconocer cada regla.
        </Typography>
      </Box>
      {error ? <Alert severity="error">{error}</Alert> : null}
      {reply ? <Alert severity="success">{reply}</Alert> : null}
      {agenda ? <Alert severity="info">{agenda.message}</Alert> : null}

      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", lg: "1.6fr 0.8fr" } }}>
        <Paper sx={{ p: 2 }}>
          {!agenda ? (
            <Typography color="text.secondary">Leyendo la agenda…</Typography>
          ) : (
            <Stack spacing={2}>
              <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap" }}>
                <Typography variant="h6">{dayTitle(agenda.sessionDate)}</Typography>
                {agenda.sessionDate === agenda.today ? <Chip size="small" label="Hoy" color="primary" /> : null}
                <Chip size="small" label={`${checked.length} cumplidas`} variant="outlined" />
              </Stack>
              <TextField
                label="Análisis del día"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                multiline
                minRows={4}
                fullWidth
                helperText="Escribe lo que viste hoy. Guardar no elige una operación."
              />
              <Typography variant="subtitle2">Temporalidades del catálogo</Typography>
              <Stack>
                {(agenda.catalog?.timeframes || []).map((item) => (
                  <FormControlLabel
                    key={item.code}
                    control={<Checkbox checked={times.includes(item.code)} onChange={() => toggleList(setTimes, item.code)} />}
                    label={`${item.label} · ${item.code}`}
                  />
                ))}
              </Stack>
              <Typography variant="subtitle2">Indicadores del catálogo</Typography>
              <Stack>
                {(agenda.catalog?.indicators || []).map((item) => (
                  <FormControlLabel
                    key={item.id}
                    control={<Checkbox checked={indicators.includes(item.id)} onChange={() => toggleList(setIndicators, item.id)} />}
                    label={item.name}
                  />
                ))}
              </Stack>
              {!agenda.rules.length ? (
                <Typography color="text.secondary">Todavía no hay reglas activas. Escríbelas en la bitácora y vuelve a esta agenda.</Typography>
              ) : null}
              {groups.map((group) => (
                <PlanGroup key={group.kind} title={group.label} detail={groupDetail(group.rules, checked)}>
                  <Stack spacing={1}>
                  {group.rules.map((rule) => (
                    <Paper key={rule.id} variant="outlined" sx={{ p: 1.5 }}>
                      <Tooltip title="Se cumplió">
                        <Checkbox checked={checked.includes(rule.id)} onChange={() => toggle(rule.id)} aria-label="Se cumplió" />
                      </Tooltip>
                      <Typography>{rule.text}</Typography>
                      {(rule.parameters || []).length ? (
                        <Stack spacing={1} sx={{ mt: 1, pl: { xs: 0, sm: 2 } }}>
                          <Tip title="Parámetros de esta entrada. Marcar uno dice que se cumplió en el análisis. No autoriza la operación."><Info size={16} /></Tip>
                          {rule.parameters.map((parameter) => (
                            <Paper key={parameter.id} variant="outlined" sx={{ p: 1.2 }}>
                              <Tooltip title="Se cumplió">
                                <Checkbox checked={checked.includes(parameter.id)} onChange={() => toggle(parameter.id)} aria-label="Se cumplió" />
                              </Tooltip>
                              <Typography>{parameter.text}</Typography>
                              <Stack spacing={1} sx={{ mt: 1 }}>
                                {parameter.hasImage ? <RulePicture ruleId={parameter.id} imageVersion={parameter.imageVersion} /> : (
                                  <Tip title="Sin imagen de referencia"><ImageOff size={18} /></Tip>
                                )}
                                <Stack direction="row" spacing={0.5}>
                                  <IconTip title="Subir imagen" component="label" color="primary">
                                    <ImagePlus size={18} />
                                    <input
                                      hidden
                                      type="file"
                                      accept="image/jpeg,image/png,image/webp,image/gif"
                                      onChange={(event) => {
                                        const file = event.target.files?.[0];
                                        event.target.value = "";
                                        upload(parameter, file);
                                      }}
                                    />
                                  </IconTip>
                                  {parameter.hasImage ? (
                                    <IconTip title="Quitar imagen" onClick={() => clearImage(parameter)}><Trash2 size={18} /></IconTip>
                                  ) : null}
                                </Stack>
                              </Stack>
                            </Paper>
                          ))}
                        </Stack>
                      ) : null}
                      <Stack spacing={1} sx={{ mt: 1 }}>
                        {rule.hasImage ? <RulePicture ruleId={rule.id} imageVersion={rule.imageVersion} /> : (
                          <Tip title="Sin imagen de referencia"><ImageOff size={18} /></Tip>
                        )}
                        <Stack direction="row" spacing={0.5}>
                          <IconTip title="Subir imagen" component="label" color="primary">
                            <ImagePlus size={18} />
                            <input
                              hidden
                              type="file"
                              accept="image/jpeg,image/png,image/webp,image/gif"
                              onChange={(event) => {
                                const file = event.target.files?.[0];
                                event.target.value = "";
                                upload(rule, file);
                              }}
                            />
                          </IconTip>
                          {rule.hasImage ? (
                            <IconTip title="Quitar imagen" onClick={() => clearImage(rule)}><Trash2 size={18} /></IconTip>
                          ) : null}
                        </Stack>
                      </Stack>
                    </Paper>
                  ))}
                  </Stack>
                </PlanGroup>
              ))}
              {agenda.archived?.length ? (
                <Stack spacing={1}>
                  <Typography variant="subtitle2">Guardadas y ya no están activas en el plan</Typography>
                  {agenda.archived.map((mark, index) => (
                    <Typography key={`${mark.kind}-${index}`} color="text.secondary">
                      {KIND_LABEL[mark.kind] || "Análisis"} · {mark.ruleText}
                    </Typography>
                  ))}
                </Stack>
              ) : null}
              <IconTip title="Guardar análisis" onClick={save} disabled={busy} color="primary"><Save size={18} /></IconTip>
            </Stack>
          )}
        </Paper>

        <Paper sx={{ p: 2 }}>
          <Typography variant="h6">Historial</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            Cada día que guardas queda aquí.
          </Typography>
          {agenda?.sessionDate !== agenda?.today ? (
            <Button size="small" sx={{ mb: 1 }} onClick={() => openDay(agenda.today)}>Volver a hoy</Button>
          ) : null}
          <Stack spacing={1}>
            {(agenda?.history || []).length ? agenda.history.map((day) => (
              <Button
                key={day.sessionDate}
                variant={day.sessionDate === agenda.sessionDate ? "contained" : "text"}
                onClick={() => openDay(day.sessionDate)}
                sx={{ justifyContent: "flex-start", textAlign: "left" }}
              >
                <Box>
                  <Typography variant="body2">{dayTitle(day.sessionDate)}</Typography>
                  <Typography variant="caption" color="inherit">
                    {day.fulfilledCount} {day.fulfilledCount === 1 ? "regla cumplida" : "reglas cumplidas"}
                    {day.note ? ` · ${day.note.slice(0, 80)}` : ""}
                  </Typography>
                </Box>
              </Button>
            )) : (
              <Typography color="text.secondary">Todavía no hay análisis guardados.</Typography>
            )}
          </Stack>
        </Paper>
      </Box>
    </Stack>
  );
}
