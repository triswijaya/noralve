import CollectionView from "@/components/collection-view";
import { categories, models } from "@/lib/catalog";
import { pageMetadata } from "@/lib/pages";

export const metadata = pageMetadata("/collection");

export default async function Page({ searchParams }: PageProps<"/collection">) {
  const { category, compare } = await searchParams;
  const known = typeof category === "string" && Object.hasOwn(categories, category);
  const chosen = typeof compare === "string" ? compare.split(",") : models;
  return (
    <CollectionView
      initialCategory={known ? category : "all"}
      initialCompare={models.filter((m) => chosen.includes(m))}
    />
  );
}
