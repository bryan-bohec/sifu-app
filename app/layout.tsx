import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { Atkinson_Hyperlegible, Source_Serif_4 } from "next/font/google";
import "./globals.css";
import { SessionProvider } from "@/lib/session";
import { SlidesProvider } from "@/components/Slides";
import { TopBar } from "@/components/ui";

// Interface text: a typeface drawn for legibility. Debate questions and sides: a book serif.
// The original Atkinson Hyperlegible (not "Next"): Next.js has its size metrics, so it builds a
// size-matched fallback and the text does not jump while the font loads. It ships 400 and 700.
const sans = Atkinson_Hyperlegible({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "700"],
  style: ["normal", "italic"],
});
const serif = Source_Serif_4({ variable: "--font-serif", subsets: ["latin"], axes: ["opsz"] });

export const metadata: Metadata = {
  title: "SIFU: learn by debating",
  description: "Defend a position from your course material against AI debaters, then reflect on what to revise.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // Font variables go on <html> so the :root tokens in globals.css can use them.
    <html lang="en" className={`${sans.variable} ${serif.variable}`}>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <SessionProvider>
          <SlidesProvider>
            <TopBar />
            {children}
          </SlidesProvider>
        </SessionProvider>
        <Analytics />
      </body>
    </html>
  );
}
