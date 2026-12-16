import type { Metadata } from "next";
import "./globals.css";
import { Toaster as SonnerToaster } from "@/components/ui/sonner";

export const metadata: Metadata = {
  title: "Mobile Shop ERP",
  description: "Complete Mobile Shop ERP/POS - Website and Desktop with Firebase sync",
  icons: {
    icon: "/logo.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased bg-slate-50 text-slate-900">
        {children}
        <SonnerToaster position="top-right" richColors />
      </body>
    </html>
  );
}
