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
import { Bot, Info, Save, UserCheck, UserMinus, UserPlus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import IconTip from "../../components/IconTip";
import { api } from "../../lib/api";

const EMPTY = { name: "", email: "", password: "" };

export default function UsersPage() {
  const router = useRouter();
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [created, setCreated] = useState(null);
  const [error, setError] = useState("");
  const [allowed, setAllowed] = useState(false);
  const [panel, setPanel] = useState("");
  const [bot, setBot] = useState({ chatId: "", token: "", tokenHint: "", tokenSet: false });
  const [botReply, setBotReply] = useState("");

  async function load() {
    const me = await api("/auth/me");
    if (me.role !== "ADMIN") {
      setAllowed(false);
      router.replace("/");
      return false;
    }
    const [people, settings] = await Promise.all([api("/users"), api("/market/alerts/settings")]);
    setRows(people);
    setBot({ chatId: settings.chatId || "", token: "", tokenHint: settings.tokenHint || "", tokenSet: Boolean(settings.tokenSet) });
    setAllowed(true);
    return true;
  }

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("panel");
    load()
      .then((ok) => {
        if (ok && (requested === "telegram" || requested === "acceso")) setPanel(requested);
      })
      .catch((err) => setError(err.message));
  }, []);

  function openPanel(next) {
    setError("");
    setPanel(next);
  }

  function closePanel() {
    setError("");
    setPanel("");
    if (window.location.search) router.replace("/usuarios");
  }

  async function create(event) {
    event.preventDefault();
    setError("");
    setCreated(null);
    try {
      const user = await api("/users", { method: "POST", body: JSON.stringify(form) });
      setCreated(user);
      setForm(EMPTY);
      setPanel("");
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function saveBot(event) {
    event.preventDefault();
    setError("");
    setBotReply("");
    try {
      const saved = await api("/market/alerts/settings", {
        method: "PATCH",
        body: JSON.stringify({ chatId: bot.chatId, token: bot.token }),
      });
      setBot({ chatId: saved.chatId || "", token: "", tokenHint: saved.tokenHint || "", tokenSet: Boolean(saved.tokenSet) });
      setBotReply("Bot guardado. El token completo no se vuelve a mostrar.");
      setPanel("");
    } catch (err) {
      setError(err.message);
    }
  }

  async function toggle(user) {
    setError("");
    try {
      await api(`/users/${user.id}/active`, { method: "PATCH", body: JSON.stringify({ active: !user.active }) });
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <Stack spacing={2}>
      {error && !panel ? <Alert severity="error">{error}</Alert> : null}
      {created ? (
        <Alert severity="success">
          {created.name} ya puede entrar. Su token de NinjaTrader es {created.ingestToken}
        </Alert>
      ) : null}
      {botReply ? <Alert severity="success">{botReply}</Alert> : null}
      {allowed ? (
        <>
          <Card>
            <CardContent>
              <Stack direction="row" spacing={1} sx={{ alignItems: "center", justifyContent: "space-between" }}>
                <Box>
                  <Typography variant="h4" component="h1">Administración</Typography>
                  <Typography color="text.secondary">
                    {rows.length === 1 ? "1 acceso" : `${rows.length} accesos`}
                    {bot.tokenSet ? " · Telegram conectado" : " · Telegram sin conectar"}
                  </Typography>
                </Box>
                <Stack direction="row" spacing={0.4}>
                  <IconTip title="Nuevo acceso" color="primary" onClick={() => openPanel("acceso")}>
                    <UserPlus size={18} />
                  </IconTip>
                  <IconTip title="Avisos de Telegram" onClick={() => openPanel("telegram")}>
                    <Bot size={18} />
                  </IconTip>
                </Stack>
              </Stack>
            </CardContent>
          </Card>
          <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
            {rows.map((row) => (
              <Card key={row.id}>
                <CardContent>
                  <Stack direction="row" spacing={1} sx={{ alignItems: "flex-start", justifyContent: "space-between" }}>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography sx={{ fontWeight: 700 }}>{row.name}</Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ wordBreak: "break-all" }}>{row.email}</Typography>
                    </Box>
                    {row.role === "ADMIN" ? null : (
                      <IconTip title={row.active ? "Desactivar" : "Activar"} onClick={() => toggle(row)}>
                        {row.active ? <UserMinus size={16} /> : <UserCheck size={16} />}
                      </IconTip>
                    )}
                  </Stack>
                  <Stack direction="row" spacing={0.6} sx={{ mt: 1.2, mb: 1.2 }}>
                    <Chip size="small" label={row.role === "ADMIN" ? "Administrador" : "Cliente"} />
                    <Chip size="small" color={row.active ? "success" : "default"} label={row.active ? "Activo" : "Desactivado"} />
                  </Stack>
                  <Typography variant="caption" color="text.secondary">Token de NinjaTrader</Typography>
                  <Typography sx={{ fontFamily: "monospace", fontSize: "0.75rem", wordBreak: "break-all" }}>{row.ingestToken}</Typography>
                </CardContent>
              </Card>
            ))}
          </Box>
        </>
      ) : null}

      <Dialog open={panel === "acceso"} onClose={closePanel} fullWidth maxWidth="xs">
        <Stack component="form" onSubmit={create}>
          <DialogTitle>
            <Stack direction="row" spacing={0.3} sx={{ alignItems: "center" }}>
              Nuevo acceso
              <IconTip title="Cada persona entra con su correo y ve solo su cuenta, su bitácora y sus velas. El token de NinjaTrader también es individual.">
                <Info size={16} />
              </IconTip>
            </Stack>
          </DialogTitle>
          <DialogContent sx={{ display: "grid", gap: 1.6, pt: 1 }}>
            {error ? <Alert severity="error">{error}</Alert> : null}
            <TextField label="Nombre" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required fullWidth />
            <TextField label="Correo" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required fullWidth />
            <TextField label="Contraseña" type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required fullWidth />
          </DialogContent>
          <DialogActions>
            <IconTip title="Cerrar" type="button" onClick={closePanel}><X size={18} /></IconTip>
            <IconTip title="Crear cliente" type="submit" color="primary"><UserPlus size={18} /></IconTip>
          </DialogActions>
        </Stack>
      </Dialog>

      <Dialog open={panel === "telegram"} onClose={closePanel} fullWidth maxWidth="xs">
        <Stack component="form" onSubmit={saveBot}>
          <DialogTitle>
            <Stack direction="row" spacing={0.3} sx={{ alignItems: "center" }}>
              Avisos de Telegram
              <IconTip title={`El token y el grupo solo los escribe el administrador. El aviso de la noticia por salir sale a ese grupo.${bot.tokenSet ? ` Token guardado ${bot.tokenHint}.` : ""}`}>
                <Info size={16} />
              </IconTip>
            </Stack>
          </DialogTitle>
          <DialogContent sx={{ display: "grid", gap: 1.6, pt: 1 }}>
            {error ? <Alert severity="error">{error}</Alert> : null}
            <TextField
              label="Token del bot"
              type="password"
              value={bot.token}
              onChange={(event) => setBot({ ...bot, token: event.target.value })}
              placeholder={bot.tokenSet ? "Vacío conserva el token guardado" : ""}
              required={!bot.tokenSet}
              fullWidth
              autoComplete="off"
            />
            <TextField
              label="Id del grupo"
              value={bot.chatId}
              onChange={(event) => setBot({ ...bot, chatId: event.target.value })}
              required
              fullWidth
              autoComplete="off"
            />
          </DialogContent>
          <DialogActions>
            <IconTip title="Cerrar" type="button" onClick={closePanel}><X size={18} /></IconTip>
            <IconTip title="Guardar bot" type="submit" color="primary"><Save size={18} /></IconTip>
          </DialogActions>
        </Stack>
      </Dialog>
    </Stack>
  );
}
