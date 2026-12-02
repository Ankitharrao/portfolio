import { assistiveNavigation } from "./assistive-navigation";
import { eqPlayer } from "./eq-player";
import { freelock } from "./freelock";
import { issueToPr } from "./issue-to-pr";
import { notificationService } from "./notification-service";
import { voicebloom } from "./voicebloom";

/** Order is presentation order. */
export const projects = [notificationService, issueToPr, assistiveNavigation, eqPlayer, voicebloom, freelock];

export const featuredProjects = projects.filter((p) => p.featured);
export const otherProjects = projects.filter((p) => !p.featured);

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
