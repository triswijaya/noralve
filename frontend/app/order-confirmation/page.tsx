import Receipt from "@/components/receipt";
import { pageMetadata } from "@/lib/pages";

export const metadata = pageMetadata("/order-confirmation");

export default async function Page({ searchParams }: PageProps<"/order-confirmation">) {
  const { order } = await searchParams;
  return <Receipt order={typeof order === "string" ? order : undefined} />;
}
