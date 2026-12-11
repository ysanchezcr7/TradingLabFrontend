"use client";

import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "../../lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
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
    <Stack
      sx={{
        minHeight: "100dvh",
        alignItems: "center",
        justifyContent: "center",
        px: 2,
        py: 4,
        background: "radial-gradient(ellipse at top, rgba(212, 168, 83, 0.16), transparent 46%)",
      }}
    >
      <Card sx={{ width: "100%", maxWidth: 440, overflow: "hidden", borderRadius: 3 }}>
        <Box
          component="img"
          src="/login/wall-street.jpg"
          alt="Distrito financiero de noche"
          sx={{ display: "block", width: "100%", height: 168, objectFit: "cover", objectPosition: "center 42%" }}
        />
        <CardContent sx={{ pt: 0 }}>
          <Stack direction="row" spacing={1.5} sx={{ justifyContent: "center", mt: -5.5, mb: 1.4 }}>
            <Portrait src="/login/toro.jpg" alt="Toro" position="center 18%" />
            <Portrait src="/login/oso.jpg" alt="Oso" position="28% 35%" />
          </Stack>
          <Typography variant="h4" component="h1" sx={{ textAlign: "center", mb: 0.4 }}>Trading Lab</Typography>
          <Typography color="text.secondary" sx={{ textAlign: "center", mb: 2 }}>Entra con el acceso que te dio el administrador.</Typography>
          {error ? <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert> : null}
          <Stack component="form" spacing={1.4} onSubmit={submit}>
            <TextField label="Correo" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required fullWidth />
            <TextField
              label="Contraseña"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              fullWidth
              slotProps={{
                input: {
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        aria-label={showPassword ? "Ocultar contraseña" : "Ver contraseña"}
                        onClick={() => setShowPassword((current) => !current)}
                        onMouseDown={(event) => event.preventDefault()}
                        edge="end"
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </IconButton>
                    </InputAdornment>
                  ),
                },
              }}
            />
            <Button type="submit" variant="contained">Entrar</Button>
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  );
}

function Portrait({ src, alt, position }) {
  return (
    <Box
      component="img"
      src={src}
      alt={alt}
      sx={{
        width: 92,
        height: 92,
        borderRadius: "50%",
        objectFit: "cover",
        objectPosition: position,
        border: "3px solid",
        borderColor: "background.paper",
        boxShadow: "0 10px 24px rgba(0, 0, 0, 0.38)",
      }}
    />
  );
}
