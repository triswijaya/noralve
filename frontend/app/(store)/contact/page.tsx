import Photo from "@/components/photo";
import { Link } from "@/components/ui";
import { pageMetadata } from "@/lib/pages";

export const metadata = pageMetadata("/contact");

export default function Page() {
  return (
    <section className="split wrap block contact">
      <Photo name="scenes/garden" early alt="A garden beyond a walnut window sill" />
      <div>
        <h1>Contact</h1>
        <p>
          Noralve is a fictional brand, so there is no customer service. For questions about the
          project, contact its maker, Tristanto Wijaya.
        </p>
        <Link href="https://tristantowijaya.com">tristantowijaya.com</Link>
      </div>
    </section>
  );
}
