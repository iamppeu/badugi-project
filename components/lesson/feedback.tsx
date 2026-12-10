import { CheckIcon, InfoIcon, LightbulbIcon, TriangleAlertIcon } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";

export type FeedbackTone = "info" | "hint" | "good" | "warn";

const ICONS = {
  info: InfoIcon,
  hint: LightbulbIcon,
  good: CheckIcon,
  warn: TriangleAlertIcon,
} as const;

/** One line of guidance under the board. Renders nothing when there is nothing to say. */
export function Feedback({ tone, text }: { tone: FeedbackTone; text: string | null }) {
  if (!text) return null;
  const Icon = ICONS[tone];
  return (
    <Alert variant={tone === "warn" ? "destructive" : "default"} data-tone={tone}>
      <Icon />
      <AlertDescription className="text-[15px] leading-relaxed text-pretty text-foreground">{text}</AlertDescription>
    </Alert>
  );
}
