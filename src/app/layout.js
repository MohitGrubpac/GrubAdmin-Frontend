import "./globals.css";
import ClientLayout from "@/components/layout/ClientLayout";
import ToastProvider from "@/components/ui/ToastProvider";
// import MobileNotSupported from "@/components/ui/MobileNotSupported";

export const metadata = {
  title: "GrubPac",
  description: "GrubPac",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        {/* <MobileNotSupported /> */}
        <ToastProvider />
        <ClientLayout>{children}</ClientLayout>
      </body>
    </html>
  );
}