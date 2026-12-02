"use client";

import Alert from "@mui/material/Alert";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useEffect, useState } from "react";
import StatusChip from "../../components/StatusChip";
import { api } from "../../lib/api";

export default function ManualPage() {
  const [versions, setVersions] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/strategy/versions").then(setVersions).catch((err) => setError(err.message));
  }, []);

  return (
    <Stack spacing={2}>
      <Alert severity="info">
        Una regla pendiente o de estudio no habilita entradas. Solo las activas de riesgo y sesión participan en el cálculo.
      </Alert>
      {error ? <Alert severity="error">{error}</Alert> : null}
      {versions.map((version) => (
        <Stack key={version.id} spacing={1.2}>
          <Typography variant="h4" component="h1">{version.name}</Typography>
          <Typography color="text.secondary">{version.notes}</Typography>
          {version.rules.map((rule) => (
            <Card key={rule.code}>
              <CardContent>
                <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 0.6 }}>
                  <Typography sx={{ fontWeight: 700 }}>{rule.title}</Typography>
                  <StatusChip status={rule.status} />
                </Stack>
                <Typography color="text.secondary">{rule.description}</Typography>
              </CardContent>
            </Card>
          ))}
        </Stack>
      ))}
    </Stack>
  );
}
