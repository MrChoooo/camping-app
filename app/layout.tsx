import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import PullToRefreshWrapper from "../components/PullToRefreshWrapper";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "캠핑 앱",
  description: "모바일 캠핑 앱 UI",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <body className={inter.className}>
        <PullToRefreshWrapper>
          {children}
        </PullToRefreshWrapper>
      </body>
    </html>
  );
}
