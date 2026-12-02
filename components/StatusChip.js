import Chip from "@mui/material/Chip";

const LABELS = {
  VALID: "Límites permiten el tamaño",
  REJECTED: "Bloqueado",
  UNKNOWN: "No se puede validar",
  ALLOWED: "Sesión abierta",
  BLOCKED: "Sesión cerrada",
  ACTIVE: "Activa",
  STUDY: "Estudio",
  PENDING: "Pendiente",
};

const COLORS = {
  VALID: "success",
  ALLOWED: "success",
  ACTIVE: "success",
  REJECTED: "error",
  BLOCKED: "error",
  UNKNOWN: "warning",
  PENDING: "warning",
  STUDY: "info",
};

export default function StatusChip({ status }) {
  return <Chip size="small" label={LABELS[status] || status} color={COLORS[status] || "default"} sx={{ fontWeight: 700 }} />;
}
