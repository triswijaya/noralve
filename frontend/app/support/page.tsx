import { catalog, guide, models } from "@/lib/catalog";
import { care } from "@/lib/care";
import { pageMetadata } from "@/lib/pages";
import { base, frame } from "@/lib/photos";
import Photo from "@/components/photo";
import SearchButton from "@/components/search-button";
import { FAQ, Link } from "@/components/ui";

export const metadata = pageMetadata("/support");

export default function Support() {
  return (
    <div className="wrap">
      <section className="split block story">
        <div>
          <p className="eyebrow">Support</p>
          <h1>Help for your object.</h1>
          <SearchButton>Search guides</SearchButton>
        </div>
        <div className="guides">
          {models.map((m) => (
            <Link className="choice" key={m} href={guide(m)}>
              <Photo name={frame(base(m))} size="140px" early alt="" />
              <span>
                {catalog[m].name}
                <small>Product guide</small>
              </span>
            </Link>
          ))}
        </div>
      </section>
      <section className="split block ruled story" id="connections">
        <h2>Placing and connecting</h2>
        <div>
          <p>
            Start with the surface and the seat. A shelf supports Ledge, a small table puts Fold
            within reach, and two clear positions facing one seat give Span its stereo arrangement.
          </p>
          <p>
            Each guide identifies the proposed inputs on the back of the object. For a television,
            look for HDMI eARC on the primary Span cabinet.
          </p>
          <Link href="/listening-room">Plan your room</Link>
        </div>
      </section>
      <section className="split block ruled story" id="care">
        <h2>Looking after the finish</h2>
        <div>
          <p>{care}</p>
          <Link href="/materials">Explore the materials</Link>
        </div>
      </section>
      <section className="split block ruled story" id="faq">
        <div>
          <h2>Common questions</h2>
          <Link href="/contact">Contact</Link>
        </div>
        <FAQ
          rows={[
            [
              "Which model fits my space?",
              <>
                Fold travels between surfaces, Ledge stays on a sideboard and Span faces a fixed
                listening seat. <Link href="/collection#compare">Compare models</Link>
              </>,
            ],
            [
              "Can I choose any finish?",
              "Both finishes are visible on each object. A finish that is sold out stays visible, but cannot be added to the bag.",
            ],
            [
              "Can I connect a TV?",
              "Only Span proposes HDMI eARC on the primary cabinet. The concept requires a compatible television and a wired link to the partner cabinet.",
            ],
            [
              "How is a room recommendation made?",
              "The guide uses your seat distance, available space, budget and listening preference. It cannot assess reflections or predict sound quality.",
            ],
            [
              "What happens after checkout?",
              "You get a page with a secret link that shows your order. The items are held for 30 minutes while you pay. The payment is simulated, so no money changes hands and nothing is shipped.",
            ],
            [
              "Where are my choices stored?",
              <>
                Your browser keeps your bag, preferred finishes, saved room and links to your last
                ten orders. The store keeps the orders. <Link href="/privacy">Manage data</Link>
              </>,
            ],
          ]}
        />
      </section>
    </div>
  );
}
