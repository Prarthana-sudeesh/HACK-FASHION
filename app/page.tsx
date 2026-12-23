import { Cormorant_Garamond, Libre_Caslon_Display } from "next/font/google";
import { StoryHome } from "@/components/StoryHome";

// The home story uses the same storybook type as the colour consultation.
const couture = Cormorant_Garamond({ subsets: ["latin"], weight: ["300", "400", "500"], style: ["normal", "italic"], variable: "--font-couture", display: "swap" });
const caslon = Libre_Caslon_Display({ subsets: ["latin"], weight: "400", variable: "--font-caslon", display: "swap" });

export default function Home() {
  return (
    <div className={`story-root ${couture.variable} ${caslon.variable}`}>
      <StoryHome />
    </div>
  );
}
