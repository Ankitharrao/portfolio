import type { Project } from "../schema";

const REPO = "https://github.com/Ankitharrao/bose-eq-player";
const file = (path: string) => `${REPO}/blob/main/${path}`;

// Every claim below is taken from the public repository: README.md,
// docs/NOTES.md (dated experiment log) and the source. Results "by ear"
// are Ankitha's own device testing, recorded in the repo.
export const eqPlayer: Project = {
  slug: "eq-player",
  title: "EQ Player",
  kicker: "Mobile frontend · Flutter",
  year: "2026",
  role: "Solo",
  status: "All features verified on a physical Android device",
  stack: ["Flutter", "Dart", "just_audio", "audio_session", "Kotlin platform channel", "Android"],
  summary:
    "A Flutter music player with a real-time three-band equalizer that drives Android's native audio effect — not a simulation.",
  facts: [
    { value: "Native", label: "Android's Equalizer effect on the playing audio, changed without restarting the track", source: "code" },
    { value: "4 modes", label: "of writing EQ gain compared by ear on a device — only write-on-release was crackle-free", source: "self" },
    { value: "25 tests", label: "widget and unit tests, including the audio-focus rules", source: "code" },
  ],
  featured: true,
  diagram: "equalizer",
  problem: [
    "Built for a frontend internship challenge (Bose Professional): a music player with Low, Mid and High equalizer sliders that audibly change the sound in real time, plus play, pause, seek, next and previous.",
    "Most of the work was in the gap between the UI and the audio hardware. The phone exposes five equalizer bands, not three; it didn't start flat; it crackled when the sliders were dragged; and in one build the equalizer silently detached from the audio altogether.",
  ],
  architecture:
    "Drag a slider and watch what reaches the hardware. Switch the write mode to replay the crackle experiment — the results are what I heard on the device.",
  decisions: [
    {
      title: "Write the gain when the finger lifts",
      choice: "During a drag the slider, dB readout and curve follow the finger, but the native gain is written once, on release.",
      why: "Writing on every movement crackled on the device. Coalescing updates and ramping the gain didn't help. Throttled writes at 200 ms and 100 ms still crackled — worse the faster the rate, which fits the zipper-noise hypothesis.",
      cost: "A drag isn't heard as a sweep; the new sound arrives the moment you let go. Taps, presets and Reset still apply immediately.",
      href: file("lib/audio/equalizer_controller.dart"),
    },
    {
      title: "Map hardware bands to sliders by frequency, not index",
      choice: "Low is every band centred below 500 Hz, Mid 500–2000 Hz, High above 2000 Hz.",
      why: "The device chooses how many bands it has. Grouping by centre frequency stays correct on a phone with three bands or ten.",
      cost: "On the test phone Mid maps to one band, so it has a narrower range, and neighbouring bands overlap — the sliders aren't perfectly isolated.",
      href: file("lib/audio/equalizer_controller.dart"),
    },
    {
      title: "Play picked files in place through a platform channel",
      choice: "A small Kotlin channel opens Android's document picker, keeps each file's content:// URI and takes a persistable read permission.",
      why: "The first version used a picker package that copied each file into the cache: tracks vanished after a restart and used double the storage.",
      cost: "Native Kotlin code to maintain, and it ties the feature to Android.",
      href: file("README.md#architecture"),
    },
    {
      title: "Own the audio-focus rules in one tested class",
      choice: "Turned off just_audio's built-in interruption handling and wrote the rules — calls, other apps, headphone unplugging — in AudioFocusHandler.",
      why: "The built-in handling was silent and only configured the session on first play. In one place, the rules can be unit-tested and the UI can explain why playback stopped.",
      cost: "Behaviour the library used to provide is now mine to keep correct.",
      href: file("test/audio_focus_test.dart"),
    },
    {
      title: "No state-management package",
      choice: "Plain ChangeNotifier controllers consumed with ListenableBuilder; only the audio layer imports just_audio.",
      why: "The app has two pieces of shared state — the player and the equalizer. A package would have added a layer without solving a problem I had.",
      cost: "If the app grew more cross-cutting state, this would need revisiting.",
    },
  ],
  capabilities: [
    { label: "Play, pause, seek, next, previous; bundled and device tracks", status: "implemented" },
    { label: "Three-band EQ with presets, response curve and Reset", status: "implemented" },
    { label: "Picked tracks remembered across restarts, never copied", status: "implemented" },
    { label: "Audio focus: calls, other apps, headphone unplug", status: "implemented" },
    { label: "Swipe gestures, animated wave seek bar, wide layout from 720 px", status: "implemented" },
    { label: "Motion stops under the system “remove animations” setting", status: "implemented" },
    { label: "Demo video", status: "planned" },
  ],
  limitations: [
    "Android only: just_audio supports the equalizer on no other platform. Not tested on iOS, web or desktop.",
    "Tested by ear on one phone (Samsung, Android 14).",
    "The crackle's cause isn't confirmed — zipper noise is the leading hypothesis, and the fix avoids it rather than explaining it.",
    "The response curve illustrates the slider settings; it isn't a measurement of the device's filters.",
  ],
  lessons: [
    "A library can rebuild native state behind your back. just_audio recreates the equalizer on every audio-session change, from settings captured when the player was created, and doesn't tell Dart. Android's audio dump showed the session with no equalizer attached; the fix was to listen to the session stream and re-apply everything.",
    "Don't trust device defaults: this phone's equalizer reported +3 dB on two bands before anything was set, so startup and Reset write 0 dB to every band.",
  ],
  evidence: [
    { label: "Repository", href: REPO },
    { label: "Crackle experiment and results", href: file("README.md#challenges-and-known-issues") },
    { label: "Engineering log", href: file("docs/NOTES.md"), note: "dated decisions and experiments" },
    { label: "EqualizerController", href: file("lib/audio/equalizer_controller.dart") },
    { label: "Audio-focus tests", href: file("test/audio_focus_test.dart") },
  ],
  repo: REPO,
};
