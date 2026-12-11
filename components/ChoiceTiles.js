"use client";

import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

export function ChoiceGrid({ children, min = 148 }) {
  return (
    <Box sx={{ display: "grid", gap: 1, gridTemplateColumns: `repeat(auto-fit, minmax(${min}px, 1fr))` }}>
      {children}
    </Box>
  );
}

export function ChoiceTile({ title, detail, selected, onClick, trailing }) {
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 0.4,
        minHeight: 68,
        pl: 1.4,
        pr: trailing ? 0.4 : 1.4,
        py: 1,
        borderRadius: 2,
        border: "1px solid",
        borderColor: selected ? "primary.main" : "divider",
        bgcolor: selected ? "action.selected" : "transparent",
      }}
    >
      <Box
        component="button"
        type="button"
        onClick={onClick}
        sx={{
          flexGrow: 1,
          minWidth: 0,
          p: 0,
          border: 0,
          bgcolor: "transparent",
          color: "inherit",
          font: "inherit",
          textAlign: "left",
          cursor: "pointer",
        }}
      >
        <Typography sx={{ fontWeight: 800, lineHeight: 1.15, color: selected ? "primary.main" : "text.primary" }}>
          {title}
        </Typography>
        {detail ? <Typography variant="caption" color="text.secondary">{detail}</Typography> : null}
      </Box>
      {trailing}
    </Box>
  );
}
