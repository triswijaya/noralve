import { product, room } from "@/lib/catalog";
import { Icon, Link } from "@/components/ui";
import Photo from "@/components/photo";

export default function Home() {
  const ledge = product("ledge", "walnut"),
    fold = product("fold", "umber");
  return (
    <>
      <section className="arrival">
        <Photo
          name="scenes/home"
          portrait="scenes/home-portrait"
          early
          className="opening"
          alt="Ledge in smoked walnut on a travertine shelf, seen from a leather chair"
        />
        <div className="headline">
          <p className="hero-category">Architectural audio for your home.</p>
          <h1>
            Sound,
            <br />
            given space.
          </h1>
          <Link href={ledge}>Discover Ledge</Link>
        </div>
        <div className="folio">
          <Link className="" href="/#detail" label="Scroll to Ledge detail">
            <Icon name="down" />
          </Link>
          <span>
            Ledge <i /> Smoked walnut
          </span>
        </div>
      </section>
      <section className="detail" id="detail">
        <Link className="" href={ledge + "&view=controls"} label="Examine Ledge controls">
          <Photo
            name="ledge/walnut-macro"
            size="(max-width:720px) 100vw, 57vw"
            alt="Slender timber rails meeting the bevel below the controls"
          />
        </Link>
        <div>
          <p className="eyebrow">Ledge &nbsp; / &nbsp; Detail</p>
          <h2>Within reach.</h2>
          <p>
            Twenty-four timber rails meet a bevel that guides your fingers to three recessed
            controls.
          </p>
          <Link href={ledge + "&view=controls"}>Explore the details</Link>
          <br />
          <Link className="quiet" href="/materials#timber">
            Materials &amp; Craft
          </Link>
        </div>
      </section>
      <section className="portable wrap">
        <div>
          <p className="eyebrow">Portable audio</p>
          <h2>Fold</h2>
          <p>At 164 mm wide, Fold moves from the kitchen sill to the table beside your chair.</p>
          <Link href={fold}>Discover Fold</Link>
          <Link className="study" href={fold + "&view=controls"} label="Inspect Fold controls">
            <Photo
              name="fold/umber-controls"
              size="25vw"
              alt="Burnt umber ceramic and graphite controls"
            />
          </Link>
        </div>
        <Link className="portrait" href={fold} label="Explore Fold">
          <Photo
            name="scenes/fold-umber"
            size="(max-width:720px) 100vw, 50vw"
            alt="Fold beside a seated listener"
          />
        </Link>
      </section>
      <section className="stereo">
        <Photo
          name="scenes/span-walnut"
          alt="Two Span cabinets around a low console, facing a single chair at dusk"
        />
        <div>
          <p className="eyebrow">Stereo pair</p>
          <h2>Span</h2>
          <Link href={product("span", "walnut")}>Discover Span</Link>
        </div>
      </section>
      <div className="index-row wrap">
        <span>Ledge, Fold &amp; Span</span>
        <Link href="/collection#compare">Compare models</Link>
      </div>
      <section className="question wrap">
        <div>
          <p className="eyebrow">Listening Room</p>
          <h2>Where do you sit?</h2>
        </div>
        <div>
          <Link className="choice" href={room("focused")}>
            In one chair, for stereo
          </Link>
          <Link className="choice" href={room("portable")}>
            Somewhere different each day
          </Link>
          <Link className="choice" href={room("ambient")}>
            Anywhere in the room
          </Link>
        </div>
      </section>
    </>
  );
}
