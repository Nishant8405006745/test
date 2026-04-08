import { useState } from "react";
import { cn } from "@/lib/utils";

type Props = {
  className?: string;
  variant?: "default" | "large";
};

export function HyglowLogo({ className = "", variant = "default" }: Props) {
  const [imgFailed, setImgFailed] = useState(false);
  const isLarge = variant === "large";

  if (!imgFailed) {
    return (
      <div className={cn("flex items-center gap-2.5", className)}>
        <div className={cn("rounded-full overflow-hidden border border-primary/20 bg-white shrink-0", isLarge ? "h-12 w-12" : "h-9 w-9")}>
          <img
            src="/hyglow-logo-round.png"
            alt="Hyglow"
            className="h-full w-full object-cover"
            onError={() => setImgFailed(true)}
          />
        </div>
        <div className="leading-tight">
          <p className={cn("font-bold tracking-tight text-foreground", isLarge ? "text-xl" : "text-sm")}>Hyglow</p>
          <p className={cn("whitespace-nowrap text-muted-foreground", isLarge ? "text-xs" : "text-[10px]")}>Smart Lighting & Bulb Solutions</p>
        </div>
      </div>
    );
  }

  // Fallback: text-based logo
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <div className={cn(
        "rounded-full bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center shrink-0",
        isLarge ? "h-12 w-12" : "h-9 w-9"
      )}>
        <span className={cn("font-bold text-white", isLarge ? "text-lg" : "text-base")}>H</span>
      </div>
      <div>
        <p className={cn("font-bold tracking-tight text-foreground", isLarge ? "text-xl" : "text-sm")}>Hyglow</p>
        <p className={cn("whitespace-nowrap text-muted-foreground", isLarge ? "text-xs" : "text-[10px]")}>Smart Lighting & Bulb Solutions</p>
      </div>
    </div>
  );
}
