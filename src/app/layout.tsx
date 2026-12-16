import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "مهارت‌بان | پلتفرم ارزیابی مهارت استخدامی",
  description: "سنجش مهارت عملی کارجویان بر اساس چالش‌های واقعی و معیارهای نمره‌دهی",
  other: {
    enamad: "12050404",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fa" dir="rtl">
      <body className="antialiased bg-slate-50 text-slate-900">
        {children}
      </body>
    </html>
  );
}