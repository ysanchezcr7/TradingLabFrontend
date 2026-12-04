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
import Typography from "@mui/material/Typography";
import { useEffect, useState } from "react";
import { api, apiBlob, apiForm } from "../../lib/api";

const KIND_ORDER = ["ROUTINE", "ANALYSIS", "ENTRY", "EXIT", "RISK"];
const KIND_LABEL = {
  ROUTINE: "Rutina",
  ANALYSIS: "Análisis",
  ENTRY: "Entrada",
  EXIT: "Salida",
  RISK: "Riesgo",
};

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
  const [error, setError] = useState("");
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);

  async function load(date) {
    const data = await api(date ? `/plan/agenda?date=${date}` : "/plan/agenda");
    setAgenda(data);
    setNote(data.note || "");
    setChecked(data.rules.filter((rule) => rule.fulfilled).map((rule) => rule.id));
    return data;
  }

  useEffect(() => {
    let active = true;
    api("/plan/agenda")
      .then((data) => {
        if (!active) return;
        setAgenda(data);
        setNote(data.note || "");
        setChecked(data.rules.filter((rule) => rule.fulfilled).map((rule) => rule.id));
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

  async function save() {
    setBusy(true);
    setError("");
    setReply("");
    try {
      const data = await api("/plan/agenda", {
        method: "PUT",
        body: JSON.stringify({ sessionDate: agenda.sessionDate, note, fulfilledRuleIds: checked }),
      });
      setAgenda(data);
      setNote(data.note || "");
      setChecked(data.rules.filter((rule) => rule.fulfilled).map((rule) => rule.id));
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
        rules: current.rules.map((item) => (item.id === rule.id ? { ...item, ...updated, fulfilled: item.fulfilled } : item)),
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
        rules: current.rules.map((item) => (item.id === rule.id ? { ...item, ...updated, fulfilled: item.fulfilled } : item)),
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
              {!agenda.rules.length ? (
                <Typography color="text.secondary">Todavía no hay reglas activas. Escríbelas en la bitácora y vuelve a esta agenda.</Typography>
              ) : null}
              {groups.map((group) => (
                <Stack key={group.kind} spacing={1}>
                  <Typography variant="subtitle2">{group.label}</Typography>
                  {group.rules.map((rule) => (
                    <Paper key={rule.id} variant="outlined" sx={{ p: 1.5 }}>
                      <FormControlLabel
                        control={<Checkbox checked={checked.includes(rule.id)} onChange={() => toggle(rule.id)} />}
                        label="Se cumplió"
                      />
                      <Typography>{rule.text}</Typography>
                      <Stack spacing={1} sx={{ mt: 1 }}>
                        {rule.hasImage ? <RulePicture ruleId={rule.id} imageVersion={rule.imageVersion} /> : (
                          <Typography variant="body2" color="text.secondary">Sin imagen de referencia.</Typography>
                        )}
                        <Stack direction="row" spacing={1}>
                          <Button component="label" size="small" variant="outlined">
                            Subir imagen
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
                          </Button>
                          {rule.hasImage ? (
                            <Button size="small" color="inherit" onClick={() => clearImage(rule)}>Quitar imagen</Button>
                          ) : null}
                        </Stack>
                      </Stack>
                    </Paper>
                  ))}
                </Stack>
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
              <Button variant="contained" onClick={save} disabled={busy}>Guardar análisis</Button>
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
