import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Secure Video Stream Hub",
  description: "Enterprise grade secure YouTube player white-label integration.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased min-h-screen flex flex-col justify-between">
        {children}
      </body>
    </html>
  );
}
