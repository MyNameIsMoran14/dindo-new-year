import type { Metadata } from "next";
import "@fontsource-variable/manrope";
import "@fontsource/barlow-condensed/latin-800.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Out of Harms Way New Year Tree",
  description: "Общая новогодняя ёлка Out of Harms Way. Выбери ветку и повесь шарик с пожеланием.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ru"><body>{children}</body></html>;
}
