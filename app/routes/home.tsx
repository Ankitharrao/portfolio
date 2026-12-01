import { Marquee } from "~/components/effects/Marquee";
import { Hero } from "~/components/home/Hero";
import { About, AlsoBuilt, Contact, Recognition } from "~/components/home/Sections";
import { SelectedWork } from "~/components/home/SelectedWork";
import { profile } from "~/content/profile";
import { pageMeta } from "~/lib/meta";

export function meta() {
  return pageMeta({
    title: profile.name,
    description:
      "Software engineer focused on backend and distributed systems. Case studies of a Kafka notification service, an LLM issue-to-PR agent and an assistive vision system.",
  });
}

export default function Home() {
  return (
    <>
      <Hero />
      <Marquee
        items={["TypeScript", "Kafka", "Redis", "PostgreSQL", "Fastify", "AWS SES", "Docker", "Python", "PyTorch", "YOLOv8", "Solidity", "React"]}
      />
      <SelectedWork />
      <AlsoBuilt />
      <About />
      <Recognition />
      <Contact />
    </>
  );
}
