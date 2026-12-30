import type { Metadata } from "next";
import "@fontsource-variable/manrope";
import "@fontsource/cormorant-garamond/600.css";
import "@fontsource/cormorant-garamond/600-italic.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "EDELWEISS New Year Tree",
  description: "Общая новогодняя ёлка EDELWEISS. Выбери ветку и повесь украшение с пожеланием.",
  icons: { icon: "/clover-mark.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ru"><body>{children}</body></html>;
}
