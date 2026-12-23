// src/app/layout.tsx without Google Fonts (system font stack from globals.css).
// With nextjs-static-i18n-theme, use its layout-head.tsx instead (also font-free).
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "<project>", description: "" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
