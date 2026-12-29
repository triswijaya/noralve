import type { Metadata } from "next";
import { ProductForm, StockForm } from "@/components/admin-forms";
import { adminGet, getAdmin } from "@/lib/admin";
import { money } from "@/lib/catalog";

export const metadata: Metadata = { title: "Products" };

type Product = {
  slug: string;
  name: string;
  priceIdr: number;
  active: boolean;
  variants: { sku: string; finishName: string; stock: number }[];
};

export default async function Page() {
  const [{ role }, { products }] = await Promise.all([
    getAdmin(),
    adminGet<{ products: Product[] }>("/products"),
  ]);
  const owner = role === "owner";
  return (
    <>
      <h1>Products</h1>
      {!owner && <p>Only an owner can change prices and stock.</p>}
      {products.map((p) => (
        <section className="product" key={p.slug}>
          <h2>{p.name}</h2>
          {owner ? (
            <ProductForm slug={p.slug} priceIdr={p.priceIdr} active={p.active} />
          ) : (
            <p>
              {money(p.priceIdr)}, {p.active ? "for sale" : "not for sale"}
            </p>
          )}
          {p.variants.map((v) => (
            <div className="variant" key={v.sku}>
              <p>
                {v.finishName}
                <small>{v.sku}</small>
              </p>
              <p role="status">{v.stock} in stock</p>
              {owner && (
                // The key empties the form after the stock has changed.
                <StockForm key={v.stock} sku={v.sku} name={p.name + " in " + v.finishName} />
              )}
            </div>
          ))}
        </section>
      ))}
    </>
  );
}
