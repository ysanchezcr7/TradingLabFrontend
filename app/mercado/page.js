"use client";

import Alert from "@mui/material/Alert";
import Chip from "@mui/material/Chip";
import MenuItem from "@mui/material/MenuItem";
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

const TIMEFRAMES = ["2M", "5M", "15M", "30M", "1H", "2H", "4H", "D", "W"];

export default function MarketPage() {
  const [context, setContext] = useState(null);
  const [timeframe, setTimeframe] = useState("2M");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/market/context").then(setContext).catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    api(`/market/bars?symbol=MNQ&timeframe=${timeframe}`)
      .then(setData)
      .catch((err) => setError(err.message));
  }, [timeframe]);

  return (
    <Stack spacing={2}>
      {error ? <Alert severity="error">{error}</Alert> : null}
      <Alert severity={context?.connection === "CONNECTED" ? "success" : "warning"}>
        Conexión: {labelConnection(context?.connection)}. {context?.note}
      </Alert>
      <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: "center", flexWrap: "wrap" }}>
        <Chip label={`${context?.counts?.bars ?? 0} velas`} />
        <Chip label={`${context?.counts?.observedIndicators ?? 0} indicadores observados`} />
        <Chip label={`${context?.counts?.indicatorsNotExposed ?? 0} sin exponer`} variant="outlined" />
        {data?.gaps > 0 ? <Chip color="warning" label={`${data.gaps} huecos en ${timeframe}`} /> : null}
      </Stack>
      <TextField select label="Temporalidad" value={timeframe} onChange={(event) => setTimeframe(event.target.value)} sx={{ maxWidth: 220 }}>
        {TIMEFRAMES.map((item) => (
          <MenuItem key={item} value={item}>{item}</MenuItem>
        ))}
      </TextField>
      {data?.bars?.length ? (
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Inicio UTC</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell align="right">Apertura</TableCell>
              <TableCell align="right">Máximo</TableCell>
              <TableCell align="right">Mínimo</TableCell>
              <TableCell align="right">Cierre</TableCell>
              <TableCell>Indicadores</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {data.bars.map((bar) => (
              <TableRow key={bar.id}>
                <TableCell>{bar.startUtc.replace("T", " ").slice(0, 16)}</TableCell>
                <TableCell>
                  {bar.state}
                  {bar.synthetic ? " · sintético" : ""}
                  {bar.contractExact ? "" : " · contrato no informado"}
                </TableCell>
                <TableCell align="right">{bar.open}</TableCell>
                <TableCell align="right">{bar.high}</TableCell>
                <TableCell align="right">{bar.low}</TableCell>
                <TableCell align="right">{bar.close}</TableCell>
                <TableCell>{bar.indicators.length ? bar.indicators.map((item) => `${item.code}: ${item.quality}`).join(", ") : "Sin dato"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : (
        <Typography color="text.secondary">No hay velas de MNQ en {timeframe}.</Typography>
      )}
    </Stack>
  );
}

function labelConnection(value) {
  if (value === "CONNECTED") return "conectada";
  if (value === "DISCONNECTED") return "desconectada";
  return "desconocida";
}
