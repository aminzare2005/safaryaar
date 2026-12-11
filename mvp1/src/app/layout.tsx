import type { Metadata } from "next";
import { Estedad } from "next/font/google";
import "./globals.css";

const estedad = Estedad({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-estedad",
  display: "swap",
});

export const metadata: Metadata = {
  title: "سفریار | جستجوی هوشمند تورهای مسافرتی",
  description:
    "نیاز سفر خود را به زبان ساده بنویسید؛ بهترین تورهای خاص و لوکس را از میان صدها برنامه سفر واقعی مقایسه و انتخاب کنید.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fa" dir="rtl" className={`${estedad.variable} h-full antialiased`}>
      <body className={`${estedad.className} min-h-full bg-background text-foreground font-sans`}>
        {children}
      </body>
    </html>
  );
}
