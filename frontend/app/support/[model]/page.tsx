import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { catalog, guide, intent, isModel, models, product, room, type Model } from "@/lib/catalog";
import { care } from "@/lib/care";
import { pageMetadata } from "@/lib/pages";
import { base, frame } from "@/lib/photos";
import Photo from "@/components/photo";
import { GuidePlan } from "@/components/room-plan";
import { Link } from "@/components/ui";

type Props = { params: Promise<{ model: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => models.map((model) => ({ model }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return pageMetadata("/support/" + (await params).model);
}

export default async function GuidePage({ params }: Props) {
  const { model } = await params;
  if (!isModel(model)) notFound();
  return <Guide m={model} />;
}

const detail = {
  ledge: [
    "Look along the upper bevel for three recessed controls above the timber grille.",
    "AC power and Ethernet",
    "The proposed Ethernet connection sits alongside wireless options for a fixed installation.",
  ],
  fold: [
    "The recessed control row sits across the small ceramic top, within reach on a bedside table.",
    "USB-C power",
    "USB-C is proposed for charging. Bluetooth is the intended audio input.",
  ],
  span: [
    "The control study shows the top edge of the pair. Use the primary cabinet as the reference for the proposed shared controls.",
    "HDMI eARC and pair link",
    "The television must support HDMI eARC. The primary cabinet would take the TV connection and link to its partner by wire. Each cabinet needs its own power.",
  ],
};
function Guide({ m }: { m: Model }) {
  const p = catalog[m],
    f = base(m);
  return (
    <div className="wrap">
      <section className="guide-title split block">
        <div>
          <Link className="quiet" href="/support">
            Product guides
          </Link>
          <h1>{p.name} guide</h1>
          <p>{p.summary}</p>
          <Link href={product(m)}>Explore {p.name}</Link>
        </div>
        <Photo name={frame(f, "front")} size="42vw" early alt={p.alt} />
      </section>
      <nav className="anchors" aria-label="Guide sections">
        {["Placement", "Controls", "Connections", "Care", "About this concept"].map((x, i) => (
          <Link
            className=""
            key={x}
            href={guide(m) + "#" + (i === 4 ? "concept" : x.toLowerCase())}
          >
            {x}
          </Link>
        ))}
      </nav>
      <section className="split block ruled" id="placement">
        <div>
          <h2>Placement</h2>
          <p>{p.placement}</p>
          <Link href={room(intent[m])}>Plan your room</Link>
        </div>
        <GuidePlan m={m} />
      </section>
      <section className="split block ruled" id="controls">
        <Photo name={frame(f, "controls")} alt={p.name + " control row"} size="52vw" />
        <div>
          <h2>Controls</h2>
          <p>{detail[m][0]}</p>
          <Link href={product(m, f.id, "controls")}>Inspect controls</Link>
        </div>
      </section>
      <section className="split block ruled" id="connections">
        <div>
          <h2>Connections</h2>
          <p>{detail[m][2]}</p>
          <p>Proposed inputs &nbsp; / &nbsp; {p.input}.</p>
          <Link href={product(m, f.id, "rear")}>Inspect rear</Link>
        </div>
        <figure>
          <Photo name={frame(f, "rear")} alt={p.name + " rear study"} size="52vw" />
          <figcaption>Rear study &nbsp; / &nbsp; Proposed {detail[m][1]}</figcaption>
        </figure>
      </section>
      <section className="split block ruled story" id="care">
        <h2>Care</h2>
        <p>{care}</p>
      </section>
      <section className="split block ruled story" id="concept">
        <h2>About this concept</h2>
        <div>
          <p>
            {p.name} is a design proposal. Functional operation, power and connectivity require
            future hardware validation.
          </p>
          <Link href="/project">About the project</Link>
        </div>
      </section>
    </div>
  );
}
