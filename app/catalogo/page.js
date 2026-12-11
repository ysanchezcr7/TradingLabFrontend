"use client";

import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { Info, Plus, Trash2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { ChoiceGrid, ChoiceTile } from "../../components/ChoiceTiles";
import IconTip from "../../components/IconTip";
import { api } from "../../lib/api";

export default function CatalogPage() {
  const [catalog, setCatalog] = useState(null);
  const [name, setName] = useState("");
  const [timeCode, setTimeCode] = useState("");
  const [timeLabel, setTimeLabel] = useState("");
  const [error, setError] = useState("");
  const [panel, setPanel] = useState("");

  useEffect(() => {
    api("/catalog").then(setCatalog).catch((err) => setError(err.message));
  }, []);

  async function run(action) {
    setError("");
    try {
      setCatalog(await action());
    } catch (err) {
      setError(err.message);
    }
  }

  function openPanel(next) {
    setError("");
    setPanel(next);
  }

  function closePanel() {
    setError("");
    setPanel("");
  }

  async function addIndicator(event, value) {
    event?.preventDefault();
    const nextName = (value ?? name).trim();
    if (!nextName) return;
    await run(async () => {
      const next = await api("/catalog/indicators", { method: "POST", body: JSON.stringify({ name: nextName }) });
      setName("");
      setPanel("");
      return next;
    });
  }

  async function addTimeframe(event, code, label) {
    event?.preventDefault();
    const nextCode = (code ?? timeCode).trim();
    if (!nextCode) return;
    await run(async () => {
      const next = await api("/catalog/timeframes", {
        method: "POST",
        body: JSON.stringify({ code: nextCode, label: label ?? timeLabel }),
      });
      setTimeCode("");
      setTimeLabel("");
      setPanel("");
      return next;
    });
  }

  const timeframes = catalog?.timeframes || [];
  const indicators = catalog?.indicators || [];
  const activeTimes = timeframes.filter((item) => item.active).length;
  const activeIndicators = indicators.filter((item) => item.active).length;

  return (
    <Stack spacing={2}>
      {error && !panel ? <Alert severity="error">{error}</Alert> : null}
      <Card>
        <CardContent>
          <Stack direction="row" spacing={0.4} sx={{ alignItems: "center" }}>
            <Typography variant="h4" component="h1">Herramientas</Typography>
            <IconTip title="Aquí quedan las temporalidades y los indicadores del plan. Puedes agregar otra o quitar una. Quitar no borra las velas ya guardadas. Un nombre no es una lectura ni una señal.">
              <Info size={16} />
            </IconTip>
          </Stack>
          <Typography color="text.secondary">
            {catalog
              ? `${activeTimes} ${activeTimes === 1 ? "temporalidad activa" : "temporalidades activas"} · ${activeIndicators} ${activeIndicators === 1 ? "indicador activo" : "indicadores activos"}`
              : "Leyendo las herramientas."}
          </Typography>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <Stack direction="row" spacing={0.4} sx={{ alignItems: "center", justifyContent: "space-between", mb: 1.2 }}>
            <Typography variant="h6">Temporalidades</Typography>
            <IconTip title="Agregar temporalidad" color="primary" onClick={() => openPanel("temporalidad")}>
              <Plus size={18} />
            </IconTip>
          </Stack>
          {catalog ? (
            <ChoiceGrid min={168}>
              {timeframes.map((item) => (
                <ChoiceTile
                  key={item.code}
                  title={item.code}
                  detail={item.active ? item.label : `${item.label} · apagada`}
                  selected={item.active}
                  onClick={() => run(() => api(`/catalog/timeframes/${encodeURIComponent(item.code)}`, { method: "PATCH", body: JSON.stringify({ active: !item.active }) }))}
                  trailing={(
                    <IconTip title="Quitar" onClick={() => run(() => api(`/catalog/timeframes/${encodeURIComponent(item.code)}`, { method: "DELETE" }))}>
                      <Trash2 size={16} />
                    </IconTip>
                  )}
                />
              ))}
            </ChoiceGrid>
          ) : (
            <Typography color="text.secondary">Leyendo las temporalidades.</Typography>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <Stack direction="row" spacing={0.4} sx={{ alignItems: "center", justifyContent: "space-between", mb: 1.2 }}>
            <Typography variant="h6">Indicadores</Typography>
            <IconTip title="Agregar indicador" color="primary" onClick={() => openPanel("indicador")}>
              <Plus size={18} />
            </IconTip>
          </Stack>
          {catalog && indicators.length ? (
            <ChoiceGrid min={220}>
              {indicators.map((item) => (
                <ChoiceTile
                  key={item.id}
                  title={item.name}
                  detail={item.active ? "Activo" : "Apagado"}
                  selected={item.active}
                  onClick={() => run(() => api(`/catalog/indicators/${item.id}`, { method: "PATCH", body: JSON.stringify({ active: !item.active }) }))}
                  trailing={(
                    <IconTip title="Quitar" onClick={() => run(() => api(`/catalog/indicators/${item.id}`, { method: "DELETE" }))}>
                      <Trash2 size={16} />
                    </IconTip>
                  )}
                />
              ))}
            </ChoiceGrid>
          ) : (
            <Typography color="text.secondary">{catalog ? "Todavía no hay indicadores." : "Leyendo los indicadores."}</Typography>
          )}
        </CardContent>
      </Card>

      <Dialog open={panel === "temporalidad"} onClose={closePanel} fullWidth maxWidth="xs">
        <DialogTitle>Nueva temporalidad</DialogTitle>
        <DialogContent sx={{ display: "grid", gap: 1.4, pt: 1 }}>
          {error ? <Alert severity="error">{error}</Alert> : null}
          <Stack component="form" id="nueva-temporalidad" spacing={1.4} onSubmit={(event) => addTimeframe(event)}>
            <TextField label="Código" value={timeCode} onChange={(event) => setTimeCode(event.target.value)} placeholder="3M" required fullWidth autoFocus />
            <TextField label="Nombre" value={timeLabel} onChange={(event) => setTimeLabel(event.target.value)} placeholder="3 minutos" fullWidth />
          </Stack>
          {(catalog?.timeframeSuggestions || []).length ? (
            <Box>
              <Typography variant="caption" color="text.secondary">Del plan</Typography>
              <Stack direction="row" spacing={0.6} useFlexGap sx={{ flexWrap: "wrap", mt: 0.6 }}>
                {catalog.timeframeSuggestions.map((item) => (
                  <Chip key={item.code} label={`${item.code} · ${item.label}`} size="small" variant="outlined" onClick={() => addTimeframe(null, item.code, item.label)} />
                ))}
              </Stack>
            </Box>
          ) : null}
        </DialogContent>
        <DialogActions>
          <IconTip title="Cerrar" type="button" onClick={closePanel}><X size={18} /></IconTip>
          <IconTip title="Agregar temporalidad" type="submit" form="nueva-temporalidad" color="primary"><Plus size={18} /></IconTip>
        </DialogActions>
      </Dialog>

      <Dialog open={panel === "indicador"} onClose={closePanel} fullWidth maxWidth="xs">
        <DialogTitle>Nuevo indicador</DialogTitle>
        <DialogContent sx={{ display: "grid", gap: 1.4, pt: 1 }}>
          {error ? <Alert severity="error">{error}</Alert> : null}
          <Stack component="form" id="nuevo-indicador" onSubmit={(event) => addIndicator(event)}>
            <TextField label="Nombre" value={name} onChange={(event) => setName(event.target.value)} required fullWidth autoFocus />
          </Stack>
          {(catalog?.suggestions || []).length ? (
            <Box>
              <Typography variant="caption" color="text.secondary">Del plan</Typography>
              <Stack direction="row" spacing={0.6} useFlexGap sx={{ flexWrap: "wrap", mt: 0.6 }}>
                {catalog.suggestions.map((item) => (
                  <Chip key={item.code} label={item.name} size="small" variant="outlined" onClick={() => addIndicator(null, item.name)} />
                ))}
              </Stack>
            </Box>
          ) : null}
        </DialogContent>
        <DialogActions>
          <IconTip title="Cerrar" type="button" onClick={closePanel}><X size={18} /></IconTip>
          <IconTip title="Agregar indicador" type="submit" form="nuevo-indicador" color="primary"><Plus size={18} /></IconTip>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
