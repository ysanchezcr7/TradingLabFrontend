"use client";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListSubheader from "@mui/material/ListSubheader";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Alert from "@mui/material/Alert";
import { Cable, ChartCandlestick, ChartColumn, LayoutDashboard, LineChart, LogOut, Menu, Moon, Newspaper, NotebookPen, Receipt, Settings, Sun, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { freshNotices } from "../lib/market-brief";
import { navGroups, siteConfig } from "../lib/site-config";
import { useColorMode } from "./MuiProviders";

const DRAWER_WIDTH = 292;

function menuGroups(session) {
  return navGroups.map((group) =>
    group.id === "cuenta" && session?.role === "ADMIN"
      ? { ...group, items: [...group.items, { label: "Administración", href: "/usuarios" }] }
      : group,
  );
}

const ICONS = {
  "/": LayoutDashboard,
  "/noticias": Newspaper,
  "/perfil": UserRound,
  "/catalogo": ChartCandlestick,
  "/mercado": LineChart,
  "/conexion": Cable,
  "/bitacora": NotebookPen,
  "/ordenes": Receipt,
  "/estadisticas": ChartColumn,
  "/usuarios": Settings,
};

export default function DashboardShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { mode, toggleColorMode } = useColorMode();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [session, setSession] = useState(null);
  const [notices, setNotices] = useState([]);

  const onLogin = pathname === "/login";

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (onLogin) return undefined;
    let active = true;
    const pull = () => {
      api("/market/brief")
        .then((brief) => {
          if (active) setNotices(freshNotices(brief));
        })
        .catch(() => {});
    };
    pull();
    const timer = window.setInterval(pull, 3 * 60 * 1000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [onLogin]);

  useEffect(() => {
    if (pathname === "/usuarios" && session && session.role !== "ADMIN") {
      router.replace("/");
    }
  }, [pathname, router, session]);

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
      <List dense sx={{ px: 1.35, py: 0.2, flexGrow: 1, overflowY: "auto" }} aria-label="Secciones del dashboard" subheader={<li />}>
        {menuGroups(session).map((group) => (
          <li key={group.id}>
            <ul style={{ padding: 0 }}>
              <ListSubheader
                disableSticky
                sx={{ bgcolor: "transparent", lineHeight: "28px", mt: 0.6, fontWeight: 800, letterSpacing: "0.08em", color: "text.secondary" }}
              >
                {group.label}
              </ListSubheader>
              {group.items.map((item) => {
                const Icon = ICONS[item.href] ?? LayoutDashboard;
                const selected = pathname === item.href;
                return (
                  <ListItemButton
                    key={item.href}
                    component={Link}
                    href={item.href}
                    selected={selected}
                    onClick={() => setMobileOpen(false)}
                    sx={{
                      borderRadius: 1.5,
                      mb: 0.3,
                      color: selected ? "primary.main" : "text.secondary",
                      bgcolor: selected ? "action.selected" : "transparent",
                    }}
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
            </ul>
          </li>
        ))}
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
                {pathname === "/usuarios" && session?.role === "ADMIN" ? "Administración" : siteConfig.nav.find((item) => item.href === pathname)?.label || "Trading Lab"}
              </Typography>
            </Box>
            <IconButton onClick={toggleColorMode} aria-label="Cambiar tema" sx={{ color: "text.secondary" }}>
              {mode === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </IconButton>
          </Paper>
        </Box>

        <Box component="main" sx={{ flexGrow: 1, px: { xs: 1.5, sm: 3 }, pt: 1.8, pb: 5 }}>
          {notices.length ? <Alert severity="info" sx={{ mb: 1.5 }}>Novedad: {notices.join(" · ")}</Alert> : null}
          {children}
        </Box>
      </Box>
    </Box>
  );
}
