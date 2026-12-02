"use client";

import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
import CssBaseline from "@mui/material/CssBaseline";
import { ThemeProvider, createTheme } from "@mui/material/styles";
import { createContext, useContext, useEffect, useMemo, useState } from "react";

const ColorModeContext = createContext({
  mode: "dark",
  toggleColorMode: () => {},
});

export function useColorMode() {
  return useContext(ColorModeContext);
}

function buildTheme(mode) {
  const dark = mode === "dark";

  return createTheme({
    cssVariables: true,
    palette: {
      mode,
      primary: dark
        ? { main: "#2dd4bf", dark: "#14b8a6", contrastText: "#042f2e" }
        : { main: "#0f766e", dark: "#115e59", contrastText: "#ffffff" },
      secondary: dark
        ? { main: "#60a5fa", contrastText: "#082f49" }
        : { main: "#1d4ed8", contrastText: "#ffffff" },
      background: dark
        ? { default: "#121826", paper: "#1c2433" }
        : { default: "#f4f6fb", paper: "#ffffff" },
      text: dark
        ? { primary: "#e7eef8", secondary: "#93a4bb" }
        : { primary: "#122033", secondary: "#5b6b80" },
      divider: dark ? "rgba(231, 238, 248, 0.08)" : "rgba(18, 32, 51, 0.08)",
      action: {
        selected: dark ? "rgba(45, 212, 191, 0.16)" : "rgba(15, 118, 110, 0.12)",
        hover: dark ? "rgba(231, 238, 248, 0.06)" : "rgba(18, 32, 51, 0.04)",
      },
    },
    shape: { borderRadius: 10 },
    typography: {
      fontFamily: "Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif",
      h4: { fontWeight: 700, letterSpacing: "-0.03em" },
      h5: { fontWeight: 700, letterSpacing: "-0.02em" },
      button: { fontWeight: 600, textTransform: "none" },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: { backgroundColor: dark ? "#121826" : "#f4f6fb" },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: { borderRadius: 8, boxShadow: "none", paddingInline: 14 },
          contained: { "&:hover": { boxShadow: "none" } },
        },
      },
      MuiCard: {
        styleOverrides: {
          root: {
            borderRadius: 10,
            backgroundImage: "none",
            boxShadow: dark ? "0 4px 18px rgba(0, 0, 0, 0.35)" : "0 4px 18px rgba(18, 32, 51, 0.06)",
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: { backgroundImage: "none" },
        },
      },
      MuiAppBar: {
        styleOverrides: {
          root: { backgroundImage: "none" },
        },
      },
    },
  });
}

export default function MuiProviders({ children }) {
  const [mode, setMode] = useState("dark");

  useEffect(() => {
    const saved = window.localStorage.getItem("theme");
    if (saved === "light" || saved === "dark") {
      setMode(saved);
      return;
    }
    const prefersDark = window.matchMedia?.("(prefers-color-scheme: dark)").matches;
    setMode(prefersDark ? "dark" : "light");
  }, []);

  const toggleColorMode = () => {
    setMode((current) => {
      const next = current === "dark" ? "light" : "dark";
      window.localStorage.setItem("theme", next);
      return next;
    });
  };

  const theme = useMemo(() => buildTheme(mode), [mode]);

  return (
    <AppRouterCacheProvider>
      <ColorModeContext.Provider value={{ mode, toggleColorMode }}>
        <ThemeProvider theme={theme}>
          <CssBaseline />
          {children}
        </ThemeProvider>
      </ColorModeContext.Provider>
    </AppRouterCacheProvider>
  );
}
