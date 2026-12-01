import { Link } from "react-router";

import { pageMeta } from "~/lib/meta";

export function meta() {
  return pageMeta({ title: "Page not found", description: "There's nothing at this address." });
}

export default function NotFound() {
  return (
    <section className="wrap grid min-h-[70svh] content-center py-24">
      <p className="label">404</p>
      <h1 className="mt-4 text-section">Nothing at this address.</h1>
      <p className="mt-6 max-w-prose text-mist">The page may have moved, or the link may be mistyped.</p>
      <Link to="/" className="link-draw mt-10 w-fit">
        Back to the homepage
      </Link>
    </section>
  );
}
