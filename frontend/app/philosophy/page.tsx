import { pageMetadata } from "@/lib/pages";
import { Link } from "@/components/ui";
import Photo from "@/components/photo";

export const metadata = pageMetadata("/philosophy");

export default function Philosophy() {
  return (
    <>
      <section className="split wrap block">
        <div>
          <p className="eyebrow">Our philosophy</p>
          <h1>
            Objects for
            <br />
            listening.
          </h1>
          <p className="lead">
            We begin with a room, a place to sit, and the things already worth keeping around you.
          </p>
        </div>
        <Photo
          name="scenes/courtyard"
          alt="A lime-plaster room with an oak sill opening to a quiet courtyard"
          early
          className="tall"
        />
      </section>
      <section className="split wrap story">
        <h2>The room is part of it.</h2>
        <div>
          <p>
            Where a speaker sits shapes the way we use it. Ledge belongs where the furniture can
            carry it. Fold moves to whoever is listening. Span makes a place for two cabinets and
            one shared point of attention.
          </p>
          <p>
            We keep the everyday controls close and the indicator small. We use the grain of timber,
            the softness of ceramic and the edge of aluminum to make each object legible in
            daylight.
          </p>
          <Link href="/materials">Materials &amp; Craft</Link>
        </div>
      </section>
      <section className="pair wrap block">
        <figure>
          <Photo
            name="scenes/fold-umber"
            size="45vw"
            alt="A seated listener beside a limestone table holding Fold"
          />
          <figcaption>Fold in a private room · Concept image</figcaption>
        </figure>
        <figure>
          <Photo name="scenes/span-walnut" size="60vw" alt="Soft lamplight falls across Span" />
          <figcaption>Span at dusk · Concept render</figcaption>
        </figure>
      </section>
      <section className="garden">
        <Photo
          name="scenes/garden"
          alt="A dark walnut sill overlooking a quiet garden after rain"
        />
        <div className="wrap">
          <h2>
            Make time
            <br />
            to listen.
          </h2>
          <Link href="/listening-room">Visit the Listening Room</Link>
        </div>
      </section>
    </>
  );
}
