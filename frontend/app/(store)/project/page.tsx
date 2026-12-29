import { pageMetadata } from "@/lib/pages";
import Photo from "@/components/photo";
import { Icon, Link } from "@/components/ui";

export const metadata = pageMetadata("/project");

export default function Project() {
  return (
    <>
      <section className="wrap block split">
        <div>
          <p className="eyebrow">Portfolio project / Tristanto Wijaya</p>
          <h1>About Noralve</h1>
          <p className="lead">
            A fictional audio brand designed around the relationship between an object, a room and a
            listener.
          </p>
        </div>
        <Photo
          name="scenes/home-portrait"
          className="tall"
          early
          alt="Ledge resting on a stone sill"
        />
      </section>
      <section className="wrap narrow block ruled">
        <h2>From room to object.</h2>
        <p>
          Tristanto Wijaya created Noralve as an independent design study. The collection begins
          with three different habits, from listening as you move through the day to setting aside a
          particular chair for stereo.
        </p>
        <p>
          Each design shares a bevel, a recessed control row and a dark lower edge. The campaign
          combines generated interiors with consistent 3D product studies. Try switching finishes in
          a rear view, then compare the three objects at the same scale.
        </p>
        <Link href="/collection#compare">Compare the designs</Link>
        <h2>Behind the store</h2>
        <p>
          The store has an admin where orders are shipped, prices and stock are changed, and every
          change is written down. You can look around there without an account.
        </p>
        <a className="text-link" href="/admin/login">
          Open the admin
          <Icon />
        </a>
        <h2 id="demo-terms">Demo terms</h2>
        <p>
          The objects and their proposed features are concepts, and the prices are invented. Orders
          are saved and take items from the demo stock, but the payment is simulated. There is no
          purchase agreement and nothing is delivered.
        </p>
        <h2 id="accessibility">Accessibility</h2>
        <p>
          This experience supports keyboard navigation, reduced motion and text descriptions of the
          room plans. Testing includes narrow-screen reflow and keyboard journeys. Screen reader and
          device coverage is still partial.
        </p>
      </section>
    </>
  );
}
