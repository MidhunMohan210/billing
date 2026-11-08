import { useEffect, useRef, useState } from "react";
import { BadgeIndianRupee, BarChart3, Bell, BriefcaseBusiness, Building2, ChevronDown, CircleUserRound, CreditCard, Layers3, LayoutDashboard, Menu, Package, Percent, Plus, ReceiptText, RotateCcw, Settings2, ShoppingBag, Store, Tags, Users, Wallet } from "lucide-react";
import { MASTER_ITEMS, REPORT_ITEMS, TRANSACTION_ITEMS } from "@/lib/navigation";

const MASTER_ICONS = { company: Building2, branch: Store, users: Users, category: Layers3, brand: Tags, tax: Percent, "price-level": BadgeIndianRupee, party: Users, "payment-account": Wallet };
const TRANSACTION_ICONS = { sales: ShoppingBag, purchase: Package, "sales-return": RotateCcw, "purchase-return": RotateCcw, receipt: ReceiptText, payment: CreditCard };

function allowed(user, kind, id) {
  const list = kind === "master" ? user.allowed_masters : user.allowed_modules;
  return !Array.isArray(list) || list.includes(id);
}

function ContextSelect({ id, label, icon: Icon, value, options, onChange, emptyLabel, getLabel }) {
  return (
    <label className="context-select" htmlFor={id}>
      <span className="context-select-icon"><Icon size={15} aria-hidden="true" /></span>
      <span className="context-select-content">
        <span className="context-select-label">{label}</span>
        <span className="context-select-control">
          <select id={id} aria-label={label} value={value} onChange={(event) => onChange(event.target.value)} disabled={!options.length}>
            {!options.length && <option value="">{emptyLabel}</option>}
            {options.map((option) => <option key={option._id ?? option.id} value={String(option._id ?? option.id)}>{getLabel(option)}</option>)}
          </select>
          <ChevronDown size={14} aria-hidden="true" />
        </span>
      </span>
    </label>
  );
}

export function AppShell({ user, companies, companyId, onCompanyChange, branches, branchId, onBranchChange, section, master, onNavigate, onLogout, loggingOut, logoutError, children }) {
  const [sidebarFlyout, setSidebarFlyout] = useState(null);
  const [flyoutTop, setFlyoutTop] = useState(160);
  const workspaceButtonRef = useRef(null);
  const mastersButtonRef = useRef(null);
  const flyoutRef = useRef(null);
  const [topMenu, setTopMenu] = useState(null);
  const [mobileRailOpen, setMobileRailOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const masters = MASTER_ITEMS.filter((item) => item.id !== "units" && allowed(user, "master", item.id));
  const transactions = TRANSACTION_ITEMS.filter((item) => allowed(user, "module", item.id));
  const reports = REPORT_ITEMS.filter((item) => allowed(user, "module", item.id));

  useEffect(() => {
    if (!sidebarFlyout) return;
    function closeOutside(event) {
      const activeButton = sidebarFlyout === "workspace" ? workspaceButtonRef.current : mastersButtonRef.current;
      if (!activeButton?.contains(event.target) && !flyoutRef.current?.contains(event.target)) setSidebarFlyout(null);
    }
    function closeEscape(event) { if (event.key === "Escape") setSidebarFlyout(null); }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeEscape);
    return () => { document.removeEventListener("pointerdown", closeOutside); document.removeEventListener("keydown", closeEscape); };
  }, [sidebarFlyout]);

  function toggleSidebarFlyout(name, buttonRef) {
    if (sidebarFlyout !== name && buttonRef.current) setFlyoutTop(Math.max(70, Math.min(buttonRef.current.getBoundingClientRect().top, window.innerHeight - 135)));
    setSidebarFlyout((current) => current === name ? null : name);
  }

  function go(module) {
    setTopMenu(null);
    setSidebarFlyout(null);
    setMobileRailOpen(false);
    onNavigate(module === "masters" ? "/dashboard/masters/company" : `/dashboard/${module}`);
  }

  function goMaster(item) {
    setTopMenu(null);
    setSidebarFlyout(null);
    setMobileRailOpen(false);
    onNavigate(`/dashboard/masters/${item}`);
  }

  const initials = user.name?.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "U";
  const selectedCompany = companies.find((company) => String(company._id ?? company.id) === companyId);
  const selectedBranch = branches.find((branch) => String(branch._id ?? branch.id) === branchId);

  return (
    <div className="app-shell">
      <aside className={`icon-rail ${mobileRailOpen ? "is-open" : ""}`} aria-label="Sidebar navigation">
        <button className="rail-brand" type="button" onClick={() => go("dashboard")} aria-label="Retail Billing dashboard"><ReceiptText size={23} strokeWidth={2} /></button>
        <div className="rail-links">
          {allowed(user, "module", "sales") && <button className="rail-action" type="button" onClick={() => go("sales")} aria-label="Sales" title="Sales"><Plus size={21} strokeWidth={2.6} /></button>}
          <button className={`rail-link ${section === "dashboard" ? "is-active" : ""}`} type="button" onClick={() => go("dashboard")} title="Dashboard" aria-label="Dashboard" aria-current={section === "dashboard" ? "page" : undefined}><LayoutDashboard size={19} /></button>
          <button ref={workspaceButtonRef} className={`rail-link ${sidebarFlyout === "workspace" ? "is-active" : ""}`} type="button" onClick={() => toggleSidebarFlyout("workspace", workspaceButtonRef)} title="Workspace" aria-label="Workspace" aria-expanded={sidebarFlyout === "workspace"} aria-controls="workspace-flyout"><BriefcaseBusiness size={19} /></button>
          {masters.length > 0 && <>
            <button ref={mastersButtonRef} className={`rail-link ${section === "masters" || sidebarFlyout === "masters" ? "is-active" : ""}`} type="button" onClick={() => toggleSidebarFlyout("masters", mastersButtonRef)} title="Masters" aria-label="Masters" aria-expanded={sidebarFlyout === "masters"} aria-controls="masters-flyout"><Layers3 size={19} /></button>
          </>}
        </div>
        <div className="rail-bottom">
          {allowed(user, "module", "settings") && <button className={`rail-link ${section === "settings" ? "is-active" : ""}`} type="button" onClick={() => go("settings")} title="Settings" aria-label="Settings"><Settings2 size={19} /></button>}
        </div>
      </aside>

      {sidebarFlyout === "workspace" && <div id="workspace-flyout" ref={flyoutRef} className="workspace-flyout" style={{ top: flyoutTop }} aria-label="Workspace menu">
        <div className="workspace-flyout-heading">Switch workspace</div>
        <p className="workspace-flyout-description">Choose the company and branch you want to work in.</p>
        <div className="workspace-selectors">
          <ContextSelect id="company-switcher" label="Company" icon={Building2} value={companyId} options={companies} onChange={onCompanyChange} emptyLabel="No company selected" getLabel={(company) => company.company_name ?? company.name} />
          <ContextSelect id="branch-switcher" label="Branch" icon={Store} value={branchId} options={branches} onChange={onBranchChange} emptyLabel="No branch selected" getLabel={(branch) => branch.branch_name ?? branch.name} />
        </div>
      </div>}

      {sidebarFlyout === "masters" && <div id="masters-flyout" ref={flyoutRef} className="masters-flyout" style={{ top: flyoutTop }} aria-label="Masters menu">
        <div className="masters-flyout-heading">Masters</div>
        <div className="masters-flyout-grid">{masters.map((item) => { const Icon = MASTER_ICONS[item.id]; return <button key={item.id} type="button" className={section === "masters" && master === item.id ? "is-active" : ""} onClick={() => goMaster(item.id)}><span className="masters-flyout-icon"><Icon size={16} /></span><span>{item.id === "users" ? "Users" : item.label}</span></button>; })}</div>
      </div>}

      <div className="app-main">
        <header className="top-header">
          <button className="mobile-menu" type="button" onClick={() => { setSidebarFlyout(null); setMobileRailOpen((open) => !open); }} aria-label={mobileRailOpen ? "Close navigation" : "Open navigation"}><Menu size={21} /></button>
          <div className="brand-name">RETAIL <span>BILLING</span></div>
          <span className="header-divider" aria-hidden="true" />
          <div className="workspace-summary" aria-label="Current workspace">
            <span className="workspace-summary-item"><Building2 size={15} aria-hidden="true" /><span>{selectedCompany?.company_name ?? selectedCompany?.name ?? "No company"}</span></span>
            <span className="workspace-summary-separator" aria-hidden="true" />
            <span className="workspace-summary-item"><Store size={15} aria-hidden="true" /><span>{selectedBranch?.branch_name ?? selectedBranch?.name ?? "No branch"}</span></span>
          </div>
          <div className="header-spacer" />
          <div className="profile-wrap">
            <button className="profile-trigger" type="button" aria-expanded={profileOpen} onClick={() => setProfileOpen((open) => !open)}><span className="avatar">{initials}</span><span className="profile-name">{user.name}</span><ChevronDown size={14} /></button>
            {profileOpen && <div className="profile-menu"><div className="profile-menu-user"><CircleUserRound size={15} />{user.email}</div><button type="button" onClick={onLogout} disabled={loggingOut}>{loggingOut ? "Signing out…" : "Sign out"}</button>{logoutError && <p role="alert">{logoutError}</p>}</div>}
          </div>
          <button className="header-signout" type="button" onClick={onLogout} disabled={loggingOut}>{loggingOut ? "Signing out…" : "Sign out"}</button>
        </header>

        <nav className="module-nav" aria-label="Main modules">
          <div className="module-scroll">
            <div className="module-item"><button className={`module-link ${section === "dashboard" ? "is-active" : ""}`} type="button" onClick={() => go("dashboard")} aria-current={section === "dashboard" ? "page" : undefined}>Dashboard</button></div>
            {transactions.length > 0 && <div className={`module-item ${transactions.some((item) => item.id === section) ? "is-selected" : ""}`}><button className="module-link" type="button" onClick={() => setTopMenu(topMenu === "transactions" ? null : "transactions")} aria-expanded={topMenu === "transactions"}>Transactions <ChevronDown size={14} /></button></div>}
            {allowed(user, "module", "reports") && <div className={`module-item ${section === "reports" ? "is-selected" : ""}`}><button className="module-link" type="button" onClick={() => setTopMenu(topMenu === "reports" ? null : "reports")} aria-expanded={topMenu === "reports"}>Reports <ChevronDown size={14} /></button></div>}
          </div>
          <div className="nav-actions"><button className="notification-button" type="button" aria-label="Notifications" title="Notifications are not available yet" disabled><Bell size={17} /></button>{allowed(user, "module", "sales") && <button className="new-sale-button" type="button" title="New sales will be available when Sales is implemented" disabled><Plus size={16} />New sale</button>}</div>
          {topMenu && <div className="mega-menu" aria-label={`${topMenu} menu`}>
            <div className="mega-heading">{topMenu === "transactions" ? "Transactions" : "Reports"}</div>
            {(topMenu === "transactions" ? transactions : reports).length ? <div className="mega-grid">{(topMenu === "transactions" ? transactions : reports).map((item, index) => { const Icon = TRANSACTION_ICONS[item.id] ?? BarChart3; return <button className="mega-link" key={item.id} type="button" onClick={() => go(item.id)}><span className={`mega-icon tone-${index % 4}`}><Icon size={18} /></span><span><strong>{item.label}</strong><small>{item.description}</small></span></button>; })}</div> : <p className="mega-empty">No report routes are available yet.</p>}
          </div>}
        </nav>

        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}
