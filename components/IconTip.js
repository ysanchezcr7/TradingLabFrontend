"use client";

import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";

export default function IconTip({ title, children, ...props }) {
  return (
    <Tooltip title={title}>
      <IconButton aria-label={title} size="small" {...props}>
        {children}
      </IconButton>
    </Tooltip>
  );
}

export function Tip({ title, children }) {
  return (
    <Tooltip title={title}>
      <Box component="span" aria-label={title} sx={{ display: "inline-flex", alignItems: "center", color: "text.secondary" }}>
        {children}
      </Box>
    </Tooltip>
  );
}
