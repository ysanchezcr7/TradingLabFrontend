import "./globals.css";
import DashboardShell from "../components/DashboardShell";
import MuiProviders from "../components/MuiProviders";
import { siteConfig } from "../lib/site-config";

export const metadata = {
  title: siteConfig.metadata.title,
  description: siteConfig.metadata.description,
};

export default function RootLayout({ children }) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body>
        <MuiProviders>
          <DashboardShell>{children}</DashboardShell>
        </MuiProviders>
      </body>
    </html>
  );
}
