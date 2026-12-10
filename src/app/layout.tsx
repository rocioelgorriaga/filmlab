import type { Metadata } from "next";
import "./globals.css";
import { MockDataNotice } from "@/components/MockDataNotice";

export const metadata: Metadata = {
  title: "Cine Data Lab",
  description:
    "Explore cinema by its visual structure: compare films by color, light and shot rhythm.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <MockDataNotice />
        {children}
      </body>
    </html>
  );
}
