import { useState } from "react";
import { ChevronDown, ChevronUp, HelpCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "hyglow-interface-guide-collapsed";

export function InterfaceGuide({ className }: { className?: string }) {
  const [open, setOpen] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) !== "1";
    } catch {
      return true;
    }
  });

  function toggle() {
    const next = !open;
    setOpen(next);
    try {
      localStorage.setItem(STORAGE_KEY, next ? "0" : "1");
    } catch {
      /* ignore */
    }
  }

  return (
    <Card className={cn("border-primary/20 bg-primary/[0.03]", className)}>
      <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-border/60">
        <div className="flex items-center gap-2 min-w-0">
          <HelpCircle className="h-5 w-5 text-primary shrink-0" aria-hidden />
          <div>
            <p className="text-sm font-semibold text-foreground">How this app is organised</p>
            <p className="text-xs text-muted-foreground hidden sm:block">
              Short guide — hide this when you no longer need it
            </p>
          </div>
        </div>
        <Button variant="ghost" size="sm" type="button" className="shrink-0 gap-1" onClick={toggle}>
          {open ? (
            <>
              Hide <ChevronUp className="h-4 w-4" />
            </>
          ) : (
            <>
              Show <ChevronDown className="h-4 w-4" />
            </>
          )}
        </Button>
      </div>
      {open && (
        <CardContent className="pt-4 pb-4 text-sm text-muted-foreground space-y-3">
          <p>
            <strong className="text-foreground">Left menu (or top chips on phone)</strong> — switch between areas: overview,
            stock, sales, and settings.
          </p>
          <p>
            <strong className="text-foreground">“Your company”</strong> in the top bar — pick which business you are working
            in (multi-company accounts).
          </p>
          <p>
            <strong className="text-foreground">Account</strong> — sign out or switch dark/light mode.
          </p>
          <p className="text-xs border-t border-border pt-3">
            To use <strong className="text-foreground">your own logo file</strong>, save a PNG or JPG as{" "}
            <code className="rounded bg-muted px-1 py-0.5 text-[11px]">frontend/public/hyglow-logo.png</code> (export from your
            PDF). The app loads that first automatically.
          </p>
        </CardContent>
      )}
    </Card>
  );
}
