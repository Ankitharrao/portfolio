import { assistiveNavigation } from "./assistive-navigation";
import { freelock } from "./freelock";
import { issueToPr } from "./issue-to-pr";
import { notificationService } from "./notification-service";

/** Order is presentation order. */
export const projects = [notificationService, issueToPr, assistiveNavigation, freelock];

export const featuredProjects = projects.filter((p) => p.featured);

export function getProject(slug: string | undefined) {
  return projects.find((p) => p.slug === slug);
}

export function nextProject(slug: string) {
  const i = projects.findIndex((p) => p.slug === slug);
  return projects[(i + 1) % projects.length];
}

/** Older work listed without a case study. */
export const archive = [
  {
    title: "FitLog",
    detail: "MERN workout tracker — muscle-group tagging, personal-record detection, BMI",
    year: "2026",
    href: "https://github.com/Ankitharrao/fitness-frontend",
  },
];
