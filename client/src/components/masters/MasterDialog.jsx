import { useEffect } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function MasterDialog({ title, description, onClose, children }) {
  useEffect(() => {
    function closeOnEscape(event) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-80 grid place-items-center bg-[rgb(15_31_49/50%)] p-6 backdrop-blur-[2px] max-[600px]:items-end max-[600px]:p-0" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="flex max-h-[min(88dvh,900px)] w-[min(100%,780px)] flex-col overflow-hidden rounded-xl border border-[#d3dee8] bg-white shadow-[0_24px_70px_rgb(12_31_50/28%)] max-[600px]:max-h-[92dvh] max-[600px]:rounded-b-none" role="dialog" aria-modal="true" aria-labelledby="master-dialog-title">
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-[#e2e9ef] bg-[#f8fafc] px-[22px] py-5 max-[600px]:px-4 max-[600px]:py-[17px] [&_h2]:text-[19px] [&_h2]:font-extrabold [&_h2]:text-[#23354d] [&_h2]:capitalize [&_p]:mt-[5px] [&_p]:text-xs [&_p]:text-[#71829b]">
          <div>
            <h2 id="master-dialog-title">{title}</h2>
            {description && <p>{description}</p>}
          </div>
          <Button className="shrink-0 text-[#667a91]" type="button" variant="ghost" size="icon" onClick={onClose} aria-label="Close dialog"><X aria-hidden="true" /></Button>
        </header>
        <div className="min-h-0 overflow-y-auto p-[23px] max-[600px]:px-4 max-[600px]:py-[18px]">{children}</div>
      </section>
    </div>
  );
}

export function ConfirmationDialog({ title, description, confirmLabel, destructive = false, pending, error, onCancel, onConfirm }) {
  return (
    <MasterDialog title={title} description={description} onClose={onCancel}>
      {error && <p className="rounded-md border border-[#efcbc6] bg-[#fff3f1] px-3 py-2.5 text-xs text-[#ad4438]" role="alert">{error}</p>}
      <div className="flex items-center justify-end gap-2 pt-0.5 max-[600px]:flex-col-reverse max-[600px]:items-stretch max-[600px]:[&_button]:w-full">
        <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>Cancel</Button>
        <Button className={destructive ? undefined : "bg-primary text-primary-foreground hover:bg-primary/90"} type="button" variant={destructive ? "destructive" : "default"} onClick={onConfirm} disabled={pending}>
          {pending ? "Saving…" : confirmLabel}
        </Button>
      </div>
    </MasterDialog>
  );
}
