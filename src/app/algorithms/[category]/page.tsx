import type { Metadata } from "next";
import { seo } from "@/data/seo";
import { notFound } from "next/navigation";
import { CATEGORIES, CATEGORY_IDS } from "@/algorithms/catalog";
import { ExplorerPage } from "@/components/explorer/explorer-page";

export const dynamicParams = false;
export const generateStaticParams = () => CATEGORY_IDS.map((category) => ({ category }));

const find = (slug: string) => CATEGORY_IDS.find((id) => id === slug);

export async function generateMetadata({
  params,
}: PageProps<"/algorithms/[category]">): Promise<Metadata> {
  const category = find((await params).category);
  return category
    ? {
        title: CATEGORIES[category].name,
        description: CATEGORIES[category].description,
        ...seo(`/algorithms/${category}`),
      }
    : {};
}

export default async function CategoryPage({ params }: PageProps<"/algorithms/[category]">) {
  const category = find((await params).category);
  if (!category) notFound();
  return <ExplorerPage category={category} />;
}
