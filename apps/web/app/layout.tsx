import type { Metadata } from "next";
import "./styles.css";
export const metadata: Metadata = {
  title: "InsureCore | Insurance operations",
  description: "Synthetic insurance learning platform",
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
