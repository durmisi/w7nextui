import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "w7nextui Headless CMS",
  description: "Next.js frontend for WordPress headless CMS with GraphQL",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
