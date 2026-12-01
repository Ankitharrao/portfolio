import { profile } from "~/content/profile";

export function pageMeta({
  title,
  description,
  path = "/",
  image = "home",
}: {
  title: string;
  description: string;
  path?: string;
  /** File name in public/og/, without extension */
  image?: string;
}) {
  const fullTitle = title === profile.name ? `${profile.name} — Software Engineer` : `${title} — ${profile.name}`;
  const url = `${profile.siteUrl}${path}`;
  const img = `${profile.siteUrl}/og/${image}.png`;
  return [
    { title: fullTitle },
    { name: "description", content: description },
    { property: "og:type", content: "website" },
    { property: "og:site_name", content: profile.name },
    { property: "og:title", content: fullTitle },
    { property: "og:description", content: description },
    { property: "og:url", content: url },
    { property: "og:image", content: img },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:image", content: img },
    { tagName: "link", rel: "canonical", href: url },
  ];
}
