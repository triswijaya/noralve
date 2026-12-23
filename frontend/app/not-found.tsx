import SearchButton from "@/components/search-button";
import { Link } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="wrap block narrow">
      <p className="eyebrow">Page not found</p>
      <h1>Let’s find your place.</h1>
      <p>We couldn’t find this page in the collection.</p>
      <Link className="choice" href="/">
        Home
      </Link>
      <Link className="choice" href="/collection">
        Collection
      </Link>
      <SearchButton>Search</SearchButton>
    </div>
  );
}
