import { LoaderCircle } from "lucide-react";

export function PageLoader({ message }) {
  return (
    <div className="flex h-full min-h-0 flex-1 flex-col items-center justify-center gap-3 px-6 py-12 text-center" role="status" aria-label={message || "Loading"}>
      <LoaderCircle className="size-7 animate-spin text-primary motion-reduce:animate-none" aria-hidden="true" />
      {message && <p className="text-sm text-[#71829b]">{message}</p>}
    </div>
  );
}
