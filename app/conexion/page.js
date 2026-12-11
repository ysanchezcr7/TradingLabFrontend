"use client";

import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { Copy, Download, FileText } from "lucide-react";
import { useEffect, useState } from "react";
import { API_URL, api } from "../../lib/api";

const URL_KEY = "trading-lab-nt-url";

const STEPS = [
  "Descarga LabExport.cs con el botón de esta página.",
  "En NinjaTrader 8 abre New, luego NinjaScript Editor. En Indicators crea un indicador nuevo con el nombre LabExport.",
  "Borra el contenido generado y pega el archivo descargado. Compila con F5. El indicador queda en la lista cuando la compilación termina sin errores.",
  "Abre un gráfico de MNQ por cada temporalidad activa en Herramientas. Los códigos son los del plan: 2M, 5M, 15M, 30M, 1H, 2H, 4H, diario y semanal. LabExport solo ve el gráfico en el que está montado.",
  "En cada gráfico: clic derecho, Indicators, LabExport. Rellena los campos de abajo y pulsa OK.",
  "Deja el gráfico abierto con la cuenta ya conectada. Cada vela cerrada entra en tu cuenta. Cuando una orden de MNQ o NQ se ejecuta, también entra en la bitácora. LabExport no manda órdenes: las sigues ejecutando tú en NinjaTrader.",
];

export default function ConnectionPage() {
  const [session, setSession] = useState(null);
  const [context, setContext] = useState(null);
  const [apiUrl, setApiUrl] = useState(API_URL);
  const [copied, setCopied] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const saved = localStorage.getItem(URL_KEY);
    if (saved) setApiUrl(saved);
    api("/auth/me").then(setSession).catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    let active = true;
    function load() {
      api("/market/context")
        .then((value) => {
          if (active) setContext(value);
        })
        .catch((err) => {
          if (active) setError(err.message);
        });
    }
    load();
    const timer = setInterval(load, 15000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  function rememberUrl(value) {
    setApiUrl(value);
    localStorage.setItem(URL_KEY, value);
  }

  async function copy(value, key) {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const area = document.createElement("textarea");
      area.value = value;
      document.body.appendChild(area);
      area.select();
      const copiedValue = document.execCommand("copy");
      area.remove();
      if (!copiedValue) {
        setError("Selecciona el valor y cópialo a mano.");
        return;
      }
    }
    setCopied(key);
    setError("");
  }

  const sameMachine = /localhost|127\.0\.0\.1/.test(apiUrl);

  return (
    <Stack spacing={2}>
      {error ? <Alert severity="error">{error}</Alert> : null}
      <Alert severity={context?.connection === "CONNECTED" ? "success" : "warning"}>
        Tu NinjaTrader: {labelConnection(context?.connection)}. {context?.note}
        {context?.lastBatch ? ` Último lote ${formatTime(context.lastBatch.receivedAt)}, origen ${context.lastBatch.origin}.` : ""}
      </Alert>
      <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
        <Chip label={`${context?.counts?.bars ?? 0} velas tuyas`} />
        <Chip label={`${context?.counts?.observedIndicators ?? 0} indicadores observados`} />
      </Stack>

      <Card>
        <CardContent>
          <Typography variant="h4" component="h1" sx={{ mb: 1 }}>Datos de tu conexión</Typography>
          <Typography color="text.secondary" sx={{ mb: 2 }}>
            El sitio se abre en Vercel. En LabExport se pega la dirección HTTPS de ngrok y tu token. Las velas y las órdenes ya ejecutadas quedan en tu cuenta.
          </Typography>
          <Stack spacing={1.4}>
            <TextField
              label="URL del laboratorio"
              value={apiUrl}
              onChange={(event) => rememberUrl(event.target.value)}
              helperText={sameMachine
                ? "Esta dirección local sirve en la computadora donde corre la API. Los clientes pegan la dirección HTTPS de ngrok."
                : "Esta dirección de ngrok es la que NinjaTrader usa para enviar tus velas. La de Vercel abre las páginas."}
              fullWidth
            />
            <Button variant="outlined" startIcon={<Copy size={16} />} onClick={() => copy(apiUrl, "url")} sx={{ alignSelf: "flex-start" }}>
              {copied === "url" ? "URL copiada" : "Copiar URL"}
            </Button>
            <TextField label="Token" value={session?.ingestToken || ""} slotProps={{ input: { readOnly: true } }} fullWidth />
            <Button
              variant="outlined"
              startIcon={<Copy size={16} />}
              disabled={!session?.ingestToken}
              onClick={() => copy(session.ingestToken, "token")}
              sx={{ alignSelf: "flex-start" }}
            >
              {copied === "token" ? "Token copiado" : "Copiar token"}
            </Button>
          </Stack>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", gap: 1, mb: 1.5 }}>
            <Typography variant="h5" component="h2">Instalar LabExport</Typography>
            <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap", justifyContent: "flex-end" }}>
              <Button variant="outlined" startIcon={<FileText size={16} />} href="/Guia_Conexion_NinjaTrader.pdf" target="_blank">
                Ver guía
              </Button>
              <Button variant="contained" startIcon={<Download size={16} />} href="/LabExport.cs" download="LabExport.cs">
                Descargar script
              </Button>
            </Stack>
          </Stack>
          <Stack component="ol" spacing={1} sx={{ m: 0, pl: 2.4 }}>
            {STEPS.map((step) => (
              <Typography key={step} component="li">{step}</Typography>
            ))}
          </Stack>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <Typography variant="h5" component="h2" sx={{ mb: 1.5 }}>Campos del indicador</Typography>
          <Stack spacing={0.8}>
            <Field name="URL del laboratorio" value={apiUrl || "La URL de arriba"} />
            <Field name="Token" value="El token de arriba" />
            <Field name="Velas históricas" value="300" />
            <Field name="Incluir indicadores instalados" value="Activado" />
            <Field name="Periodo EMA rápida" value="9" />
            <Field name="Periodo EMA lenta" value="20" />
            <Field name="Origen" value="AUTO" />
          </Stack>
          <Typography color="text.secondary" sx={{ mt: 1.6 }}>
            AUTO distingue histórico de tiempo real. La conexión se muestra conectada cuando el último lote es en vivo y llegó en los últimos dos minutos. Un envío histórico guarda las velas y deja el estado en desconectada hasta que entre una vela en vivo. Si un indicador no está compilado en NinjaTrader, la vela se envía igual y ese valor queda sin dato.
          </Typography>
        </CardContent>
      </Card>
    </Stack>
  );
}

function Field({ name, value }) {
  return (
    <Typography>
      <strong>{name}:</strong> {value}
    </Typography>
  );
}

function labelConnection(value) {
  if (value === "CONNECTED") return "conectada";
  if (value === "DISCONNECTED") return "desconectada";
  return "sin datos todavía";
}

function formatTime(value) {
  return new Intl.DateTimeFormat("es", { dateStyle: "short", timeStyle: "short" }).format(new Date(value));
}
