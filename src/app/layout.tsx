import type { Metadata } from "next";
import type { ReactNode } from "react";
import { brand } from "@/brand/config";
import { getTheme } from "@/components/theme/server";
import { ToastProvider } from "@/components/ui/Toast";
import "./globals.css";

export const metadata: Metadata = {
  title: `${brand.productName} · ${brand.companyName} (demo)`,
  description: `Prototype KYC case review workspace for ${brand.companyName}, with fictional data.`,
  icons: { icon: { url: brand.assets.favicon, type: "image/svg+xml" } },
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const theme = await getTheme();
  return (
    <html lang="en" className={theme === "dark" ? "dark" : undefined} style={{ colorScheme: theme }}>
      <body>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
