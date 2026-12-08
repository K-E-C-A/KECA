// 화면이 쓰는 콘텐츠 조회. 지금은 src/data 의 정적 데이터를 돌려준다.
// 나중에 DB 를 붙이면 이 파일만 바꾸면 된다 (Documents/02-다시-넣을-때-설계.md).
import { categories, programs } from "@/data/programs";
import type { Category, Program } from "@/types";

export type ProgramWithCategory = Program & { category?: Category };

const withCategory = (p: Program): ProgramWithCategory => ({
  ...p,
  category: categories.find((c) => c.id === p.category_id),
});

const published = () => programs.filter((p) => p.status === "published").sort((a, b) => a.sort_order - b.sort_order);

export const getCategories = (): Category[] =>
  categories.filter((c) => c.is_active).sort((a, b) => a.sort_order - b.sort_order);

export const getPrograms = (options?: { programType?: string; featured?: boolean; limit?: number }): ProgramWithCategory[] => {
  let list = published();
  if (options?.programType) list = list.filter((p) => p.program_type === options.programType);
  if (options?.featured) list = list.filter((p) => p.is_featured);
  return list.slice(0, options?.limit ?? list.length).map(withCategory);
};

export const getProgramBySlug = (slug: string): ProgramWithCategory | null => {
  const p = published().find((x) => x.slug === slug);
  return p ? withCategory(p) : null;
};
