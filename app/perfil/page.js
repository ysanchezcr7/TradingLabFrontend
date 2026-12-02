"use client";

import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useEffect, useState } from "react";
import { api } from "../../lib/api";

const ACCOUNT_TYPES = [
  { id: "SIM", label: "Simulación" },
  { id: "FUNDED", label: "Fondeo" },
  { id: "PERSONAL", label: "Dinero real" },
  { id: "DEMO", label: "Demo" },
];

const ROLES = {
  ADMIN: "Administrador",
  MEMBER: "Usuario",
};

export default function ProfilePage() {
  const [session, setSession] = useState(null);
  const [account, setAccount] = useState(null);
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([api("/auth/me"), api("/accounts/active")])
      .then(([user, activeAccount]) => {
        if (!active) return;
        setSession(user);
        setAccount(activeAccount);
        setForm(activeAccount ? formFromAccount(activeAccount) : null);
      })
      .catch((err) => {
        if (active) setError(err.message || "No se pudo cargar el perfil.");
      });
    return () => {
      active = false;
    };
  }, []);

  function setField(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function saveAccount(event) {
    event.preventDefault();
    if (!account?.id || !form || saving) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const saved = await api(`/accounts/${account.id}`, {
        method: "PATCH",
        body: JSON.stringify(accountPayload(form)),
      });
      setAccount(saved);
      setForm(formFromAccount(saved));
      setMessage("Cuenta guardada. El inicio usa estos números para los límites.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Stack spacing={2}>
      {error ? <Alert severity="error">{error}</Alert> : null}
      <Card>
        <CardContent>
          <Typography variant="h6" sx={{ mb: 1 }}>Acceso</Typography>
          {session ? (
            <Stack spacing={0.6}>
              <Typography sx={{ fontWeight: 700 }}>{session.name}</Typography>
              <Typography color="text.secondary">{session.email}</Typography>
              <Typography color="text.secondary">{ROLES[session.role] || session.role}</Typography>
            </Stack>
          ) : (
            <Typography color="text.secondary">Cargando el acceso.</Typography>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardContent>
          <Typography variant="h6" sx={{ mb: 1 }}>Datos de la cuenta</Typography>
          {form ? (
            <Stack component="form" spacing={1.2} onSubmit={saveAccount}>
              <Typography color="text.secondary">
                Escribe los números de tu cuenta de fondeo, dinero real, simulación o demo. El saldo nominal se guarda y no entra en el tamaño. El objetivo diario no autoriza operaciones.
              </Typography>
              <TextField label="Nombre" value={form.name} onChange={(event) => setField("name", event.target.value)} required fullWidth />
              <TextField select label="Tipo" value={form.type} onChange={(event) => setField("type", event.target.value)} fullWidth>
                {ACCOUNT_TYPES.map((item) => (
                  <MenuItem key={item.id} value={item.id}>{item.label}</MenuItem>
                ))}
              </TextField>
              <TextField label="Firma o bróker" value={form.provider} onChange={(event) => setField("provider", event.target.value)} fullWidth />
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1.2}>
                <TextField label="Base USD" value={form.baseAmount} onChange={(event) => setField("baseAmount", event.target.value)} required fullWidth />
                <TextField label="Riesgo %" value={form.riskPercent} onChange={(event) => setField("riskPercent", event.target.value)} required fullWidth helperText="2 es el 2% de la base" />
              </Stack>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1.2}>
                <TextField label="Tope por trade USD" value={form.maxLossPerTrade} onChange={(event) => setField("maxLossPerTrade", event.target.value)} required fullWidth />
                <TextField label="Pérdida diaria USD" value={form.maxDailyLoss} onChange={(event) => setField("maxDailyLoss", event.target.value)} required fullWidth />
              </Stack>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1.2}>
                <TextField label="Objetivo diario USD" value={form.dailyProfitTarget} onChange={(event) => setField("dailyProfitTarget", event.target.value)} fullWidth />
                <TextField label="Saldo nominal USD" value={form.nominalBalance} onChange={(event) => setField("nominalBalance", event.target.value)} fullWidth helperText="No se usa para el tamaño" />
              </Stack>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1.2}>
                <TextField label="Límite de drawdown USD" value={form.drawdownLimit} onChange={(event) => setField("drawdownLimit", event.target.value)} fullWidth />
                <TextField label="Drawdown usado USD" value={form.drawdownUsed} onChange={(event) => setField("drawdownUsed", event.target.value)} fullWidth />
              </Stack>
              <TextField label="Zona horaria" value={form.timezone} onChange={(event) => setField("timezone", event.target.value)} required fullWidth />
              {message ? <Alert severity="success">{message}</Alert> : null}
              <Button type="submit" variant="contained" disabled={saving} sx={{ alignSelf: "flex-start" }}>Guardar cuenta</Button>
            </Stack>
          ) : (
            <Typography color="text.secondary">{error ? "No se pudieron cargar los datos." : "Cargando la cuenta."}</Typography>
          )}
        </CardContent>
      </Card>
    </Stack>
  );
}

function formFromAccount(account) {
  return {
    name: account.name || "",
    type: account.type || "SIM",
    provider: account.provider || "",
    baseAmount: account.baseAmount || "",
    riskPercent: (Number(account.riskPercent) * 100).toFixed(2),
    maxLossPerTrade: account.maxLossPerTrade || "",
    maxDailyLoss: account.maxDailyLoss || "",
    dailyProfitTarget: account.dailyProfitTarget || "",
    nominalBalance: account.nominalBalance || "",
    drawdownLimit: account.drawdownLimit || "",
    drawdownUsed: account.drawdownUsed || "",
    timezone: account.timezone || "America/New_York",
  };
}

function accountPayload(form) {
  return {
    name: form.name.trim(),
    type: form.type,
    provider: form.provider.trim() || null,
    baseAmount: form.baseAmount.trim(),
    riskPercent: (Number(form.riskPercent) / 100).toFixed(4),
    maxLossPerTrade: form.maxLossPerTrade.trim(),
    maxDailyLoss: form.maxDailyLoss.trim(),
    dailyProfitTarget: emptyMoney(form.dailyProfitTarget),
    nominalBalance: emptyMoney(form.nominalBalance),
    drawdownLimit: emptyMoney(form.drawdownLimit),
    drawdownUsed: emptyMoney(form.drawdownUsed),
    timezone: form.timezone.trim(),
  };
}

function emptyMoney(value) {
  const text = value.trim();
  return text.length ? text : null;
}
