import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { SubpageHero } from "@/components/layout/SubpageHero";
import { getProgramBySlug, getPrograms } from "@/lib/content";
import { CONTACT_MAILTO } from "@/lib/site";
import { Clock, Users, BookOpen, ArrowRight, CheckCircle, ChevronDown } from "lucide-react";

/** 정적 사이트라 프로그램마다 화면을 미리 만들어 둔다 */
export const generateStaticParams = () => getPrograms().map((p) => ({ slug: p.slug }));
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const program = getProgramBySlug((await params).slug);
  return program ? { title: program.title, description: program.subtitle ?? program.description } : {};
}

export default async function ProgramDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const program = getProgramBySlug(slug);
  if (!program) notFound();
  const category = program.category;

  return (
    <>
      <SubpageHero
        title={program.title}
        subtitle={program.subtitle}
        breadcrumb={[
          { label: "교육프로그램", href: "/programs" },
          ...(category ? [{ label: category.name, href: `/programs?category=${category.slug}` }] : []),
          { label: program.title },
        ]}
      />

      <section className="py-16 lg:py-20">
        <div className="container-custom">
          <div className="max-w-4xl mx-auto">
            {program.thumbnail_url && (
              <div className="relative mb-10 aspect-[16/10] overflow-hidden rounded-xl bg-surface">
                <Image src={program.thumbnail_url} alt="" fill className="object-cover" />
              </div>
            )}

            {/* 과정 개요 */}
            <div className="grid sm:grid-cols-3 gap-4 mb-10">
              {program.target_audience && (
                <div className="flex items-center gap-3 bg-surface rounded-xl p-4">
                  <Users size={20} className="text-primary shrink-0" />
                  <div>
                    <p className="text-xs text-text-muted">교육 대상</p>
                    <p className="text-sm font-medium text-text">{program.target_audience}</p>
                  </div>
                </div>
              )}
              {program.duration && (
                <div className="flex items-center gap-3 bg-surface rounded-xl p-4">
                  <Clock size={20} className="text-primary shrink-0" />
                  <div>
                    <p className="text-xs text-text-muted">소요 시간</p>
                    <p className="text-sm font-medium text-text">{program.duration}</p>
                  </div>
                </div>
              )}
              <div className="flex items-center gap-3 bg-surface rounded-xl p-4">
                <BookOpen size={20} className="text-primary shrink-0" />
                <div>
                  <p className="text-xs text-text-muted">교육 방식</p>
                  <p className="text-sm font-medium text-text">대면/비대면</p>
                </div>
              </div>
            </div>

            {/* 과정 설명 */}
            {program.description && (
              <div className="mb-10">
                <h2 className="text-xl font-bold text-text mb-4">과정 개요</h2>
                <p className="text-text-sub leading-relaxed">{program.description}</p>
              </div>
            )}

            {/* 교육 특징 */}
            {program.features && program.features.length > 0 && (
              <div className="mb-10">
                <h2 className="text-xl font-bold text-text mb-4">교육 특징</h2>
                <div className="grid sm:grid-cols-3 gap-4">
                  {program.features.map((f, i) => (
                    <div key={i} className="flex items-start gap-3 bg-accent/5 rounded-xl p-4">
                      <CheckCircle size={18} className="text-accent mt-0.5 shrink-0" />
                      <span className="text-sm text-text">{f}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 커리큘럼 */}
            {program.curriculum && program.curriculum.length > 0 && (
              <div className="mb-10">
                <h2 className="text-xl font-bold text-text mb-4">커리큘럼</h2>
                <div className="space-y-3">
                  {program.curriculum.map((mod, i) => (
                    <div key={i} className="border border-border-light rounded-xl overflow-hidden">
                      <div className="flex items-center justify-between p-4 bg-surface">
                        <div className="flex items-center gap-3">
                          <span className="text-xs font-bold text-accent">{mod.module}</span>
                          <span className="font-medium text-text text-sm">{mod.title}</span>
                        </div>
                        <span className="text-xs text-text-muted">{mod.hours}</span>
                      </div>
                      <div className="p-4 space-y-1.5">
                        {mod.topics.map((topic, j) => (
                          <div key={j} className="flex items-center gap-2 text-sm text-text-sub">
                            <span className="w-1.5 h-1.5 rounded-full bg-primary/30" />
                            {topic}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 기대효과 */}
            {program.learning_outcomes && program.learning_outcomes.length > 0 && (
              <div className="mb-10">
                <h2 className="text-xl font-bold text-text mb-4">기대 효과</h2>
                <ul className="space-y-2">
                  {program.learning_outcomes.map((o, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm text-text-sub">
                      <CheckCircle size={16} className="text-success mt-0.5 shrink-0" />
                      {o}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* CTA */}
            <div className="bg-primary rounded-xl p-8 text-center">
              <h3 className="text-lg font-bold text-white mb-2">이 교육이 필요하신가요?</h3>
              <p className="text-white/60 text-sm mb-5">맞춤 교육 프로그램을 제안해드립니다.</p>
              <a
                href={CONTACT_MAILTO}
                className="inline-flex items-center gap-2 px-6 py-3 bg-white hover:bg-white/90 text-primary font-semibold rounded-lg transition-colors"
              >
                교육 문의하기 <ArrowRight size={16} />
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
