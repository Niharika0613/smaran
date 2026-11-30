"use client";

interface LoungeFooterProps {
  onExit: () => void;
}

export function LoungeFooter({ onExit }: LoungeFooterProps) {
  return (
    <footer
      className="mt-auto relative px-4 sm:px-6 lg:px-8 pt-4 pb-3"
      role="contentinfo"
    >
      <div className="grad-line mb-3" aria-hidden />
      <div className="glass rounded-xl px-4 sm:px-5 py-3 flex flex-col md:flex-row md:items-center md:justify-between gap-2">
        <p className="text-[11px] md:text-xs text-muted-foreground leading-relaxed max-w-3xl">
          Smaran is an assistive, non-pharmacological reminiscence companion —
          not a clinical diagnostic system or medical treatment. All sessions
          are conducted under caregiver-proxy consent.
        </p>
        <button
          type="button"
          onClick={onExit}
          className="text-xs font-medium text-primary hover:text-primary/80 transition-colors whitespace-nowrap min-h-9 self-start md:self-auto tracking-wide"
          aria-label="Exit to landing page"
        >
          Exit to Landing
          <span aria-hidden className="ml-1.5">&rarr;</span>
        </button>
      </div>
    </footer>
  );
}
