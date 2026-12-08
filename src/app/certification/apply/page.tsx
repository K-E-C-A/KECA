import { Metadata } from "next";
import { SubpageHero } from "@/components/layout/SubpageHero";
import { Award, ExternalLink } from "lucide-react";
import { CERT_URL, CONTACT_EMAIL, CONTACT_MAILTO } from "@/lib/site";

export const metadata: Metadata = { title: "자격증 신청안내" };

export default function ApplyPage() {
  return (
    <>
      <SubpageHero title="자격증 신청안내" breadcrumb={[{ label: "자격소개", href: "/certification" }, { label: "신청안내" }]} />
      <section className="py-16 lg:py-20">
        <div className="container-custom max-w-3xl">
          <div className="space-y-8">
            <div>
              <h2 className="text-xl font-bold text-text mb-4">신청 절차</h2>
              <div className="flex flex-col sm:flex-row gap-4">
                {["1. 온라인 접수", "2. 서류 확인", "3. 시험 응시", "4. 자격증 발급"].map((step, i) => (
                  <div key={i} className="flex-1 bg-surface rounded-xl p-4 text-center">
                    <p className="text-sm font-medium text-primary">{step}</p>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h2 className="text-xl font-bold text-text mb-4">응시 자격</h2>
              <ul className="space-y-2 text-sm text-text-sub">
                <li className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-accent mt-1.5 shrink-0" />학력, 연령, 경력 제한 없음</li>
                <li className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-accent mt-1.5 shrink-0" />KECA 자격 과정 수료자 또는 동등 학력 인정자</li>
              </ul>
            </div>
            <div>
              <h2 className="text-xl font-bold text-text mb-4">응시료</h2>
              <div className="grid sm:grid-cols-2 gap-4 mb-4">
                <div className="bg-surface rounded-xl p-5">
                  <p className="text-xs text-text-muted">온라인시험수강료</p>
                  <p className="text-lg font-bold text-text">70,000원</p>
                </div>
                <div className="bg-surface rounded-xl p-5">
                  <p className="text-xs text-text-muted">시험학습교재</p>
                  <p className="text-lg font-bold text-text">30,000원</p>
                </div>
              </div>
              <div className="bg-primary/5 border border-primary/10 rounded-xl p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs text-text-muted">합계</p>
                  <p className="text-xl font-bold text-primary">100,000원</p>
                </div>
                <p className="text-xs text-text-muted">카드결제 가능</p>
              </div>
            </div>
            <div className="bg-primary/5 border border-primary/10 rounded-xl p-6">
              <p className="text-sm text-text-sub">자격증 신청 및 문의는 <a href={CONTACT_MAILTO} className="font-semibold text-text underline">{CONTACT_EMAIL}</a>로 연락주시기 바랍니다.</p>
            </div>

            {/* 자격증 발급: 별도 사이트(cert.keca.ai.kr)에서 한다 */}
            <div className="text-center pt-2">
              <a
                href={CERT_URL}
                className="inline-flex items-center gap-2 px-8 py-4 bg-amber-500 hover:bg-amber-600 text-white font-semibold rounded-lg transition-colors text-base"
              >
                <Award size={20} />
                자격증 발급받기
                <ExternalLink size={16} />
              </a>
              <p className="text-xs text-text-muted mt-3">* 자격을 취득한 분은 자격증 발급 사이트에서 이메일 인증 후 발급을 요청할 수 있습니다.</p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
