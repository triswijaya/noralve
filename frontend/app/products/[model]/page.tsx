import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProductView from "@/components/product-view";
import { isModel, views, type View } from "@/lib/catalog";
import { pageMetadata } from "@/lib/pages";

type Props = PageProps<"/products/[model]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { model } = await params;
  return isModel(model) ? pageMetadata("/products/" + model) : {};
}

export default async function Page({ params, searchParams }: Props) {
  const { model } = await params;
  if (!isModel(model)) notFound();
  const { finish, view } = await searchParams;
  const requested = typeof finish === "string" ? finish : undefined;
  const initialView = views.includes(view as View) ? (view as View) : "hero";
  return (
    <ProductView
      key={[model, requested, initialView].join()}
      m={model}
      requested={requested}
      initialView={initialView}
    />
  );
}
