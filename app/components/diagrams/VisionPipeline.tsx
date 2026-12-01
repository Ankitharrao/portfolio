import { FlowDiagram, type FlowEdge, type FlowNode, type FlowScenario } from "./FlowDiagram";

const SRC = "https://github.com/Ankitharrao/assistive-Navigation-for-blind/blob/main/src/main.py";

// 1000 × 340 canvas
const nodes: FlowNode[] = [
  { id: "camera", x: 90, y: 170, w: 140, h: 60, label: "Camera", sub: "one frame" },
  { id: "yolo", x: 320, y: 85, w: 160, h: 60, label: "YOLOv8n", sub: "objects + boxes", href: SRC },
  { id: "midas", x: 320, y: 255, w: 160, h: 60, label: "MiDaS small", sub: "every 3rd frame", href: SRC },
  { id: "risk", x: 570, y: 170, w: 170, h: 76, label: "Risk ranking", sub: "danger · depth · side", href: SRC },
  { id: "speech", x: 850, y: 85, w: 170, h: 60, label: "Speech", sub: "pyttsx3", href: SRC },
  { id: "haptics", x: 850, y: 255, w: 170, h: 60, label: "Haptics", sub: "GPIO 17 · 27" },
];

const edges: FlowEdge[] = [
  { id: "camera-yolo", points: [[160, 155], [200, 155], [200, 85], [240, 85]] },
  { id: "camera-midas", points: [[160, 185], [200, 185], [200, 255], [240, 255]] },
  { id: "yolo-risk", points: [[400, 85], [440, 85], [440, 155], [485, 155]] },
  { id: "midas-risk", points: [[400, 255], [440, 255], [440, 185], [485, 185]] },
  { id: "risk-speech", points: [[655, 155], [710, 155], [710, 85], [765, 85]] },
  { id: "risk-haptics", points: [[655, 185], [710, 185], [710, 255], [765, 255]] },
];

const core = [
  { edge: "camera-midas", label: "Every third frame, MiDaS small estimates a relative depth map (reused in between)" },
  { edge: "yolo-risk", label: "Each detected class maps to a danger level from a hand-written table" },
  { edge: "midas-risk", label: "Mean depth inside each box → “very close”, “nearby” or “ahead”" },
  { node: "risk", label: "Box centre → left, straight ahead or right; rank by danger, then by depth" },
  { edge: "risk-speech", label: "Speak only the top obstacle — urgent mode for the most dangerous classes" },
];

const scenarios: FlowScenario[] = [
  {
    id: "prototype",
    label: "Hardware prototype",
    description: "Raspberry Pi 4 (4 GB) with Camera Module V2 and two vibration motors. ≈4.7 FPS for the full pipeline (self-reported).",
    steps: [
      { edge: "camera-yolo", label: "Frame from the Pi Camera Module V2 → YOLOv8n detects objects" },
      ...core,
      { edge: "risk-haptics", label: "Vibrate the motor on the obstacle's side (GPIO 17 left, 27 right) when danger ≥ 2" },
    ],
  },
  {
    id: "repo",
    label: "Public repository today",
    description: "The same pipeline as the code stands now: haptics are switched off.",
    nodeVariants: { haptics: "planned" },
    steps: [
      { edge: "camera-yolo", label: "Frame from Picamera2 or a laptop webcam → YOLOv8n detects objects" },
      ...core,
      { edge: "risk-haptics", tone: "planned", label: "Haptics are switched off in the public code (ENABLE_VIBRATION = False)" },
    ],
  },
];

export function VisionPipeline({ preview = false }: { preview?: boolean }) {
  return (
    <FlowDiagram
      title="Assistive navigation pipeline: camera frame to YOLOv8n detection and MiDaS depth, combined into a risk ranking, output as speech and haptic feedback."
      width={1000}
      height={340}
      nodes={nodes}
      edges={edges}
      scenarios={scenarios}
      preview={preview}
      minWidth={720}
    />
  );
}
