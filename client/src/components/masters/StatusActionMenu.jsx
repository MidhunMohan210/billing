import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { EllipsisVertical, Power, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function StatusActionMenu({ record, disabled = false, disabledReason, onSelect }) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const isInactive = record.is_active === false;

  useEffect(() => {
    if (!open) return undefined;

    const closeOutside = (event) => {
      if (!triggerRef.current?.contains(event.target) && !menuRef.current?.contains(event.target)) setOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const closeOnViewportChange = () => setOpen(false);
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    window.addEventListener("resize", closeOnViewportChange);
    window.addEventListener("scroll", closeOnViewportChange, true);
    menuRef.current?.querySelector("button:not(:disabled)")?.focus();

    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
      window.removeEventListener("resize", closeOnViewportChange);
      window.removeEventListener("scroll", closeOnViewportChange, true);
    };
  }, [open]);

  const triggerRect = open ? triggerRef.current?.getBoundingClientRect() : null;
  const menuStyle = triggerRect ? {
    left: Math.max(8, Math.min(triggerRect.right - 148, window.innerWidth - 156)),
    top: triggerRect.bottom + 5,
  } : undefined;

  return <>
    <Button
      ref={triggerRef}
      variant="ghost"
      size="icon-sm"
      aria-label={`More actions for ${record.company_name ?? record.branch_name ?? record.tax_name}`}
      aria-haspopup="menu"
      aria-expanded={open}
      onClick={() => setOpen((current) => !current)}
    >
      <EllipsisVertical aria-hidden="true" />
    </Button>
    {open && triggerRect && createPortal(
      <div ref={menuRef} className="fixed z-[90] min-w-[148px] rounded-[7px] border border-[#d5dfe8] bg-white p-[5px] shadow-[0_10px_28px_rgb(23_52_84/18%)]" role="menu" style={menuStyle}>
        <button
          type="button"
          role="menuitem"
          className={cn("flex min-h-[34px] w-full cursor-pointer select-none items-center gap-2 rounded-[5px] px-[9px] py-[7px] text-left text-xs font-semibold outline-none hover:bg-accent focus-visible:bg-accent disabled:cursor-not-allowed disabled:opacity-40 [&_svg]:size-[15px]", isInactive ? "text-[#315578] hover:text-[#173454]" : "text-[#a5483d] hover:bg-[#fff0ee] hover:text-[#953b31] focus-visible:bg-[#fff0ee] focus-visible:text-[#953b31]")}
          disabled={disabled}
          title={disabled ? disabledReason : undefined}
          onClick={() => {
            setOpen(false);
            onSelect(record);
          }}
        >
          {isInactive ? <RotateCcw aria-hidden="true" /> : <Power aria-hidden="true" />}
          {isInactive ? "Reactivate" : "Deactivate"}
        </button>
      </div>,
      document.body,
    )}
  </>;
}

