import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Flower2,
  MapPin,
  Siren,
  Smile,
  Users,
  Utensils,
  Volume2,
  X,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

// A subset of lib/data/categories.dart in Ankitharrao/Echoo, with the app's
// own sentences. Icons stand in for the app's pictures.
interface Card {
  label: string;
  yes: string;
  no: string;
}
interface Category {
  label: string;
  icon: LucideIcon;
  items: Card[];
  /** Mirrors the app's isVisibleFor rule. */
  visible?: (p: Profile) => boolean;
}
interface Profile {
  girl: boolean;
  age: number;
}

const pattern = (yes: string, no: string, labels: string[]): Card[] =>
  labels.map((label) => ({ label, yes: `${yes} ${label}`, no: `${no} ${label}` }));

const CATEGORIES: Category[] = [
  {
    label: "Urgency",
    icon: Siren,
    items: [
      { label: "Pee", yes: "I want to pee", no: "I don't want to pee" },
      { label: "Thirsty", yes: "I am feeling thirsty", no: "I am not feeling thirsty" },
      { label: "Hungry", yes: "I am hungry", no: "I am not hungry" },
      { label: "Fever", yes: "I have fever", no: "I don't have fever" },
      { label: "Stomach ache", yes: "I have stomach ache", no: "I don't have stomach ache" },
    ],
  },
  { label: "Food", icon: Utensils, items: pattern("I want", "I don't want", ["Juice", "Snacks", "Vegetables", "Fruits"]) },
  {
    label: "Family",
    icon: Users,
    items: pattern("I want to be with my", "I don't want to be with my", ["Father", "Mother", "Grandmother", "Grandfather", "Brother", "Sister"]),
  },
  {
    label: "Places",
    icon: MapPin,
    items: pattern("I want to go to", "I don't want to go to", ["Hospital", "School", "Station", "Temple", "Mall"]),
  },
  { label: "Feelings", icon: Smile, items: pattern("I am", "I am not", ["Happy", "Sad", "Angry", "Excited"]) },
  {
    label: "Periods",
    icon: Flower2,
    visible: (p) => p.age > 10 && p.girl,
    items: [
      { label: "Pad", yes: "I need a pad", no: "I don't need a pad" },
      { label: "Tampon", yes: "I need a tampon", no: "I don't need a tampon" },
      { label: "Cramps", yes: "I have cramps", no: "I don't have cramps" },
      { label: "Hot water bag", yes: "I want a hot water bag", no: "I don't want a hot water bag" },
    ],
  },
];

function useSpeech() {
  const voice = useRef<SpeechSynthesisVoice | null>(null);
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const pick = () => {
      const vs = window.speechSynthesis.getVoices();
      voice.current = vs.find((v) => v.lang === "en-IN") ?? vs.find((v) => v.lang.startsWith("en")) ?? null;
    };
    pick();
    window.speechSynthesis.addEventListener("voiceschanged", pick);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", pick);
      window.speechSynthesis.cancel();
    };
  }, []);
  return (text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    // Like the app's SpeechService: stop whatever is still being said.
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-IN";
    u.rate = 0.85; // the app defaults to a slower voice
    if (voice.current) u.voice = voice.current;
    window.speechSynthesis.speak(u);
    navigator.vibrate?.(30);
  };
}

export function AacCards({ preview = false }: { preview?: boolean }) {
  const uid = useId();
  const speak = useSpeech();
  const [profile, setProfile] = useState<Profile>({ girl: true, age: 12 });
  const [catIndex, setCatIndex] = useState(0);
  const [open, setOpen] = useState<Category | null>(null);
  const [itemIndex, setItemIndex] = useState(0);
  const [said, setSaid] = useState<string | null>(null);

  const visible = CATEGORIES.filter((c) => !c.visible || c.visible(profile));
  const cat = visible[Math.min(catIndex, visible.length - 1)];
  const list = open ? open.items : visible;
  const index = open ? itemIndex : Math.min(catIndex, visible.length - 1);
  const card = open ? open.items[itemIndex] : null;
  const Icon = (open ?? cat).icon;
  const label = card ? card.label : cat.label;

  const say = (text: string) => {
    setSaid(text);
    speak(text);
  };
  const step = (d: number) => {
    const n = (index + d + list.length) % list.length;
    if (open) setItemIndex(n);
    else setCatIndex(n);
  };

  const phone = (
    <div className="mx-auto w-full max-w-[300px] rounded-[2.25rem] border border-line-strong bg-ink p-3 shadow-[0_30px_80px_-30px_rgb(200_255_61/0.25)]">
      <div className="flex min-h-[460px] flex-col rounded-[1.75rem] bg-surface px-4 pb-5 pt-4">
        <div className="flex h-8 items-center justify-between text-sm">
          {open ? (
            <button
              type="button"
              onClick={() => setOpen(null)}
              className="press -ml-1 inline-flex items-center gap-1 rounded-full px-2 py-1 text-mist hover:text-ivory"
              tabIndex={preview ? -1 : 0}
            >
              <ArrowLeft className="size-4" aria-hidden /> {open.label}
            </button>
          ) : (
            <span className="font-medium">Hello {profile.girl ? "Asha" : "Arjun"}</span>
          )}
          <span className="font-mono text-[0.6875rem] text-mist tabular-nums">
            {index + 1}/{list.length}
          </span>
        </div>

        <div className="relative mt-4 flex flex-1 items-center">
          {!preview && (
            <button
              type="button"
              aria-label="Previous card"
              onClick={() => step(-1)}
              className="press absolute -left-2 z-10 grid size-9 place-items-center rounded-full text-mist hover:text-ivory"
            >
              <ChevronLeft className="size-5" aria-hidden />
            </button>
          )}
          <button
            type="button"
            onClick={() => say(label)}
            tabIndex={preview ? -1 : 0}
            aria-label={`Say ${label}`}
            className="press mx-auto grid aspect-square w-[78%] place-items-center rounded-3xl border border-line bg-raised transition-colors duration-200 hover:border-accent"
          >
            <span className="grid justify-items-center gap-4">
              <Icon className="size-20 text-accent" strokeWidth={1.5} aria-hidden />
              <span className="text-2xl font-medium tracking-tight">{label}</span>
            </span>
          </button>
          {!preview && (
            <button
              type="button"
              aria-label="Next card"
              onClick={() => step(1)}
              className="press absolute -right-2 z-10 grid size-9 place-items-center rounded-full text-mist hover:text-ivory"
            >
              <ChevronRight className="size-5" aria-hidden />
            </button>
          )}
        </div>

        {card || preview ? (
          <div className="mt-5 grid grid-cols-2 gap-3">
            <button
              type="button"
              tabIndex={preview ? -1 : 0}
              onClick={() => card && say(card.yes)}
              className="press inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-accent text-lg font-semibold text-ink"
            >
              <Check className="size-5" aria-hidden /> Yes
            </button>
            <button
              type="button"
              tabIndex={preview ? -1 : 0}
              onClick={() => card && say(card.no)}
              className="press inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-ivory text-lg font-semibold text-ink"
            >
              <X className="size-5" aria-hidden /> No
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              setOpen(cat);
              setItemIndex(0);
            }}
            className="press mt-5 min-h-14 rounded-2xl border border-line-strong text-[0.9375rem] transition-colors duration-200 hover:border-accent hover:text-accent"
          >
            Open {cat.label} <span className="text-mist">· swipe up in the app</span>
          </button>
        )}
      </div>
    </div>
  );

  if (preview) return <div aria-hidden className="pointer-events-none">{phone}</div>;

  return (
    <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      {phone}

      <div>
        <p className="label">The app said</p>
        <p aria-live="polite" className="mt-2 min-h-[2.5em] font-display text-[clamp(1.75rem,3vw,2.5rem)] leading-tight">
          {said ? <>“{said}”</> : <span className="text-mist">Tap a card, or Yes / No inside a category.</span>}
        </p>
        <p className="mt-3 inline-flex items-center gap-2 text-sm text-mist">
          <Volume2 className="size-4" aria-hidden /> Spoken by your browser's voice, set to Indian English like the app.
        </p>

        <fieldset className="mt-10 border-t border-line pt-6">
          <legend className="label">Child's profile</legend>
          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-4 text-sm">
            <div className="flex gap-2" role="radiogroup" aria-label="Gender">
              {[
                ["Girl", true],
                ["Boy", false],
              ].map(([l, g]) => (
                <button
                  key={l as string}
                  type="button"
                  role="radio"
                  aria-checked={profile.girl === g}
                  onClick={() => {
                    setProfile((p) => ({ ...p, girl: g as boolean }));
                    setOpen(null);
                  }}
                  className={`press min-h-10 rounded-full border px-4 transition-colors duration-200 ${
                    profile.girl === g ? "border-accent bg-accent/10" : "border-line-strong text-mist hover:text-ivory"
                  }`}
                >
                  {l as string}
                </button>
              ))}
            </div>
            <label htmlFor={`${uid}-age`} className="flex items-center gap-3">
              Age <span className="w-6 font-mono tabular-nums text-ivory">{profile.age}</span>
              <input
                id={`${uid}-age`}
                type="range"
                min={3}
                max={18}
                value={profile.age}
                onChange={(e) => {
                  setProfile((p) => ({ ...p, age: Number(e.target.value) }));
                  setOpen(null);
                }}
                className="w-32 accent-[var(--color-accent)]"
              />
            </label>
          </div>
          <p className="mt-4 text-sm text-mist">
            {visible.length} of {CATEGORIES.length} categories shown here.{" "}
            {visible.some((c) => c.label === "Periods")
              ? "Periods is visible: the app shows it only to girls older than 10."
              : "Periods is hidden: the app shows it only to girls older than 10."}
          </p>
        </fieldset>
      </div>
    </div>
  );
}
