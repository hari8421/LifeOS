import { cn } from "@/lib/utils";

export function BrandMark({
  className,
  inverted = false,
}: {
  className?: string;
  inverted?: boolean;
}) {
  return (
    <div
      className={cn(
        "relative grid h-10 w-10 shrink-0 place-items-center rounded-[14px] shadow-sm",
        inverted ? "bg-cream-100 text-forest-900" : "bg-forest-900 text-cream-100",
        className,
      )}
      aria-hidden="true"
    >
      <span className="font-display text-[21px] font-semibold leading-none">L</span>
      <span
        className={cn(
          "absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full ring-2",
          inverted ? "bg-accent ring-forest-900" : "bg-accent ring-cream-100",
        )}
      />
    </div>
  );
}

export function Brand({
  className,
  inverted = false,
  showTagline = false,
}: {
  className?: string;
  inverted?: boolean;
  showTagline?: boolean;
}) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <BrandMark inverted={inverted} />
      <div className="leading-none">
        <div
          className={cn(
            "text-[19px] font-extrabold tracking-[-0.04em]",
            inverted ? "text-cream-100" : "text-forest-950",
          )}
        >
          Life<span className={inverted ? "text-cream-400" : "text-forest-500"}>OS</span>
        </div>
        {showTagline && (
          <p
            className={cn(
              "mt-1.5 text-[11px] font-medium tracking-wide",
              inverted ? "text-cream-300/70" : "text-muted-foreground",
            )}
          >
            A softer way to run your life
          </p>
        )}
      </div>
    </div>
  );
}
