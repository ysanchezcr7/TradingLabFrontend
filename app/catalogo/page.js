"use client";

import Alert from "@mui/material/Alert";
import Checkbox from "@mui/material/Checkbox";
import Chip from "@mui/material/Chip";
import Tooltip from "@mui/material/Tooltip";
import FormControlLabel from "@mui/material/FormControlLabel";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { Info, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import IconTip, { Tip } from "../../components/IconTip";
import { api } from "../../lib/api";

export default function CatalogPage() {
  const [catalog, setCatalog] = useState(null);
  const [name, setName] = useState("");
  const [error, setError] = useState("");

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

  return (
    <Stack spacing={2}>
      <BoxHeading />
      {error ? <Alert severity="error">{error}</Alert> : null}
      {catalog ? <Alert severity="info">{catalog.message}</Alert> : null}
      <Paper sx={{ p: 2 }}>
        <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", mb: 1 }}>
          <Typography variant="h6">Temporalidades</Typography>
          <Tip title="Son las mismas en mercado, agenda y estadísticas. Apagar una no borra las velas ya guardadas."><Info size={16} /></Tip>
        </Stack>
        <Stack>
          {(catalog?.timeframes || []).map((item) => (
            <FormControlLabel
              key={item.code}
              control={<Checkbox checked={item.active} onChange={(event) => run(() => api(`/catalog/timeframes/${item.code}`, { method: "PATCH", body: JSON.stringify({ active: event.target.checked }) }))} />}
              label={`${item.label} · ${item.code}`}
            />
          ))}
        </Stack>
      </Paper>
      <Paper sx={{ p: 2 }}>
        <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", mb: 1 }}>
          <Typography variant="h6">Indicadores</Typography>
          <Tip title="El nombre se repite en el análisis y en las estadísticas. No guarda un valor ni confirma una entrada."><Info size={16} /></Tip>
        </Stack>
        <Stack spacing={0.4} sx={{ mb: 1.5 }}>
          {(catalog?.indicators || []).map((item) => (
            <Stack key={item.id} direction="row" spacing={1} sx={{ alignItems: "center" }}>
              <FormControlLabel
                sx={{ flexGrow: 1, mr: 0 }}
                control={<Checkbox checked={item.active} onChange={(event) => run(() => api(`/catalog/indicators/${item.id}`, { method: "PATCH", body: JSON.stringify({ active: event.target.checked }) }))} />}
                label={item.name}
              />
              <IconTip title="Quitar" onClick={() => run(() => api(`/catalog/indicators/${item.id}`, { method: "DELETE" }))}><Trash2 size={18} /></IconTip>
            </Stack>
          ))}
        </Stack>
        <Stack component="form" direction={{ xs: "column", sm: "row" }} spacing={1} onSubmit={(event) => {
          event.preventDefault();
          run(async () => {
            const next = await api("/catalog/indicators", { method: "POST", body: JSON.stringify({ name }) });
            setName("");
            return next;
          });
        }}>
          <TextField label="Otro indicador" value={name} onChange={(event) => setName(event.target.value)} fullWidth />
          <IconTip title="Agregar indicador" type="submit" color="primary"><Plus size={18} /></IconTip>
        </Stack>
        {(catalog?.suggestions || []).length ? (
          <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap", mt: 1.5 }}>
            {catalog.suggestions.map((item) => (
              <Tooltip key={item.code} title="Agregar">
                <Chip label={item.name} size="small" variant="outlined" onClick={() => run(() => api("/catalog/indicators", { method: "POST", body: JSON.stringify({ name: item.name }) }))} />
              </Tooltip>
            ))}
          </Stack>
        ) : null}
      </Paper>
    </Stack>
  );
}

function BoxHeading() {
  return (
    <Stack>
      <Typography variant="h4">Catálogo</Typography>
      <Typography color="text.secondary">
        Registra aquí las temporalidades y los indicadores. El resto del sitio usa esta lista.
      </Typography>
    </Stack>
  );
}
