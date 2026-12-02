"use client";

import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { dayKey, dayLabel, impactLabel, timeLabel } from "../lib/market-brief";

export default function NewsList({ items }) {
  const groups = [];
  for (const item of items || []) {
    const key = dayKey(item.at);
    const group = groups.find((entry) => entry.key === key);
    if (group) group.items.push(item);
    else groups.push({ key, label: dayLabel(item.at), items: [item] });
  }

  return (
    <Stack spacing={1.6}>
      {groups.map((group) => (
        <Stack key={group.key} spacing={0.8}>
          <Typography variant="overline" color="text.secondary" sx={{ fontWeight: 800, letterSpacing: "0.06em", lineHeight: 1.4 }}>
            {group.label}
          </Typography>
          {group.items.map((item) => (
            <NewsRow key={item.id} item={item} />
          ))}
        </Stack>
      ))}
    </Stack>
  );
}

function NewsRow({ item }) {
  const passed = new Date(item.at).getTime() <= Date.now();
  const level = impactLabel(item.impact);
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "1fr", sm: "5.2rem 1fr" },
        gap: { xs: 0.4, sm: 1.4 },
        px: 1.3,
        py: 1.1,
        borderRadius: 1.6,
        border: "1px solid",
        borderColor: "divider",
        borderLeftWidth: 4,
        borderLeftColor: passed ? "action.disabled" : level === "Alto" ? "error.main" : "warning.main",
        opacity: passed ? 0.55 : 1,
        bgcolor: passed ? "action.hover" : "transparent",
      }}
    >
      <Stack spacing={0.2}>
        <Typography color={passed ? "text.disabled" : "text.primary"} sx={{ fontWeight: 800, fontVariantNumeric: "tabular-nums" }}>
          {timeLabel(item.at)}
        </Typography>
        <Typography variant="caption" color={passed ? "text.disabled" : "info.main"} sx={{ fontWeight: 700 }}>
          {passed ? "Salió" : "Por salir"}
        </Typography>
      </Stack>
      <Stack spacing={0.55}>
        <Stack direction="row" spacing={0.6} sx={{ alignItems: "center", flexWrap: "wrap" }}>
          {item.country ? <Chip size="small" variant="outlined" label={item.country} /> : null}
          {level ? <Chip size="small" color={passed ? "default" : level === "Alto" ? "error" : "warning"} label={level} /> : null}
        </Stack>
        <Typography color={passed ? "text.disabled" : "text.primary"} sx={{ fontWeight: 700, lineHeight: 1.3 }}>{item.title}</Typography>
        {item.forecast || item.previous ? (
          <Typography variant="body2" color={passed ? "text.disabled" : "text.secondary"}>
            Pronóstico {item.forecast || "—"} · Anterior {item.previous || "—"}
          </Typography>
        ) : null}
      </Stack>
    </Box>
  );
}
