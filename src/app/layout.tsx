import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "마주",
  description: "누구나 볼 수 있지만, 마주하려면 시간이 걸리는 사진 공간.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-paper font-sans text-ink">
        {children}
      </body>
    </html>
  );
}
