import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { EllipsisVertical, Power, RotateCcw, Star } from "lucide-react";
import { Button } from "@/components/ui/button";

export function StatusActionMenu({ record, disabled = false, disabledReason, onSelect, onMakeDefault }) {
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
    left: Math.max(8, Math.min(triggerRect.right - 176, window.innerWidth - 184)),
    top: triggerRect.bottom + 5,
  } : undefined;

  return <>
    <Button
      ref={triggerRef}
      variant="ghost"
      size="icon-sm"
      aria-label={`More actions for ${record.company_name ?? record.branch_name}`}
      aria-haspopup="menu"
      aria-expanded={open}
      onClick={() => setOpen((current) => !current)}
    >
      <EllipsisVertical aria-hidden="true" />
    </Button>
    {open && triggerRect && createPortal(
      <div ref={menuRef} className="fixed z-[90] min-w-[176px] rounded-[9px] border border-[#e2e8f0] bg-white p-[7px] shadow-[0_10px_28px_rgb(23_52_84/18%)]" role="menu" style={menuStyle}>
        {onMakeDefault && <button
          type="button"
          role="menuitem"
          className="flex min-h-[36px] w-full cursor-pointer items-center gap-2 rounded-[5px] px-2 py-2 text-left text-[13px] font-medium text-[#1e293b] outline-none hover:bg-accent focus-visible:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
          disabled={record.is_default || isInactive}
          title={record.is_default ? "This branch is already the default" : isInactive ? "Reactivate the branch before making it default" : undefined}
          onClick={() => {
            if (record.is_default || isInactive) return;
            setOpen(false);
            onMakeDefault(record);
          }}
        >
          <Star className="size-4" aria-hidden="true" /> Make default
        </button>}
        <button
          type="button"
          role="menuitem"
          className="flex min-h-[36px] w-full cursor-pointer select-none items-center gap-2 rounded-[5px] px-2 py-2 text-left text-[13px] font-medium text-[#1e293b] outline-none hover:bg-accent hover:text-[#0f172a] focus-visible:bg-accent disabled:cursor-not-allowed disabled:opacity-40 [&_svg]:size-[15px]"
          disabled={disabled}
          title={disabled ? disabledReason : undefined}
          onClick={() => {
            if (disabled) return;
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

