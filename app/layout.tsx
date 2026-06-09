import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DocVault",
  description: "A personal document management app",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20,400,0,0"
        />
      </head>
      <body className="h-full bg-white text-gray-900">{children}</body>
    </html>
  );
}
