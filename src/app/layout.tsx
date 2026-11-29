import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Aseo — Plataforma de servicios",
  description: "Gestión de servicios de aseo para hogares y empresas",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-CO">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
