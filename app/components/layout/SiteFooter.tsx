import { profile } from "~/content/profile";

export function SiteFooter() {
  return (
    <footer className="no-print border-t border-line">
      <div className="wrap flex flex-col gap-4 py-10 text-sm text-mist sm:flex-row sm:items-center sm:justify-between">
        <p>
          © {new Date().getFullYear()} {profile.name}. Built with React Router, Tailwind CSS and Motion.
        </p>
        <ul className="flex gap-6">
          <li>
            <a className="link-draw hover:text-ivory" href={profile.github} rel="me">
              GitHub
            </a>
          </li>
          <li>
            <a className="link-draw hover:text-ivory" href={profile.linkedin} rel="me">
              LinkedIn
            </a>
          </li>
          <li>
            <a className="link-draw hover:text-ivory" href={`mailto:${profile.email}`}>
              Email
            </a>
          </li>
        </ul>
      </div>
    </footer>
  );
}
