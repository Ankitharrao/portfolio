import type { Project } from "../schema";

const REPO = "https://github.com/Ankitharrao/Echoo";
const file = (path: string) => `${REPO}/blob/main/${path}`;

// Verified against the public repository (README, lib/, test/) on 2026-12-02.
// Ankitha confirmed (2026-12-02): team mini project, she wrote all the code;
// the team discussed the app with a caregiver. No testing with children —
// don't claim any, or claim what the caregiver said, without her wording.
export const voicebloom: Project = {
  slug: "voicebloom",
  title: "VoiceBloom",
  kicker: "Mobile frontend · Flutter · Accessibility",
  year: "2025 – 2026",
  role: "College mini project, with a team — I wrote all of the code",
  status: "Working app; discussed with a caregiver",
  stack: ["Flutter", "Dart", "flutter_tts", "shared_preferences", "image_picker", "Lottie"],
  summary:
    "A picture-based communication app for children who can't speak: tap a big picture card and the app says the sentence for them.",
  facts: [
    { value: "12", label: "categories of picture cards, all defined as data in one file", source: "code" },
    { value: "Yes / No", label: "on every card, each speaking a full sentence — “I want to go to School”", source: "code" },
    { value: "41 tests", label: "unit and widget tests, all passing, including a check that every card's image exists", source: "code" },
  ],
  featured: false,
  diagram: "aac",
  problem: [
    "Children who can't speak often use AAC (augmentative and alternative communication) boards: pictures they point to so someone else knows what they need. VoiceBloom puts that on a phone and speaks for the child.",
    "The child sees one large card at a time — Hungry, Mother, School — and taps it to hear the word, or taps Yes or No to say a whole sentence. A caregiver sets the voice, edits the child's profile and adds their own photo cards, like the child's real school or favourite snack.",
  ],
  architecture:
    "Try the card flow with the app's real categories and sentences. Your browser's voice stands in for the phone's text-to-speech.",
  decisions: [
    {
      title: "Cards are data, not pages",
      choice: "Every category, card and sentence lives in lib/data/categories.dart; one generic CategoryPage renders them all.",
      why: "The first version had twelve copy-pasted category pages. As data, adding a card is one line, and a test can check every card has an image and both sentences.",
      cost: "Cards that need unusual sentences (Urgency, Periods) still have to be written out in full.",
      href: file("lib/data/categories.dart"),
    },
    {
      title: "Build sentences from a pattern per category",
      choice: "Each category stores a Yes and No prefix — “I want to go to” / “I don't want to go to” — and cards append their label.",
      why: "Caregivers' new photo cards get correct sentences automatically, and they can still edit them before saving.",
      cost: "Patterns only fit English word order; the voice language can change but the card words can't yet.",
      href: file("lib/data/categories.dart"),
    },
    {
      title: "One shared speech service",
      choice: "A single text-to-speech engine that stops the previous sentence and gives a short vibration on every tap.",
      why: "A child tapping quickly shouldn't hear sentences pile up, and the vibration confirms the tap worked even in a noisy room.",
      cost: "Some emulators have no speech engine, so the app has to be tested on a real device.",
      href: file("lib/services/speech_service.dart"),
    },
    {
      title: "Show categories by profile",
      choice: "A category can carry an isVisibleFor rule; Periods appears only for girls older than 10.",
      why: "The board should fit the child using it, and the rule sits next to the category it belongs to rather than in the UI.",
      cost: "The profile is simple — name, age and gender — so finer personalisation would need more fields.",
    },
  ],
  capabilities: [
    { label: "Picture cards with spoken Yes / No sentences", status: "implemented" },
    { label: "Caregiver photo cards from camera or gallery", status: "implemented" },
    { label: "Voice language, speed and pitch settings", status: "implemented" },
    { label: "Profile remembered on the device", status: "implemented" },
    { label: "Screen-reader labels and an “Open” action instead of swipe-up", status: "implemented" },
    { label: "Translated card words", status: "planned" },
    { label: "Recording a parent's own voice for a card", status: "planned" },
    { label: "Sending urgent cards to a parent's phone", status: "planned" },
  ],
  limitations: [
    "We talked the app through with a caregiver, but it hasn't been tested with children yet.",
    "Card words are English only, even when the voice is set to Hindi or Kannada.",
    "Everything is stored on the one device; there's no backup or sharing between caregivers.",
  ],
  lessons: [
    "The first version worked but had twelve near-identical pages. Turning them into data made the app smaller, testable and easy for someone else to extend.",
  ],
  credits:
    "First built in 2025. The 2026 refactor into data, the settings screen and caregiver photo cards were built with AI pair-programming help (Claude).",
  evidence: [
    { label: "Repository", href: REPO },
    { label: "All cards and sentences", href: file("lib/data/categories.dart") },
    { label: "Speech service", href: file("lib/services/speech_service.dart") },
    { label: "Tests", href: `${REPO}/tree/main/test` },
  ],
  repo: REPO,
};
