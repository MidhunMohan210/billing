import { useEffect, useRef, useState } from "react";
import { Building2, ChevronDown, CircleUserRound, LogOut, Menu, Store } from "lucide-react";

export function AppHeader({
  user,
  companyName,
  branchName,
  onOpenWorkspace,
  workspaceOpen,
  mobileRailOpen,
  onToggleMobileNavigation,
  onLogout,
  loggingOut,
  logoutError,
}) {
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);
  const initials = user.name?.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "U";

  useEffect(() => {
    if (!profileOpen) return;
    function closeProfile(event) {
      if (!profileRef.current?.contains(event.target)) setProfileOpen(false);
    }
    function closeProfileOnEscape(event) {
      if (event.key === "Escape") setProfileOpen(false);
    }
    document.addEventListener("pointerdown", closeProfile);
    document.addEventListener("keydown", closeProfileOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeProfile);
      document.removeEventListener("keydown", closeProfileOnEscape);
    };
  }, [profileOpen]);

  return (
    <header className="flex h-[61px] items-center gap-[15px] bg-[#1d2d40] px-[30px] text-[#edf4fb] shadow-[inset_0_-1px_rgb(255_255_255/16%)] max-[1250px]:gap-[11px] max-[1250px]:px-[18px] max-[600px]:h-auto max-[600px]:min-h-[58px] max-[600px]:flex-wrap max-[600px]:gap-2 max-[600px]:px-[13px] max-[600px]:py-[9px]">
      <button
        className="hidden cursor-pointer place-items-center max-[600px]:grid max-[600px]:h-8 max-[600px]:w-[27px]"
        type="button"
        onClick={onToggleMobileNavigation}
        aria-label={mobileRailOpen ? "Close navigation" : "Open navigation"}
      ><Menu size={21} /></button>
      <div className="shrink-0 whitespace-nowrap text-sm font-extrabold tracking-[.16em] max-[800px]:text-xs max-[600px]:text-[11px]">RETAIL <span className="text-[#c1cbd8]">BILLING</span></div>
      <span className="h-[29px] border-l border-[#526173] max-[800px]:hidden" aria-hidden="true" />
      <button type="button" onClick={onOpenWorkspace} aria-label="Switch workspace" aria-haspopup="dialog" aria-expanded={workspaceOpen} className="flex min-w-0 cursor-pointer items-center gap-2.5 rounded-md px-1 text-[#e6edf6] hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white max-[600px]:order-5 max-[600px]:w-full" title="Switch workspace">
        <span className="flex min-w-0 items-center gap-[7px] text-xs font-semibold max-[600px]:flex-1">
          <Building2 className="shrink-0" size={15} aria-hidden="true" />
          <span className="max-w-[115px] overflow-hidden text-ellipsis whitespace-nowrap max-[800px]:max-w-[95px] max-[600px]:max-w-none">{companyName}</span>
        </span>
        <span className="h-4 border-l border-white/20" aria-hidden="true" />
        <span className="flex min-w-0 items-center gap-[7px] text-xs font-semibold max-[600px]:flex-1">
          <Store className="shrink-0" size={15} aria-hidden="true" />
          <span className="max-w-[115px] overflow-hidden text-ellipsis whitespace-nowrap max-[800px]:max-w-[95px] max-[600px]:max-w-none">{branchName}</span>
        </span>
      </button>
      <div className="flex-1" />
      <div ref={profileRef} className="relative max-[600px]:ml-auto">
        <button
          className="flex cursor-pointer items-center gap-2 text-[13px] font-semibold"
          type="button"
          aria-haspopup="menu"
          aria-expanded={profileOpen}
          onClick={() => setProfileOpen((open) => !open)}
        >
          <span className="grid size-8 place-items-center rounded-full bg-[#f2f5f8] text-[11px] font-extrabold text-[#29425e] max-[600px]:size-[29px]">{initials}</span>
          <span className="max-[800px]:hidden">{user.name}</span>
          <ChevronDown size={14} />
        </button>
        {profileOpen && <div className="absolute top-[calc(100%+10px)] right-0 z-50 min-w-[230px] rounded-lg border border-[#dce5ed] bg-white p-1.5 text-[#29425e] shadow-[0_12px_32px_rgb(15_35_55/20%)]" role="menu">
          <div className="flex items-start gap-2.5 border-b border-[#e7edf2] px-2.5 py-2.5">
            <CircleUserRound className="mt-0.5 shrink-0" size={16} />
            <span className="min-w-0"><strong className="block text-xs">Profile</strong><small className="block overflow-hidden text-ellipsis whitespace-nowrap text-[11px] text-[#7b8da2]">{user.email}</small></span>
          </div>
          <button className="mt-1 flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs font-semibold hover:bg-accent disabled:opacity-50" type="button" role="menuitem" onClick={onLogout} disabled={loggingOut}><LogOut size={15} />{loggingOut ? "Signing out…" : "Sign out"}</button>
          {logoutError && <p className="px-2.5 py-2 text-xs text-[#ad4438]" role="alert">{logoutError}</p>}
        </div>}
      </div>
    </header>
  );
}
