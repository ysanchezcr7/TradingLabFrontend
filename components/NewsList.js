"use client";

import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { Bell, Check } from "lucide-react";
import { Tip } from "./IconTip";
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
    <Stack spacing={1.8}>
      {groups.map((group) => (
        <Stack key={group.key} spacing={1}>
          <Typography variant="overline" color="text.secondary" sx={{ fontWeight: 800, letterSpacing: "0.06em", lineHeight: 1.4 }}>
            {group.label}
          </Typography>
          {timeSlots(group.items).map((slot) => (
            <Box
              key={slot.key}
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", sm: "4.6rem minmax(0, 1fr)" },
                gap: { xs: 0.6, sm: 1.2 },
                alignItems: "stretch",
              }}
            >
              <Stack spacing={0.2} sx={{ pt: 0.4 }}>
                <Typography sx={{ fontWeight: 800, fontVariantNumeric: "tabular-nums" }}>{slot.key}</Typography>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
                  {slot.items.length === 1 ? "1 noticia" : `${slot.items.length} noticias`}
                </Typography>
              </Stack>
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: slot.items.length === 1 ? "1fr" : "repeat(auto-fit, minmax(168px, 1fr))",
                  gap: 1,
                }}
              >
                {slot.items.map((item) => (
                  <NewsCard key={item.id} item={item} />
                ))}
              </Box>
            </Box>
          ))}
        </Stack>
      ))}
    </Stack>
  );
}

function timeSlots(items) {
  const slots = [];
  for (const item of items) {
    const key = timeLabel(item.at);
    const slot = slots.find((entry) => entry.key === key);
    if (slot) slot.items.push(item);
    else slots.push({ key, items: [item] });
  }
  return slots;
}

function NewsCard({ item }) {
  const passed = new Date(item.at).getTime() <= Date.now();
  const level = impactLabel(item.impact);
  return (
    <Box
      sx={{
        minWidth: 0,
        px: 1.3,
        py: 1.1,
        borderRadius: 1.6,
        border: "1px solid",
        borderColor: "divider",
        borderLeftWidth: 4,
        borderLeftColor: passed ? "action.disabled" : level === "Alto" ? "error.main" : "warning.main",
        opacity: passed ? 0.62 : 1,
        bgcolor: passed ? "action.hover" : "background.paper",
      }}
    >
      <Stack spacing={0.55}>
        <Stack direction="row" spacing={0.6} sx={{ alignItems: "center", flexWrap: "wrap" }}>
          {item.country ? <Chip size="small" label={item.country} color={passed ? "default" : "primary"} /> : null}
          {level ? <Chip size="small" color={passed ? "default" : level === "Alto" ? "error" : "warning"} label={level} /> : null}
          <Tip title={passed ? "Salió" : "Por salir"}>
            {passed ? <Check size={14} /> : <Bell size={14} />}
          </Tip>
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
