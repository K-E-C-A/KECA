import { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { SubpageHero } from "@/components/layout/SubpageHero";
import { getProgramBySlug, getPrograms } from "@/lib/content";
import { Award, GraduationCap, RefreshCw } from "lucide-react";

export const metadata: Metadata = { title: "전문가과정" };

export default function ExpertPage() {
  const expertPrograms = getPrograms({ programType: "expert" });

  // 강사양성 과정 vs 보수교육 분리 (slug 기반)
  const continuingEduSlugs = ["annual-continuing-education", "competency-workshop"];
  const trainingPrograms = expertPrograms.filter((p) => !continuingEduSlugs.includes(p.slug));
  const continuingPrograms = expertPrograms.filter((p) => continuingEduSlugs.includes(p.slug));

  // 자격증 과정: 인공지능(AI)교육전문가만 표시 (고정 항목, /certification 링크)
  const certFixed = [
    {
      id: "cert-ai",
      slug: "__certification__",
      title: "인공지능(AI)교육전문가",
      subtitle: "생성형 AI 기반 업무 자동화 설계, 교육 콘텐츠 제작, 데이터 분석 및 AI 활용 교육과정 기획·지도",
      thumbnail_url: getProgramBySlug("ai-edu-expert")?.thumbnail_url,
    },
  ];

  const groups = [
    { type: "자격증 과정", icon: Award, programs: certFixed },
    { type: "강사양성 과정", icon: GraduationCap, programs: trainingPrograms },
    { type: "보수교육", icon: RefreshCw, programs: continuingPrograms },
  ];

  return (
    <>
      <SubpageHero
        title="전문가과정"
        subtitle="자격증, 강사양성, 보수교육 과정을 운영합니다"
        breadcrumb={[{ label: "전문가과정" }]}
      />
      <section className="py-16 lg:py-20">
        <div className="container-custom">
          <div className="space-y-12">
            {groups.map((group) => {
              const Icon = group.icon;
              return (
                <div key={group.type}>
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
                      <Icon size={20} className="text-accent" />
                    </div>
                    <h2 className="text-xl font-bold text-text">{group.type}</h2>
                  </div>
                  {group.programs.length > 0 ? (
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {group.programs.map((prog) => (
                        <Link key={prog.id} href={prog.slug === "__certification__" ? "/certification" : `/programs/${prog.slug}`} className="group overflow-hidden rounded-xl border border-border-light bg-white card-hover">
                          {prog.thumbnail_url && (
                            <div className="relative aspect-[16/10] overflow-hidden bg-surface">
                              <Image src={prog.thumbnail_url} alt="" fill className="object-cover group-hover:scale-105 transition-transform duration-300" />
                            </div>
                          )}
                          <div className="p-5">
                            <h3 className="text-base font-semibold text-text group-hover:text-primary transition-colors mb-1">{prog.title}</h3>
                            <p className="text-sm text-text-sub">{prog.subtitle || ("description" in prog ? (prog as { description?: string }).description?.slice(0, 50) : "")}</p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-text-muted py-4">등록된 과정이 없습니다.</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
