import { Radio } from "lucide-react";
import { hostLiveGame } from "@/app/actions/live";
import { SubmitButton } from "@/components/submit-button";

/** Starts a live (projector) game from a quiz. Works for draft quizzes too, so a quiz can be live-only. */
export function HostLiveButton({ quizId, disabled, compact }: { quizId: string; disabled?: boolean; compact?: boolean }) {
  return (
    <form action={hostLiveGame} className="flex items-center gap-1.5">
      <input type="hidden" name="quizId" value={quizId} />
      {!compact && (
        <select name="seconds" defaultValue="20" className="input h-9 w-auto py-0 text-sm" aria-label="Seconds per question">
          {[10, 20, 30, 45, 60].map((s) => <option key={s} value={s}>{s}s / question</option>)}
        </select>
      )}
      <SubmitButton className="btn-accent btn-sm" pendingText="Starting…" disabled={disabled} title={disabled ? "Add questions first" : "Run this quiz live on the projector"}>
        <Radio className="size-3.5" />Host live
      </SubmitButton>
    </form>
  );
}
