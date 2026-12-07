"use client";

import Accordion from "@mui/material/Accordion";
import AccordionDetails from "@mui/material/AccordionDetails";
import AccordionSummary from "@mui/material/AccordionSummary";
import Typography from "@mui/material/Typography";
import { ChevronDown } from "lucide-react";

export default function PlanGroup({ title, detail, expanded, onChange, children }) {
  return (
    <Accordion
      disableGutters
      elevation={0}
      expanded={expanded}
      onChange={onChange}
      sx={{
        bgcolor: "transparent",
        backgroundImage: "none",
        "&:before": { display: "none" },
        "&.Mui-expanded": { margin: 0 },
      }}
    >
      <AccordionSummary expandIcon={<ChevronDown size={18} />} sx={{ px: 0.5, minHeight: 40, "&.Mui-expanded": { minHeight: 40 } }}>
        <Typography sx={{ fontWeight: 700, flexGrow: 1 }}>{title}</Typography>
        {detail ? <Typography color="text.secondary" sx={{ mr: 1 }}>{detail}</Typography> : null}
      </AccordionSummary>
      <AccordionDetails sx={{ px: 0.5, pt: 0 }}>{children}</AccordionDetails>
    </Accordion>
  );
}
