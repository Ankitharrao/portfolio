import type { DiagramKind } from "~/content/schema";

import { AgentLoop } from "./AgentLoop";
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
  }
}
