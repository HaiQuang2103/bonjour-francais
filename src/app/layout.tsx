import "./style.css"
import "./activities.css"
export const metadata = {
  title: "Bonjour Français · Học tiếng Pháp",
  description: "Tự học tiếng Pháp từ A0 đến B1 dành cho người Việt",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/cat.svg" },
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  )
}
