import type { DiagramKind } from "~/content/schema";

import { AacCards } from "./AacCards";
import { AgentLoop } from "./AgentLoop";
import { EqualizerDiagram } from "./EqualizerDiagram";
import { EscrowStateMachine } from "./EscrowStateMachine";
import { NotificationFlow } from "./NotificationFlow";
import { VisionPipeline } from "./VisionPipeline";

export function ProjectDiagram({ kind }: { kind: DiagramKind }) {
  switch (kind) {
    case "notification":
      return <NotificationFlow />;
    case "agent":
      return <AgentLoop />;
    case "vision":
      return <VisionPipeline />;
    case "escrow":
      return <EscrowStateMachine />;
    case "equalizer":
      return <EqualizerDiagram />;
    case "aac":
      return <AacCards />;
  }
}
