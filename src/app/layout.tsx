import type { Metadata } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-cormorant",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "The Solenne — Brickell Bay · Miami",
  description:
    "An ultra-luxury waterfront residential tower in Brickell Bay, Miami. Explore residences from twilight exterior to isometric floor plans and private interior rooms.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${inter.variable} dark`}
    >
      <body className="font-sans bg-[#070A10] text-[#F5F3EF] antialiased selection:bg-[#D4AF6A]/30 selection:text-[#F5F3EF]">
        {children}
      </body>
    </html>
  );
}
