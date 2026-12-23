import { catalog, models, product } from "@/lib/catalog";
import { pageMetadata } from "@/lib/pages";
import { base } from "@/lib/photos";
import MaterialStudy from "@/components/material-study";
import Photo from "@/components/photo";
import { Link } from "@/components/ui";

export const metadata = pageMetadata("/materials");

export default function Materials() {
  return (
    <>
      <div className="wrap block intro">
        <p className="eyebrow">Materials &amp; Craft</p>
        <h1>Made to share a room.</h1>
      </div>
      <Photo
        name="ledge/walnut-macro"
        className="panorama"
        early
        alt="Timber grille and bevel on Ledge"
      />
      <p className="manifesto">
        Seen from a chair, the rails read as a single surface. Up close, narrow strips of light
        reveal the space between them. Each object begins with that change of distance.
      </p>
      <MaterialStudy m="ledge" />
      <MaterialStudy m="fold" />
      <section className="split block wrap ruled">
        <figure className="crop">
          <Photo name="ledge/walnut-front" alt="Graphite line below the walnut rails" />
        </figure>
        <div>
          <p className="eyebrow">Graphite</p>
          <h2>A line of shadow.</h2>
          <p>
            A dark lower edge draws the eye across the width of the cabinet. Look for the break
            beneath the grille, the small point of light and the gap above the shelf.
          </p>
          {models.map((m) => (
            <Link key={m} className="choice" href={product(m, base(m).id, "front")}>
              {catalog[m].name}
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
