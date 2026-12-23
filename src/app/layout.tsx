import type { Metadata, Viewport } from "next";
import { Inter, Instrument_Serif, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { OfflineBanner, RegisterSW } from "@/components/pwa";
import { TableLabels } from "@/components/table-labels";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const instrument = Instrument_Serif({ variable: "--font-instrument", subsets: ["latin"], weight: "400", style: ["normal", "italic"] });
const jetbrains = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "CodeSprint Labs · Learning Hub", template: "%s · CodeSprint Labs" },
  description: "Workshops, FDPs and courses by CodeSprint Labs: resources, quizzes and certificates in one place.",
  applicationName: "CodeSprint Labs",
  appleWebApp: { capable: true, title: "CodeSprint", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f4f2eb",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${instrument.variable} ${jetbrains.variable} h-full`}>
      <body className="flex min-h-full flex-col">
        {children}
        <OfflineBanner />
        <RegisterSW />
        <TableLabels />
      </body>
    </html>
  );
}
