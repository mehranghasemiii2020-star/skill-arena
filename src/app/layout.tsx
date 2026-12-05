import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ù…Ù‡Ø§Ø±Øªâ€ŒØ¨Ø§Ù† | Ù¾Ù„ØªÙØ±Ù… Ø§Ø±Ø²ÛŒØ§Ø¨ÛŒ Ù…Ù‡Ø§Ø±Øª Ø§Ø³ØªØ®Ø¯Ø§Ù…ÛŒ",
  description: "Ø³Ù†Ø¬Ø´ Ù…Ù‡Ø§Ø±Øª Ø¹Ù…Ù„ÛŒ Ú©Ø§Ø±Ø¬ÙˆÙ‡Ø§ Ø¨Ø± Ø§Ø³Ø§Ø³ Ú†Ø§Ù„Ø´â€ŒÙ‡Ø§ÛŒ ÙˆØ§Ù‚Ø¹ÛŒ Ùˆ Ù…Ø¹ÛŒØ§Ø±Ù‡Ø§ÛŒ Ù†Ù…Ø±Ù‡â€ŒØ¯Ù‡ÛŒ",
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
