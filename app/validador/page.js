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
import StatusChip from "../../components/StatusChip";
import { api, money } from "../../lib/api";

export default function ValidatorPage() {
  const [account, setAccount] = useState(null);
  const [symbol, setSymbol] = useState("MNQ");
  const [slPoints, setSlPoints] = useState("10");
  const [cost, setCost] = useState("0.00");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/accounts/active").then(setAccount).catch((err) => setError(err.message));
  }, []);

  async function calculate(event) {
    event.preventDefault();
    if (!account?.id) return;
    setError("");
    const params = new URLSearchParams({ symbol, slPoints, estimatedCostPerContract: cost });
    try {
      setResult(await api(`/accounts/${account.id}/risk?${params.toString()}`));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <Stack spacing={2} sx={{ maxWidth: 760 }}>
      <Alert severity="info">
        Solo calcula contratos con el riesgo permitido. No valida patrones ni envía órdenes.
      </Alert>
      {error ? <Alert severity="error">{error}</Alert> : null}
      <Card>
        <CardContent>
          <Typography variant="h4" component="h1" sx={{ mb: 2 }}>Validador de tamaño</Typography>
          <Stack component="form" spacing={1.5} onSubmit={calculate}>
            <TextField select label="Instrumento" value={symbol} onChange={(event) => setSymbol(event.target.value)}>
              <MenuItem value="MNQ">MNQ · $2 por punto</MenuItem>
              <MenuItem value="NQ">NQ · $20 por punto</MenuItem>
            </TextField>
            <TextField label="Distancia del stop en puntos" value={slPoints} onChange={(event) => setSlPoints(event.target.value)} required />
            <TextField label="Costo estimado por contrato USD" value={cost} onChange={(event) => setCost(event.target.value)} required />
            <Button type="submit" variant="contained">Calcular</Button>
          </Stack>
        </CardContent>
      </Card>
      {result ? (
        <Card>
          <CardContent>
            <Stack direction="row" spacing={1} sx={{ mb: 1, alignItems: "center" }}>
              <Typography variant="h6">Resultado</Typography>
              <StatusChip status={result.status} />
            </Stack>
            <Typography>Contratos: {result.contracts == null ? "Desconocido" : result.contracts}</Typography>
            <Typography>Riesgo permitido: {money(result.allowedRisk)}</Typography>
            <Typography>Riesgo por contrato: {money(result.riskPerContract)}</Typography>
            {result.reasons.map((reason) => (
              <Typography key={reason} color="text.secondary" sx={{ mt: 0.6 }}>{reason}</Typography>
            ))}
            {result.notes.map((note) => (
              <Typography key={note} color="text.secondary" sx={{ mt: 0.6 }}>{note}</Typography>
            ))}
          </CardContent>
        </Card>
      ) : null}
    </Stack>
  );
}
