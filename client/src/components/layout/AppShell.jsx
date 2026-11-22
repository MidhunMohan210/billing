import { useEffect, useRef, useState } from "react";
import {
  BadgeIndianRupee,
  BarChart3,
  BriefcaseBusiness,
  Building2,
  Check,
  ChevronDown,
  ChevronRight,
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
import {
  MASTER_ITEMS,
  REPORT_ITEMS,
  TRANSACTION_ITEMS,
} from "@/lib/navigation";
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
const MENU_TONES = [
  "bg-[#dce4ec] text-[#64748b]",
  "bg-[#e8f0fb] text-[#3d6ba8]",
  "bg-[#fff0e3] text-[#a86732]",
  "bg-[#f0eafb] text-[#7b5fa8]",
];

function allowed(user, kind, id) {
  const list = kind === "master" ? user.allowed_masters : user.allowed_modules;
  return !Array.isArray(list) || list.includes(id);
}

export function AppShell({
  user,
  companies,
  companyId,
  onCompanyChange,
  branches,
  branchId,
  onBranchChange,
  section,
  master,
  onNavigate,
  onLogout,
  loggingOut,
  logoutError,
  children,
}) {
  const [sidebarFlyout, setSidebarFlyout] = useState(null);
  const [workspacePicker, setWorkspacePicker] = useState(null);
  const [flyoutTop, setFlyoutTop] = useState(160);
  const workspaceButtonRef = useRef(null);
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
      const activeButton =
        sidebarFlyout === "workspace"
          ? workspaceButtonRef.current
          : mastersButtonRef.current;
      if (
        !activeButton?.contains(event.target) &&
        !flyoutRef.current?.contains(event.target)
      ) {
        setSidebarFlyout(null);
        setWorkspacePicker(null);
      }
    }
    function closeEscape(event) {
      if (event.key === "Escape") {
        setSidebarFlyout(null);
        setWorkspacePicker(null);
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
    setWorkspacePicker(null);
    setSidebarFlyout((current) => (current === name ? null : name));
  }

  function go(module) {
    setTopMenu(null);
    setSidebarFlyout(null);
    setWorkspacePicker(null);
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
    setWorkspacePicker(null);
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
    "grid h-[59px] w-[59px] cursor-pointer place-items-center border border-l-0 border-white/10 text-[#bfd1e7] transition-colors hover:bg-white/10 hover:text-white max-[800px]:h-[52px]";
  const isCompanyPicker = workspacePicker === "company";
  const workspaceOptions = isCompanyPicker ? companies : branches;
  const selectedWorkspaceId = isCompanyPicker ? companyId : branchId;
  const WorkspaceIcon = isCompanyPicker ? Building2 : Store;

  function selectWorkspaceOption(id) {
    if (isCompanyPicker) onCompanyChange(id);
    else onBranchChange(id);
    setWorkspacePicker(null);
  }

  return (
    <div className="grid min-h-dvh grid-cols-[59px_minmax(0,1fr)] bg-white font-sans text-[#23354d] max-[600px]:block">
      <aside
        className={cn(
          "sticky top-0 z-30 flex h-dvh w-[59px] flex-col overflow-hidden border-r border-white/10 bg-[#123154] max-[600px]:fixed max-[600px]:left-0 max-[600px]:-translate-x-full max-[600px]:transition-transform max-[600px]:shadow-[7px_0_18px_#13233d20]",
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
          <button
            ref={workspaceButtonRef}
            className={cn(
              railLinkClass,
              sidebarFlyout === "workspace" && "bg-white/10 text-white",
            )}
            type="button"
            onClick={() => toggleSidebarFlyout("workspace", workspaceButtonRef)}
            title="Workspace"
            aria-label="Workspace"
            aria-expanded={sidebarFlyout === "workspace"}
            aria-controls="workspace-flyout"
          >
            <BriefcaseBusiness size={19} />
          </button>
          {masters.length > 0 && (
            <button
              ref={mastersButtonRef}
              className={cn(
                railLinkClass,
                (section === "masters" || sidebarFlyout === "masters") &&
                  "bg-white/10 text-white",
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
                section === "settings" && "bg-white/10 text-white",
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

      {sidebarFlyout === "workspace" && (
        <div
          id="workspace-flyout"
          ref={flyoutRef}
          className="fixed left-[59px] z-45 w-80 max-w-[calc(100vw-68px)] rounded-r-[9px] border border-[#e5eaf0] bg-white px-3 pt-[18px] pb-3 shadow-[7px_11px_23px_rgb(23_52_84/12%)] max-[600px]:w-[min(310px,calc(100vw-59px))] max-[600px]:p-4"
          style={{ top: flyoutTop }}
          aria-label="Workspace menu"
        >
          <div className="px-2 pb-3 text-[11px] font-extrabold tracking-[.06em] text-[#8b9db6] uppercase">
            Context
          </div>
          <div className="grid">
            <button
              type="button"
              className={cn(
                "grid h-[52px] min-w-0 cursor-pointer grid-cols-[34px_minmax(0,1fr)_20px] items-center gap-2 rounded-lg px-3 text-left text-sm font-semibold text-[#293e59] transition-colors hover:bg-[#ebeff3] hover:text-[#253b53]",
                workspacePicker === "company" && "bg-[#dce4ec] text-[#253b53]",
              )}
              onClick={() =>
                setWorkspacePicker((current) =>
                  current === "company" ? null : "company",
                )
              }
              aria-expanded={workspacePicker === "company"}
            >
              <span className="grid place-items-center text-[#64748b]">
                <Building2 size={19} aria-hidden="true" />
              </span>
              <span>Switch Company</span>
              <ChevronRight
                className="justify-self-end"
                size={18}
                aria-hidden="true"
              />
            </button>
            <button
              type="button"
              className={cn(
                "grid h-[52px] min-w-0 cursor-pointer grid-cols-[34px_minmax(0,1fr)_20px] items-center gap-2 rounded-lg px-3 text-left text-sm font-semibold text-[#293e59] transition-colors hover:bg-[#ebeff3] hover:text-[#253b53] disabled:cursor-not-allowed disabled:opacity-50",
                workspacePicker === "branch" && "bg-[#dce4ec] text-[#253b53]",
              )}
              onClick={() =>
                setWorkspacePicker((current) =>
                  current === "branch" ? null : "branch",
                )
              }
              aria-expanded={workspacePicker === "branch"}
              disabled={!branches.length}
            >
              <span className="grid place-items-center text-[#64748b]">
                <Store size={19} aria-hidden="true" />
              </span>
              <span>Switch Branch</span>
              <ChevronRight
                className="justify-self-end"
                size={18}
                aria-hidden="true"
              />
            </button>
          </div>
          {workspacePicker && (
            <div
              className="absolute top-0 left-[calc(100%+8px)] w-[280px] rounded-[9px] border border-[#e5eaf0] bg-white p-[15px] shadow-[7px_11px_23px_rgb(23_52_84/14%)] max-[800px]:static max-[800px]:mt-2.5 max-[800px]:w-full max-[800px]:shadow-none"
              aria-label={`Select ${workspacePicker}`}
            >
              <div className="px-2 pb-[11px] text-[11px] font-extrabold tracking-[.03em] text-[#8b9db6] uppercase">
                Select {isCompanyPicker ? "Company" : "Branch"}
              </div>
              <div className="grid gap-[5px]">
                {workspaceOptions.map((option) => {
                  const id = String(option._id ?? option.id);
                  const label = isCompanyPicker
                    ? (option.company_name ?? option.name)
                    : (option.branch_name ?? option.name);
                  const isSelected = id === selectedWorkspaceId;
                  return (
                    <button
                      key={id}
                      type="button"
                      className={cn(
                        "grid min-h-[45px] min-w-0 cursor-pointer grid-cols-[34px_minmax(0,1fr)_18px] items-center gap-2 rounded-lg px-[9px] py-1.5 text-left text-[13px] font-semibold text-[#173454] transition-colors hover:bg-[#ebeff3]",
                        isSelected && "bg-[#dce4ec] text-[#253b53]",
                      )}
                      onClick={() => selectWorkspaceOption(id)}
                    >
                      <span
                        className={cn(
                          "grid size-[31px] place-items-center rounded-[7px] bg-[#eef3fa] text-[#64748b]",
                          isSelected && "bg-[#ebeff3] text-[#253b53]",
                        )}
                      >
                        <WorkspaceIcon size={17} aria-hidden="true" />
                      </span>
                      <span>{label}</span>
                      {isSelected && <Check size={16} aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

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
                    "flex min-w-0 cursor-pointer items-center gap-2.5 rounded-md p-[9px] text-left text-xs font-semibold text-[#173454] transition-colors hover:bg-[#ebeff3] hover:text-[#253b53]",
                    active &&
                      "bg-[#dce4ec] text-[#253b53] shadow-[inset_0_0_0_1px_#cbd6e1]",
                  )}
                  onClick={() => goMaster(item.id)}
                >
                  <span
                    className={cn(
                      "grid size-[26px] shrink-0 place-items-center rounded-[5px] bg-[#f3f6fa] text-[#64748b]",
                      active && "bg-[#ebeff3] text-[#253b53]",
                    )}
                  >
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
                section === "dashboard" && "border-[#253b53]",
              )}
            >
              <button
                className="flex shrink-0 cursor-pointer items-center px-[13px] pt-[3px] text-sm font-bold whitespace-nowrap text-[#315578] transition-colors hover:text-[#253b53] max-[1250px]:px-[9px] max-[800px]:text-xs"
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
                    "border-[#253b53]",
                )}
              >
                <button
                  className="flex shrink-0 cursor-pointer items-center px-[13px] pt-[3px] text-sm font-bold whitespace-nowrap text-[#315578] transition-colors hover:text-[#253b53] max-[1250px]:px-[9px] max-[800px]:text-xs [&_svg]:ml-1.5"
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
                  section === "reports" && "border-[#253b53]",
                )}
              >
                <button
                  className="flex shrink-0 cursor-pointer items-center px-[13px] pt-[3px] text-sm font-bold whitespace-nowrap text-[#315578] transition-colors hover:text-[#253b53] max-[1250px]:px-[9px] max-[800px]:text-xs [&_svg]:ml-1.5"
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
          <div className="ml-auto flex items-center gap-[9px] bg-white pl-[9px] max-[800px]:pl-1">
            {allowed(user, "module", "sales") && (
              <button
                className="flex h-[42px] cursor-not-allowed items-center gap-1 rounded-[5px] bg-[#0eb39e] px-[15px] font-bold whitespace-nowrap text-white shadow-[0_2px_5px_#142d4d1f] max-[800px]:h-[35px] max-[800px]:px-[9px] max-[800px]:text-[11px] max-[600px]:w-[33px] max-[600px]:justify-center max-[600px]:overflow-hidden max-[600px]:px-0 max-[600px]:text-[0px]"
                type="button"
                title="New sales will be available when Sales is implemented"
                disabled
              >
                <Plus className="shrink-0" size={16} />
                New sale
              </button>
            )}
          </div>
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
                    (item, index) => {
                      const Icon = TRANSACTION_ICONS[item.id] ?? BarChart3;
                      return (
                        <button
                          className="flex min-w-0 cursor-pointer items-center gap-[11px] rounded-md p-2.5 text-left transition-colors hover:bg-[#ebeff3] focus-visible:bg-[#ebeff3] focus-visible:outline-none"
                          key={item.id}
                          type="button"
                          onClick={() => go(item.id)}
                        >
                          <span
                            className={cn(
                              "grid size-9 shrink-0 place-items-center rounded-[7px]",
                              MENU_TONES[index % 4],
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
              "h-full min-h-0 overflow-hidden pt-0 max-[800px]:pt-0 max-[600px]:pt-0",
          )}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
