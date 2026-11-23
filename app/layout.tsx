import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { SessionProvider } from "@/lib/session";
import { SlidesProvider } from "@/components/Slides";
import { TopBar } from "@/components/ui";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "SIFU — Learn by debating",
  description: "Defend a position from your course material against two AI peers, then reflect on what to revise.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={inter.variable}>
        <SessionProvider>
          <SlidesProvider>
            <TopBar />
            {children}
          </SlidesProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
