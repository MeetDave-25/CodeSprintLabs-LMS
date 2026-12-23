"use client";
import { useFormStatus } from "react-dom";
import { cn } from "@/lib/utils";

export function SubmitButton({
  children,
  pendingText,
  className = "btn-primary",
  confirm,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { pendingText?: string; confirm?: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending || rest.disabled}
      className={cn(className)}
      onClick={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
      {...rest}
    >
      {pending ? pendingText ?? "Saving…" : children}
    </button>
  );
}

/**
 * For small icon/text buttons inside a server-action form: keeps its look, but dims, shows a
 * spinner and blocks double taps while the action runs, so a slow network never feels like a dead button.
 */
export function FormButton({ children, className, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" {...rest} disabled={pending || rest.disabled} aria-busy={pending || undefined}
      className={cn("relative", pending && "cursor-wait opacity-60", className)}>
      {children}
      {pending && (
        <span className="absolute inset-0 grid place-items-center" aria-hidden>
          <span className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
        </span>
      )}
    </button>
  );
}
