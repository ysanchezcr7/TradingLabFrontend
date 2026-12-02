"use client";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { BookOpen, Cable, ChartColumn, FlaskConical, History, LayoutDashboard, LineChart, LogOut, Menu, Moon, NotebookPen, ShieldCheck, Sun, Users } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { siteConfig } from "../lib/site-config";
import { useColorMode } from "./MuiProviders";

const DRAWER_WIDTH = 292;

const ICONS = {
  "/": LayoutDashboard,
  "/mercado": LineChart,
  "/conexion": Cable,
  "/validador": ShieldCheck,
  "/oportunidades": History,
  "/bitacora": NotebookPen,
  "/estadisticas": ChartColumn,
  "/backtesting": FlaskConical,
  "/manual": BookOpen,
  "/usuarios": Users,
};

export default function DashboardShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { mode, toggleColorMode } = useColorMode();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [session, setSession] = useState(null);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (pathname === "/login") return undefined;
    const token = localStorage.getItem("trading-lab-token");
    if (!token) {
      router.replace("/login");
      return undefined;
    }
    let active = true;
    api("/auth/me")
      .then((user) => {
        if (active) setSession(user);
      })
      .catch(() => {
        localStorage.removeItem("trading-lab-token");
        router.replace("/login");
      });
    return () => {
      active = false;
    };
  }, [pathname, router]);

  function logout() {
    localStorage.removeItem("trading-lab-token");
    setSession(null);
    router.replace("/login");
  }

  if (pathname === "/login") return children;

  const nav = (
    <Box sx={{ height: "100%", display: "flex", flexDirection: "column" }}>
      <Stack spacing={0.3} sx={{ px: 2.2, pt: 2.4, pb: 1.6 }}>
        <Typography sx={{ fontWeight: 700, letterSpacing: "-0.03em", fontSize: "1.2rem", lineHeight: 1.1 }}>
          {siteConfig.name}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {siteConfig.subtitle}
        </Typography>
      </Stack>
      <List dense sx={{ px: 1.35, py: 0.2, flexGrow: 1, overflowY: "auto" }} aria-label="Secciones del dashboard">
        {[...siteConfig.nav, ...(session?.role === "ADMIN" ? [{ label: "Usuarios", href: "/usuarios" }] : [])].map((item) => {
          const Icon = ICONS[item.href] ?? LayoutDashboard;
          const selected = pathname === item.href;
          return (
            <ListItemButton
              key={item.href}
              component={Link}
              href={item.href}
              selected={selected}
              onClick={() => setMobileOpen(false)}
              sx={{ borderRadius: 1.5, mb: 0.4, color: selected ? "primary.main" : "text.secondary" }}
            >
              <ListItemIcon sx={{ minWidth: 34, color: "inherit" }}>
                <Icon size={18} />
              </ListItemIcon>
              <ListItemText
                primary={item.label}
                slotProps={{ primary: { sx: { fontWeight: 700, fontSize: "0.9rem" } } }}
              />
              {item.pending ? <Chip label="Pendiente" size="small" variant="outlined" sx={{ height: 20, fontSize: "0.65rem" }} /> : null}
            </ListItemButton>
          );
        })}
      </List>
      {session ? (
        <Stack spacing={0.6} sx={{ px: 2, pb: 2 }}>
          <Typography variant="caption" color="text.secondary">{session.email}</Typography>
          <Typography variant="caption" sx={{ wordBreak: "break-all" }}>Token NT: {session.ingestToken}</Typography>
          <Button size="small" startIcon={<LogOut size={14} />} onClick={logout} sx={{ alignSelf: "flex-start" }}>Salir</Button>
        </Stack>
      ) : null}
    </Box>
  );

  const paperSx = {
    width: DRAWER_WIDTH,
    boxSizing: "border-box",
    border: "none",
    bgcolor: "background.paper",
    backgroundImage: "none",
  };

  return (
    <Box sx={{ display: "flex", minHeight: "100dvh", bgcolor: "background.default" }}>
      <Box sx={{ display: { xs: "none", sm: "block" }, width: DRAWER_WIDTH, flexShrink: 0 }}>
        <Drawer
          variant="permanent"
          open
          sx={{
            width: DRAWER_WIDTH,
            "& .MuiDrawer-paper": { ...paperSx, position: "relative", height: "100dvh" },
          }}
        >
          {nav}
        </Drawer>
      </Box>

      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: "block", sm: "none" },
          "& .MuiDrawer-paper": paperSx,
        }}
      >
        {nav}
      </Drawer>

      <Box sx={{ flexGrow: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
        <Box
          sx={{
            position: "sticky",
            top: 0,
            zIndex: (theme) => theme.zIndex.appBar,
            px: { xs: 1.5, sm: 3 },
            pt: { xs: 1.25, sm: 1.5 },
            pb: 0.4,
            bgcolor: "background.default",
          }}
        >
          <Paper
            elevation={0}
            sx={{
              display: "flex",
              alignItems: "center",
              minHeight: 64,
              px: { xs: 1.1, sm: 1.6 },
              gap: 1,
              borderRadius: 2.2,
              bgcolor: "background.paper",
              boxShadow: mode === "dark" ? "0 4px 18px rgba(0, 0, 0, 0.28)" : "0 4px 18px rgba(18, 32, 51, 0.06)",
            }}
          >
            <IconButton
              onClick={() => setMobileOpen(true)}
              aria-label="Abrir menu"
              sx={{ display: { sm: "none" }, color: "text.secondary" }}
            >
              <Menu size={20} />
            </IconButton>
            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
              <Typography variant="overline" color="primary" sx={{ fontWeight: 800, letterSpacing: "0.08em", lineHeight: 1.2 }}>
                Dashboard
              </Typography>
              <Typography sx={{ fontWeight: 700, lineHeight: 1.2 }}>
                {pathname === "/usuarios" ? "Usuarios" : siteConfig.nav.find((item) => item.href === pathname)?.label || "Trading Lab"}
              </Typography>
            </Box>
            <IconButton onClick={toggleColorMode} aria-label="Cambiar tema" sx={{ color: "text.secondary" }}>
              {mode === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </IconButton>
          </Paper>
        </Box>

        <Box component="main" sx={{ flexGrow: 1, px: { xs: 1.5, sm: 3 }, pt: 1.8, pb: 5 }}>
          {children}
        </Box>
      </Box>
    </Box>
  );
}
