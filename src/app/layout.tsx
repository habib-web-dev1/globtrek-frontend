import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/common/Navbar";
import Footer from "@/components/common/Footer";

export const metadata: Metadata = {
  title: "GlobeTrek AI | Explore the World with AI",
  description: "Your comprehensive AI-driven Travel & Booking Platform",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800;900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <a
          href="#main-content"
          className="fixed top-2 left-2 z-[201] -translate-y-[150%] rounded-xl bg-white px-5 py-3 font-bold text-blue-700 shadow-lg focus:translate-y-0"
        >
          Skip to content
        </a>
        <Navbar />
        <main
          id="main-content"
          tabIndex={-1}
          className="min-h-screen outline-none"
        >
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
