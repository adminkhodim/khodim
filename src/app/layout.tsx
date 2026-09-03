import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Khodim.id - Dashboard Manajemen",
  description: "Platform Manajemen Khodim.id",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="antialiased font-sans bg-background text-on-background">
        {children}
      </body>
    </html>
  );
}
