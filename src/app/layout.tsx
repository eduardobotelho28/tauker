import type { Metadata, Viewport } from "next";
import { Fredoka, Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const fredoka = Fredoka({ subsets: ["latin"], variable: "--font-fredoka", display: "swap" });

export const metadata: Metadata = {
  title: "Tauker · Sua prática diária de inglês",
  description:
    "Treine conversação em inglês com IA: uma conversa curta por dia, com nota e feedback em português.",
};

// Must match --bg in globals.css.
export const viewport: Viewport = {
  themeColor: "#1c1b1f",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${inter.variable} ${fredoka.variable}`}>
      <body>{children}</body>
    </html>
  );
}
