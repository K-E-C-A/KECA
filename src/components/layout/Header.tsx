"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect, useRef, useCallback } from "react";
import { Menu, X, ChevronDown } from "lucide-react";
import { mainNavigation } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import { MobileNav } from "./MobileNav";
import { CERT_URL } from "@/lib/site";

export function Header() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const leaveTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isHome = pathname === "/";

  const handleMenuEnter = useCallback((label: string) => {
    if (leaveTimeout.current) { clearTimeout(leaveTimeout.current); leaveTimeout.current = null; }
    setActiveMenu(label);
  }, []);

  const handleMenuLeave = useCallback(() => {
    leaveTimeout.current = setTimeout(() => setActiveMenu(null), 150);
  }, []);

  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          setScrolled(window.scrollY > 10);
          ticking = false;
        });
        ticking = true;
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setActiveMenu(null);
  }, [pathname]);

  // 홈페이지 + 스크롤 전: 투명 배경 + 흰색 텍스트
  // 홈페이지 + 스크롤 후: 흰색 배경 + 다크 텍스트
  // 서브페이지: 항상 흰색 배경 + 다크 텍스트
  const isTransparent = isHome && !scrolled;

  return (
    <>
      <header
        className={cn(
          "fixed top-0 left-0 right-0 z-50 transition-all duration-300",
          isTransparent
            ? "bg-transparent"
            : "header-glass shadow-md"
        )}
      >
        <div className="container-custom">
          <div className={cn("flex items-center justify-between transition-all duration-300", scrolled && !isTransparent ? "h-16" : "h-20")}>
            {/* 로고 */}
            <Link href="/" className="flex items-center gap-3">
              <span className={cn(
                "font-extrabold tracking-tight transition-all duration-300",
                scrolled && !isTransparent ? "text-xl" : "text-2xl",
                isTransparent ? "text-white" : "text-primary"
              )}>
                KECA
              </span>
              <span className={cn(
                "hidden sm:block text-[10px] leading-tight border-l pl-3 transition-colors duration-300",
                isTransparent ? "text-white/60 border-white/20" : "text-text-muted border-border"
              )}>
                한국교육컨설팅협회
              </span>
            </Link>

            {/* 데스크톱 네비게이션 */}
            <nav className="hidden lg:flex items-center gap-1" aria-label="메인 메뉴">
              {mainNavigation.map((item) => (
                <div
                  key={item.href}
                  className="relative"
                  onMouseEnter={() => handleMenuEnter(item.label)}
                  onMouseLeave={handleMenuLeave}
                >
                  <Link
                    href={item.href}
                    className={cn(
                      "flex items-center gap-1 px-4 py-2 text-sm font-medium tracking-tight transition-colors duration-300",
                      isTransparent
                        ? pathname.startsWith(item.href)
                          ? "text-white"
                          : "text-white/80 hover:text-white"
                        : pathname.startsWith(item.href)
                          ? "text-primary"
                          : "text-text-sub hover:text-primary"
                    )}
                  >
                    {item.label}
                    {item.children && <ChevronDown size={12} className="opacity-50" />}
                  </Link>

                  {/* 드롭다운 */}
                  {item.children && (
                    <div className={cn(
                      "absolute top-full left-1/2 -translate-x-1/2 pt-2 min-w-[220px] z-50 transition-all duration-200 ease-out",
                      activeMenu === item.label
                        ? "opacity-100 visible translate-y-0 pointer-events-auto"
                        : "opacity-0 invisible -translate-y-1 pointer-events-none"
                    )}>
                      <div className="bg-white rounded-lg shadow-lg border border-border-light py-2">
                        {item.children.map((child) => (
                          <Link
                            key={child.href}
                            href={child.href}
                            className={cn(
                              "block px-5 py-2.5 text-sm transition-colors",
                              pathname === child.href
                                ? "text-primary bg-surface font-medium"
                                : "text-text-sub hover:text-primary hover:bg-surface"
                            )}
                          >
                            {child.label}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </nav>

            {/* 우측: 자격증 발급 링크 + 모바일 버튼 */}
            <div className="flex items-center gap-4">
              <div className={cn(
                "hidden lg:flex items-center gap-3 text-xs transition-colors duration-300",
                isTransparent ? "text-white/70" : "text-text-sub"
              )}>
                <a
                  href={CERT_URL}
                  className={cn(
                    "px-4 py-2 rounded-full border font-medium transition-colors",
                    isTransparent ? "border-white/30 text-white hover:bg-white/10" : "border-primary/20 text-primary hover:bg-primary/5"
                  )}
                >
                  자격증 발급
                </a>
              </div>

              <button
                onClick={() => setMobileOpen(!mobileOpen)}
                className={cn(
                  "lg:hidden p-2 transition-colors",
                  isTransparent ? "text-white" : "text-text hover:text-primary"
                )}
                aria-label="메뉴"
              >
                {mobileOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* 모바일 네비게이션 */}
      <MobileNav open={mobileOpen} onClose={() => setMobileOpen(false)} />

      {/* 헤더 높이 spacer — 홈은 히어로가 -mt-20으로 겹치므로 불필요 */}
      {!isHome && <div className="h-20" />}
    </>
  );
}
