"use client";

import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useEffect, useState } from "react";
import { api } from "../../lib/api";

const EMPTY = { name: "", email: "", password: "" };

export default function UsersPage() {
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [created, setCreated] = useState(null);
  const [error, setError] = useState("");
  const [allowed, setAllowed] = useState(false);

  async function load() {
    const me = await api("/auth/me");
    if (me.role !== "ADMIN") {
      setAllowed(false);
      setError("Solo el administrador puede hacer esto.");
      return;
    }
    setAllowed(true);
    setRows(await api("/users"));
  }

  useEffect(() => {
    load().catch((err) => setError(err.message));
  }, []);

  async function create(event) {
    event.preventDefault();
    setError("");
    setCreated(null);
    try {
      const user = await api("/users", { method: "POST", body: JSON.stringify(form) });
      setCreated(user);
      setForm(EMPTY);
      await load();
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
      {allowed ? <Alert severity="info">Cada persona entra con su correo y ve solo su cuenta, su bitácora y sus velas. El token de NinjaTrader también es individual.</Alert> : null}
      {error ? <Alert severity="error">{error}</Alert> : null}
      {created ? (
        <Alert severity="success">
          {created.name} ya puede entrar. Su token de NinjaTrader es {created.ingestToken}
        </Alert>
      ) : null}
      {allowed ? (
      <Card>
        <CardContent>
          <Typography variant="h4" component="h1" sx={{ mb: 2 }}>Nuevo acceso</Typography>
          <Stack component="form" spacing={1.4} onSubmit={create}>
            <TextField label="Nombre" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required fullWidth />
            <TextField label="Correo" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required fullWidth />
            <TextField label="Contraseña" type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required fullWidth />
            <Button type="submit" variant="contained" sx={{ alignSelf: "flex-start" }}>Crear cliente</Button>
          </Stack>
        </CardContent>
      </Card>
      ) : null}
      {allowed ? <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Nombre</TableCell>
            <TableCell>Correo</TableCell>
            <TableCell>Rol</TableCell>
            <TableCell>Token de NinjaTrader</TableCell>
            <TableCell>Estado</TableCell>
            <TableCell />
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell>{row.name}</TableCell>
              <TableCell>{row.email}</TableCell>
              <TableCell>{row.role === "ADMIN" ? "Administrador" : "Cliente"}</TableCell>
              <TableCell sx={{ fontFamily: "monospace", fontSize: "0.75rem", wordBreak: "break-all" }}>{row.ingestToken}</TableCell>
              <TableCell>{row.active ? "Activo" : "Desactivado"}</TableCell>
              <TableCell>
                {row.role === "ADMIN" ? null : (
                  <Button size="small" onClick={() => toggle(row)}>{row.active ? "Desactivar" : "Activar"}</Button>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table> : null}
    </Stack>
  );
}
