import Image from "next/image";
import Link from "next/link";

interface SubpageHeroProps {
  title: string;
  subtitle?: string;
  breadcrumb?: { label: string; href?: string }[];
  image?: { src: string; alt: string };
}

export function SubpageHero({ title, subtitle, breadcrumb, image }: SubpageHeroProps) {
  return (
    <section className={image ? "subpage-hero max-sm:py-10!" : "subpage-hero"}>
      <div className={image
        ? "container-custom relative z-10 grid items-center gap-6 md:grid-cols-2 lg:gap-12"
        : "container-custom relative z-10"}>
        <div>
          {/* 브레드크럼 — "/" 구분자 */}
          {breadcrumb && (
            <nav aria-label="현재 위치" className="mb-6 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs tracking-wide text-white/70">
              <Link href="/" className="hover:text-white/80 transition-colors">
                홈
              </Link>
              {breadcrumb.map((item, idx) => (
                <span key={idx} className="flex max-w-full items-center gap-2 break-keep wrap-anywhere">
                  <span aria-hidden="true">/</span>
                  {item.href ? (
                    <Link href={item.href} className="hover:text-white/80 transition-colors">
                      {item.label}
                    </Link>
                  ) : (
                    <span className="text-white/80">{item.label}</span>
                  )}
                </span>
              ))}
            </nav>
          )}

          <h1 className="text-4xl lg:text-5xl font-bold tracking-tight">{title}</h1>
          {subtitle && (
            <p className="mt-3 text-base lg:text-lg text-white/60 max-w-2xl font-light">
              {subtitle}
            </p>
          )}
        </div>
        {image && (
          <div className="relative aspect-video max-h-72 w-full overflow-hidden rounded-xl">
            <Image src={image.src} alt={image.alt} fill loading="eager" fetchPriority="high" className="object-cover" />
          </div>
        )}
      </div>
    </section>
  );
}
