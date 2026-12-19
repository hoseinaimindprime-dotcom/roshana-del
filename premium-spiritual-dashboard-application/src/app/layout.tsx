import "@fontsource-variable/vazirmatn";
import "@fontsource/amiri/arabic-400.css";
import "./globals.css";
export const metadata = {
  title: "روشنای دل | همراه من در مسیر بندگی",
  description: "برنامه عبادی شخصی، ذکرشمار و دفترچه روزانه",
  manifest: "/manifest.json",
  icons: { icon: "/mark.svg" },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fa" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
