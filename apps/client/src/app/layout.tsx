import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CBA Decision Support",
  description:
    "Intern-vs-AI cost-benefit decision support. Advisory only; human review required.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
