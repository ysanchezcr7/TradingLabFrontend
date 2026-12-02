"use client";

import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "../../lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    setError("");
    try {
      const session = await api("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      localStorage.setItem("trading-lab-token", session.token);
      router.push("/");
      router.refresh();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <Stack sx={{ minHeight: "100dvh", alignItems: "center", justifyContent: "center", px: 2 }}>
      <Card sx={{ width: "100%", maxWidth: 420 }}>
        <CardContent>
          <Typography variant="h4" component="h1" sx={{ mb: 0.6 }}>Trading Lab</Typography>
          <Typography color="text.secondary" sx={{ mb: 2 }}>Entra con el acceso que te dio el administrador. Esto no envía órdenes.</Typography>
          {error ? <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert> : null}
          <Stack component="form" spacing={1.4} onSubmit={submit}>
            <TextField label="Correo" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required fullWidth />
            <TextField label="Contraseña" type="password" value={password} onChange={(event) => setPassword(event.target.value)} required fullWidth />
            <Button type="submit" variant="contained">Entrar</Button>
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  );
}
