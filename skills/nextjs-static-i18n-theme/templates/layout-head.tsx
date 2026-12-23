// app/layout.tsx: both scripts run before paint. No Google/CDN fonts (see laravel-split-monorepo). suppressHydrationWarning because they change <html>.
import { I18nProvider, langInitScript } from "@/lib/i18n";
import { themeInitScript } from "@/lib/theme";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="bn" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script dangerouslySetInnerHTML={{ __html: langInitScript }} />
      </head>
      <body className="font-sans antialiased">
        <I18nProvider>{children}</I18nProvider>
      </body>
    </html>
  );
}

/* globals.css:
html.i18n-wait body { visibility: hidden; }
@custom-variant dark (&:where(.dark, .dark *));   (Tailwind 4: class-based dark mode)
*/
