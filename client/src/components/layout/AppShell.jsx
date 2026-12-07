import { useEffect, useRef, useState } from "react";
import {
  BadgeIndianRupee,
  BarChart3,
  Building2,
  ChevronDown,
  CreditCard,
  Layers3,
  Package,
  Percent,
  Plus,
  ReceiptText,
  RotateCcw,
  Settings2,
  ShoppingBag,
  Store,
  Tags,
  Users,
  Wallet,
} from "lucide-react";
import { AppHeader } from "@/components/layout/AppHeader";
import { WorkspaceDialog } from "@/components/layout/WorkspaceDialog";
import {
  MASTER_ITEMS,
  REPORT_ITEMS,
  TRANSACTION_ITEMS,
} from "@/constants/navigation";
import { cn } from "@/lib/utils";

const MASTER_ICONS = {
  company: Building2,
  branch: Store,
  users: Users,
  category: Layers3,
  brand: Tags,
  tax: Percent,
  "price-level": BadgeIndianRupee,
  party: Users,
  "payment-account": Wallet,
};
const TRANSACTION_ICONS = {
  sales: ShoppingBag,
  purchase: Package,
  "sales-return": RotateCcw,
  "purchase-return": RotateCcw,
  receipt: ReceiptText,
  payment: CreditCard,
};
const MENU_TONE = "bg-accent text-primary";

function allowed(user, kind, id) {
  const list = kind === "master" ? user.allowed_masters : user.allowed_modules;
  return !Array.isArray(list) || list.includes(id);
}

export function AppShell({
  user,
  companies,
  companyId,
  branches,
  branchId,
  onSwitchWorkspace,
  section,
  master,
  onNavigate,
  onLogout,
  loggingOut,
  logoutError,
  children,
}) {
  const [sidebarFlyout, setSidebarFlyout] = useState(null);
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [workspaceSwitching, setWorkspaceSwitching] = useState(false);
  const [flyoutTop, setFlyoutTop] = useState(160);
  const mastersButtonRef = useRef(null);
  const flyoutRef = useRef(null);
  const [topMenu, setTopMenu] = useState(null);
  const [mobileRailOpen, setMobileRailOpen] = useState(false);
  const masters = MASTER_ITEMS.filter(
    (item) => item.id !== "units" && allowed(user, "master", item.id),
  );
  const transactions = TRANSACTION_ITEMS.filter((item) =>
    allowed(user, "module", item.id),
  );
  const reports = REPORT_ITEMS.filter((item) =>
    allowed(user, "module", item.id),
  );
  const topMenuItems = topMenu === "transactions" ? transactions : reports;

  useEffect(() => {
    if (!sidebarFlyout) return;
    function closeOutside(event) {
      const activeButton = mastersButtonRef.current;
      if (
        !activeButton?.contains(event.target) &&
        !flyoutRef.current?.contains(event.target)
      ) {
        setSidebarFlyout(null);
      }
    }
    function closeEscape(event) {
      if (event.key === "Escape") {
        setSidebarFlyout(null);
      }
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeEscape);
    };
  }, [sidebarFlyout]);

  function toggleSidebarFlyout(name, buttonRef) {
    if (sidebarFlyout !== name && buttonRef.current)
      setFlyoutTop(
        Math.max(
          70,
          Math.min(
            buttonRef.current.getBoundingClientRect().top,
            window.innerHeight - 135,
          ),
        ),
      );
    setSidebarFlyout((current) => (current === name ? null : name));
  }

  function go(module) {
    setTopMenu(null);
    setSidebarFlyout(null);
    setMobileRailOpen(false);
    onNavigate(
      module === "masters"
        ? "/dashboard/masters/company"
        : `/dashboard/${module}`,
    );
  }

  function goMaster(item) {
    setTopMenu(null);
    setSidebarFlyout(null);
    setMobileRailOpen(false);
    onNavigate(`/dashboard/masters/${item}`);
  }

  const selectedCompany = companies.find(
    (company) => String(company._id ?? company.id) === companyId,
  );
  const selectedBranch = branches.find(
    (branch) => String(branch._id ?? branch.id) === branchId,
  );
  const isMasterList =
    section === "masters" && (master === "company" || master === "branch");
  const railLinkClass =
    "grid h-[59px] w-[59px] cursor-pointer place-items-center border border-l-0 border-white/10 text-[#bfd1e7] transition-colors hover:bg-primary/80 hover:text-white max-[800px]:h-[52px]";

  return (
    <>
    <div inert={workspaceOpen ? true : undefined} className="grid min-h-dvh grid-cols-[59px_minmax(0,1fr)] bg-background font-sans text-[#23354d] max-[600px]:block">
      <aside
        className={cn(
          "sticky top-0 z-30 flex h-dvh w-[59px] flex-col overflow-hidden border-r border-white/10 bg-[#142f50] max-[600px]:fixed max-[600px]:left-0 max-[600px]:-translate-x-full max-[600px]:transition-transform max-[600px]:shadow-[7px_0_18px_#13233d20]",
          mobileRailOpen && "max-[600px]:translate-x-0",
        )}
        aria-label="Sidebar navigation"
      >
        <button
          className="grid h-[61px] w-[59px] cursor-pointer place-items-center"
          type="button"
          onClick={() => go("dashboard")}
          aria-label="Retail Billing dashboard"
        >
          <img
            className="size-[27px] object-contain brightness-0 invert"
            src="/images/retail-billing-logo.png"
            alt=""
          />
        </button>
        <div className="grid min-h-0 gap-0 overflow-hidden pt-2">
          {masters.length > 0 && (
            <button
              ref={mastersButtonRef}
              className={cn(
                railLinkClass,
                (section === "masters" || sidebarFlyout === "masters") &&
                  "bg-primary text-white",
              )}
              type="button"
              onClick={() => toggleSidebarFlyout("masters", mastersButtonRef)}
              title="Masters"
              aria-label="Masters"
              aria-expanded={sidebarFlyout === "masters"}
              aria-controls="masters-flyout"
            >
              <Layers3 size={19} />
            </button>
          )}
        </div>
        <div className="mt-auto pb-[11px]">
          {allowed(user, "module", "settings") && (
            <button
              className={cn(
                railLinkClass,
                section === "settings" && "bg-primary text-white",
              )}
              type="button"
              onClick={() => go("settings")}
              title="Settings"
              aria-label="Settings"
            >
              <Settings2 size={19} />
            </button>
          )}
        </div>
      </aside>

      {sidebarFlyout === "masters" && (
        <div
          id="masters-flyout"
          ref={flyoutRef}
          className="fixed left-[59px] z-45 max-h-[calc(100dvh-81px)] w-[390px] max-w-[calc(100vw-68px)] overflow-y-auto rounded-r-[9px] border border-[#e5eaf0] bg-white p-[22px] shadow-[7px_11px_23px_rgb(23_52_84/12%)] max-[600px]:max-h-[calc(100dvh-68px)] max-[600px]:w-[min(310px,calc(100vw-59px))] max-[600px]:p-4"
          style={{ top: flyoutTop }}
          aria-label="Masters menu"
        >
          <div className="px-[7px] pt-0.5 pb-3.5 text-[11px] font-extrabold tracking-[.12em] text-[#173454] uppercase">
            Masters
          </div>
          <div className="grid grid-cols-2 gap-x-[18px] gap-y-2 max-[600px]:grid-cols-1">
            {masters.map((item) => {
              const Icon = MASTER_ICONS[item.id];
              const active = section === "masters" && master === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={cn(
                    "flex min-w-0 cursor-pointer items-center gap-2.5 rounded-md p-[9px] text-left text-xs font-semibold text-[#173454] transition-colors hover:bg-accent hover:text-primary",
                    active &&
                      "bg-accent text-primary shadow-[inset_0_0_0_1px_#bfdbfe]",
                  )}
                  onClick={() => goMaster(item.id)}
                >
                  <span className="grid size-[26px] shrink-0 place-items-center rounded-[5px] bg-accent text-primary">
                    <Icon size={16} />
                  </span>
                  <span>{item.id === "users" ? "Users" : item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div
        className={cn(
          "min-w-0",
          isMasterList &&
            "grid h-dvh grid-rows-[auto_auto_minmax(0,1fr)] overflow-hidden",
        )}
      >
        <AppHeader
          user={user}
          companyName={
            selectedCompany?.company_name ??
            selectedCompany?.name ??
            "No company"
          }
          branchName={
            selectedBranch?.branch_name ?? selectedBranch?.name ?? "No branch"
          }
          onOpenWorkspace={() => { setSidebarFlyout(null); setWorkspaceOpen(true); }}
          workspaceOpen={workspaceOpen}
          mobileRailOpen={mobileRailOpen}
          onToggleMobileNavigation={() => {
            setSidebarFlyout(null);
            setMobileRailOpen((open) => !open);
          }}
          onLogout={onLogout}
          loggingOut={loggingOut}
          logoutError={logoutError}
        />

        <nav
          className="relative z-20 flex h-[61px] items-stretch gap-2 border-b border-[#d9e4ef] bg-white px-[30px] shadow-[0_5px_14px_rgb(23_52_84/12%)] max-[1250px]:gap-[7px] max-[1250px]:px-4 max-[800px]:h-[53px] max-[600px]:px-[9px]"
          aria-label="Main modules"
        >
          <div className="flex min-w-0 items-stretch gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <div
              className={cn(
                "flex shrink-0 items-stretch border-b-[3px] border-transparent",
                section === "dashboard" && "border-primary",
              )}
            >
              <button
                className="flex shrink-0 cursor-pointer items-center px-[13px] pt-[3px] text-sm font-bold whitespace-nowrap text-[#315578] transition-colors hover:text-primary max-[1250px]:px-[9px] max-[800px]:text-xs"
                type="button"
                onClick={() => go("dashboard")}
                aria-current={section === "dashboard" ? "page" : undefined}
              >
                Dashboard
              </button>
            </div>
            {transactions.length > 0 && (
              <div
                className={cn(
                  "flex shrink-0 items-stretch border-b-[3px] border-transparent",
                  transactions.some((item) => item.id === section) &&
                    "border-primary",
                )}
              >
                <button
                  className="flex shrink-0 cursor-pointer items-center px-[13px] pt-[3px] text-sm font-bold whitespace-nowrap text-[#315578] transition-colors hover:text-primary max-[1250px]:px-[9px] max-[800px]:text-xs [&_svg]:ml-1.5"
                  type="button"
                  onClick={() =>
                    setTopMenu(
                      topMenu === "transactions" ? null : "transactions",
                    )
                  }
                  aria-expanded={topMenu === "transactions"}
                >
                  Transactions <ChevronDown size={14} />
                </button>
              </div>
            )}
            {allowed(user, "module", "reports") && (
              <div
                className={cn(
                  "flex shrink-0 items-stretch border-b-[3px] border-transparent",
                  section === "reports" && "border-primary",
                )}
              >
                <button
                  className="flex shrink-0 cursor-pointer items-center px-[13px] pt-[3px] text-sm font-bold whitespace-nowrap text-[#315578] transition-colors hover:text-primary max-[1250px]:px-[9px] max-[800px]:text-xs [&_svg]:ml-1.5"
                  type="button"
                  onClick={() =>
                    setTopMenu(topMenu === "reports" ? null : "reports")
                  }
                  aria-expanded={topMenu === "reports"}
                >
                  Reports <ChevronDown size={14} />
                </button>
              </div>
            )}
          </div>
          {/* <div className="ml-auto flex items-center gap-[9px] bg-white pl-[9px] max-[800px]:pl-1">
            {allowed(user, "module", "sales") && (
              <button
                className="flex h-[42px] cursor-not-allowed items-center gap-1 rounded-[5px] bg-primary px-[15px] font-bold whitespace-nowrap text-white shadow-[0_2px_5px_#142d4d1f] max-[800px]:h-[35px] max-[800px]:px-[9px] max-[800px]:text-[11px] max-[600px]:w-[33px] max-[600px]:justify-center max-[600px]:overflow-hidden max-[600px]:px-0 max-[600px]:text-[0px]"
                type="button"
                title="New sales will be available when Sales is implemented"
                disabled
              >
                <Plus className="shrink-0" size={16} />
                New sale
              </button>
            )}
          </div> */}
          {topMenu && (
            <div
              className="absolute top-[57px] left-[117px] z-40 w-[min(549px,calc(100vw-162px))] rounded-lg border border-[#d9e4ef] bg-white p-4 shadow-[0_14px_34px_#142d4d2b] max-[600px]:top-[49px] max-[600px]:left-[9px] max-[600px]:w-[min(549px,calc(100vw-18px))] max-[600px]:p-[11px]"
              aria-label={`${topMenu} menu`}
            >
              <div className="px-1 pb-[11px] text-[11px] font-extrabold tracking-[.12em] text-[#778aa2] uppercase">
                {topMenu === "transactions" ? "Transactions" : "Reports"}
              </div>
              {topMenuItems.length ? (
                <div className="grid grid-cols-2 gap-1.5 max-[600px]:max-h-[60vh] max-[600px]:grid-cols-1 max-[600px]:overflow-y-auto">
                  {topMenuItems.map(
                    (item) => {
                      const Icon = TRANSACTION_ICONS[item.id] ?? BarChart3;
                      return (
                        <button
                          className="flex min-w-0 cursor-pointer items-center gap-[11px] rounded-md p-2.5 text-left transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
                          key={item.id}
                          type="button"
                          onClick={() => go(item.id)}
                        >
                          <span
                            className={cn(
                              "grid size-9 shrink-0 place-items-center rounded-[7px]",
                              MENU_TONE,
                            )}
                          >
                            <Icon size={18} />
                          </span>
                          <span>
                            <strong className="block text-[13px] text-[#29425e]">
                              {item.label}
                            </strong>
                            <small className="mt-0.5 block overflow-hidden text-[11px] text-ellipsis whitespace-nowrap text-[#7c8ba0]">
                              {item.description}
                            </small>
                          </span>
                        </button>
                      );
                    },
                  )}
                </div>
              ) : (
                <p className="px-1 py-4 text-xs text-[#7c8ba0]">
                  No report routes are available yet.
                </p>
              )}
            </div>
          )}
        </nav>

        <main
          className={cn(
            "min-h-[calc(100dvh-122px)] px-[34px] pt-[35px] pb-[45px] max-[800px]:min-h-[calc(100dvh-114px)] max-[800px]:px-[23px] max-[800px]:py-[27px] max-[600px]:px-3.5 max-[600px]:pt-[23px] max-[600px]:pb-8",
            isMasterList &&
              "h-full min-h-0 overflow-hidden pt-0 pb-[16px] max-[800px]:pt-0 max-[800px]:pb-[16px] max-[600px]:pt-0 max-[600px]:pb-[12px]",
          )}
        >
          {!workspaceSwitching && children}
        </main>
      </div>
    </div>
    {workspaceOpen && <WorkspaceDialog companies={companies} companyId={companyId} branchId={branchId} onSwitch={onSwitchWorkspace} onSwitchingChange={setWorkspaceSwitching} onClose={() => setWorkspaceOpen(false)} />}
    </>
  );
}
