import "./globals.css";

export const metadata = {
  title: "Fapshi Test App",
  description: "Simple Fapshi sandbox/live payment test app",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
