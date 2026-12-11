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
import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "../../lib/api";

export default function MarketPage() {
  const [context, setContext] = useState(null);
  const [options, setOptions] = useState([]);
  const [timeframe, setTimeframe] = useState("");
  const [catalogReady, setCatalogReady] = useState(false);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/market/context").then(setContext).catch((err) => setError(err.message));
    api("/catalog")
      .then((catalog) => {
        const active = (catalog.timeframes || []).filter((item) => item.active);
        setOptions(active);
        setTimeframe((current) => (active.some((item) => item.code === current) ? current : active.find((item) => item.code === "2M")?.code || active[0]?.code || ""));
        setCatalogReady(true);
      })
      .catch((err) => {
        setError(err.message);
        setCatalogReady(true);
      });
  }, []);

  useEffect(() => {
    if (!timeframe) return;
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
      {!catalogReady ? <Typography color="text.secondary">Leyendo las herramientas…</Typography> : null}
      {catalogReady && timeframe ? (
        <TextField select label="Temporalidad" value={timeframe} onChange={(event) => setTimeframe(event.target.value)} sx={{ maxWidth: 280 }}>
          {options.map((item) => (
            <MenuItem key={item.code} value={item.code}>{item.label} · {item.code}</MenuItem>
          ))}
        </TextField>
      ) : null}
      {catalogReady && !timeframe ? <Typography color="text.secondary">No hay temporalidades activas. Actívalas en Herramientas.</Typography> : null}
      <ButtonLink />
      {timeframe && data?.bars?.length ? (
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
        timeframe ? <Typography color="text.secondary">No hay velas de MNQ en {timeframe}.</Typography> : null
      )}
    </Stack>
  );
}

function ButtonLink() {
  return (
    <Typography component={Link} href="/catalogo" color="primary">
      Editar las herramientas
    </Typography>
  );
}

function labelConnection(value) {
  if (value === "CONNECTED") return "conectada";
  if (value === "DISCONNECTED") return "desconectada";
  return "desconocida";
}
