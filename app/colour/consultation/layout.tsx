import type { Metadata } from "next";
import { Cormorant_Garamond, Libre_Caslon_Display } from "next/font/google";
import type { ReactNode } from "react";
import "./consultation.css";

const couture = Cormorant_Garamond({ subsets: ["latin"], weight: ["300", "400", "500"], style: ["normal", "italic"], variable: "--font-couture", display: "swap" });

const caslon = Libre_Caslon_Display({ subsets: ["latin"], weight: "400", variable: "--font-caslon", display: "swap" });

export const metadata: Metadata = {
  title: "Personal colour consultation · FitCheck Studio",
  description: "Find your 12-season colour palette, drape it, shop it and try it on.",
};

export default function ConsultationLayout({ children }: { children: ReactNode }) {
  return <div className={`pc-root ${couture.variable} ${caslon.variable}`}>{children}</div>;
}
