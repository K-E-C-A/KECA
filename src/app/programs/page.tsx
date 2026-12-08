import { Suspense } from "react";
import { SubpageHero } from "@/components/layout/SubpageHero";
import { getCategories, getPrograms } from "@/lib/content";
import ProgramsContent from "./ProgramsContent";

export default function ProgramsPage() {
  return (
    <>
      <SubpageHero
        title="교육프로그램"
        subtitle="AI·에듀테크부터 법정의무교육까지 다양한 교육과정을 제공합니다"
        breadcrumb={[{ label: "교육프로그램" }]}
        image={{
          src: "/images/programs/edutech-instructor-cert.webp",
          alt: "태블릿을 들고 수강생에게 설명하는 강사",
        }}
      />
      <Suspense fallback={<div className="py-20 text-center text-text-muted">로딩 중...</div>}>
        <ProgramsContent categories={getCategories()} programs={getPrograms()} />
      </Suspense>
    </>
  );
}
