import { Header } from "./Header";
import { Footer } from "./Footer";
import { QuickMenu } from "./QuickMenu";

export function ConditionalLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main id="main-content" className="min-h-screen">{children}</main>
      <Footer />
      <QuickMenu />
    </>
  );
}
