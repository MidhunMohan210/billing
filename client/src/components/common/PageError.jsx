import { RefreshCw, Unplug } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PageError({ title = "Something went wrong", description = "Check your connection and try again.", onRetry }) {
  return (
    <div className="flex h-full min-h-0 flex-1 flex-col items-center justify-center px-6 py-12 text-center" role="alert">
      <div className="mb-5 grid size-14 place-items-center rounded-2xl bg-accent text-primary">
        <Unplug className="size-6" strokeWidth={1.75} aria-hidden="true" />
      </div>
      <h2 className="text-xl font-semibold tracking-tight text-[#23354d]">{title}</h2>
      <p className="mt-2 max-w-sm text-sm leading-6 text-[#71829b]">{description}</p>
      <Button type="button" className="mt-6" onClick={onRetry}>
        <RefreshCw aria-hidden="true" /> Try again
      </Button>
    </div>
  );
}
