import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import {
  Bricolage_Grotesque,
  DM_Sans,
  Fraunces,
  Instrument_Serif,
  Lato,
  Manrope,
  Noto_Sans_Gujarati,
  Playfair_Display,
} from "next/font/google";
import "./globals.css";
import { SupabaseAuthProvider } from "@/components/auth-provider";
import { StudioStoreProvider } from "@/components/studio-store";
import { AppShell } from "@/components/app-shell";

const bricolage = Bricolage_Grotesque({ subsets: ["latin"], weight: ["400", "600", "700"], variable: "--font-bricolage" });
const dmSans = DM_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-dm-sans" });
const instrument = Instrument_Serif({ subsets: ["latin"], weight: ["400"], variable: "--font-instrument" });
const fraunces = Fraunces({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-fraunces" });
const manrope = Manrope({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-manrope" });
const playfair = Playfair_Display({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-playfair" });
const lato = Lato({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-lato" });
const gujarati = Noto_Sans_Gujarati({ subsets: ["gujarati"], weight: ["400", "500", "600", "700"], variable: "--font-gujarati" });

export const metadata: Metadata = {
  title: "Purusharth Studio",
  description: "Private wedding and event photography archives delivered by Purusharth Studio.",
};

export const viewport: Viewport = {
  themeColor: "#8C5851",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const fontVars = [
    bricolage.variable,
    dmSans.variable,
    instrument.variable,
    fraunces.variable,
    manrope.variable,
    playfair.variable,
    lato.variable,
    gujarati.variable,
  ].join(" ");

  return (
    <html lang="en" data-font="bricolage" data-theme="light" className={`${fontVars} h-full`}>
      <body className="min-h-full">
        <SupabaseAuthProvider>
          <StudioStoreProvider>
            <Suspense fallback={<div className="min-h-screen" style={{ backgroundColor: "var(--ps-canvas)" }} />}>
              <AppShell>{children}</AppShell>
            </Suspense>
          </StudioStoreProvider>
        </SupabaseAuthProvider>
      </body>
    </html>
  );
}
