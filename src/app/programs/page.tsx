import { Suspense } from "react";
import { getCategories, getPrograms } from "@/lib/content";
import ProgramsContent from "./ProgramsContent";

export default function ProgramsPage() {
  return (
    <Suspense fallback={<div className="py-20 text-center text-text-muted">로딩 중...</div>}>
      <ProgramsContent categories={getCategories()} programs={getPrograms()} />
    </Suspense>
  );
}
