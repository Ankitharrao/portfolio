import type { Project } from "../schema";

const REPO = "https://github.com/Ankitharrao/assistive-Navigation-for-blind";
const file = (path: string) => `${REPO}/blob/main/${path}`;

export const assistiveNavigation: Project = {
  slug: "assistive-navigation",
  title: "Assistive Navigation",
  kicker: "Computer vision · Research",
  year: "2025 — 2026",
  role: "Designed and built the full software pipeline",
  status: "Paper accepted · CISC-2026",
  stack: ["Python", "YOLOv8n", "MiDaS", "PyTorch", "OpenCV", "pyttsx3", "Raspberry Pi 4", "Picamera2"],
  summary:
    "A camera-only obstacle guide for visually impaired users: detect what's ahead, estimate how close it is from a single camera, and say where it is.",
  facts: [
    { value: "≈4.7 FPS", label: "for the full pipeline on a Raspberry Pi 4 (4 GB) with Camera Module V2", source: "self" },
    { value: "1 camera", label: "no depth sensor — distance is estimated with MiDaS monocular depth", source: "code" },
    { value: "Accepted", label: "at CISC-2026, Paper ID 313 — to be presented, publication pending", source: "self" },
  ],
  featured: true,
  diagram: "vision",
  problem: [
    "A white cane finds what's at ground level within reach. It doesn't say what the obstacle is, which side it's on, or whether something is coming up at head height.",
    "This project tries to answer those questions with the cheapest possible hardware: one camera and a Raspberry Pi. It detects objects, estimates their relative distance from a single image, decides which one matters most, and speaks a short instruction — “on your left, nearby”. On the hardware prototype, a motor on the matching side vibrates too.",
  ],
  architecture:
    "Step through what happens to each camera frame. Switch between the hardware prototype as it was tested and the code as it is in the public repository today.",
  decisions: [
    {
      title: "Monocular depth instead of a depth sensor",
      choice: "MiDaS small estimates relative depth from the same camera frame YOLO sees.",
      why: "No extra hardware, and the depth map lines up with the detection boxes for free.",
      cost: "Depth is relative within each frame, not metres — so “very close” means close compared with the rest of the scene.",
    },
    {
      title: "Run depth on every third frame",
      choice: "Detection runs on every frame; the depth map is recomputed every third frame and reused in between.",
      why: "Depth estimation is the most expensive step on the Pi. Obstacles don't move far in two frames, so a slightly stale depth map is an acceptable trade for frame rate.",
      cost: "A fast-approaching object can be misjudged for a frame or two.",
    },
    {
      title: "Say one thing at a time",
      choice: "Rank detections by a per-class danger level, then by depth, and announce only the top one.",
      why: "Listing everything in view is noise. A user needs the single most urgent instruction, and an urgent mode for the most dangerous classes.",
      cost: "Danger levels are hand-assigned per object class rather than learned.",
    },
  ],
  capabilities: [
    { label: "YOLOv8n object detection", status: "implemented", href: file("src/main.py") },
    { label: "MiDaS small monocular depth, every 3rd frame", status: "implemented", href: file("src/main.py") },
    { label: "Danger ranking, direction (left / centre / right), distance zone", status: "implemented", href: file("src/main.py") },
    { label: "Spoken guidance with an urgent mode (pyttsx3)", status: "implemented", href: file("src/main.py") },
    { label: "Raspberry Pi Camera path (Picamera2)", status: "implemented", href: file("src/main.py") },
    { label: "Left/right haptic motors on GPIO 17 and 27", status: "disabled", detail: "Used on the hardware prototype; switched off in the public code (ENABLE_VIBRATION = False)." },
  ],
  limitations: [
    "Distances are relative, not metric. Thresholds like “very close” are relative to the rest of the frame.",
    "Danger levels are a hand-written table per object class.",
    "The code is a single script, and the public repository has no evaluation data. Results belong to the paper, not to this page.",
    "After the Pi was returned, testing continued on a MacBook Air M1 webcam, so later changes were checked on the laptop rather than the Pi.",
  ],
  evidence: [
    { label: "Repository", href: REPO },
    { label: "Pipeline source", href: file("src/main.py") },
  ],
  repo: REPO,
};

export const paper = {
  title:
    "Real-Time Intelligent Assistive Navigation Using Monocular Vision with Obstacle Risk Analysis and Audio Guidance",
  venue: "CISC-2026",
  id: "Paper ID 313",
  status: "Accepted · to be presented · publication pending",
};
