import { useEffect, useRef, useState } from "react";
import { BadgeIndianRupee, BarChart3, BriefcaseBusiness, Building2, Check, ChevronDown, ChevronRight, CircleUserRound, CreditCard, Layers3, LogOut, Menu, Package, Percent, Plus, ReceiptText, RotateCcw, Settings2, ShoppingBag, Store, Tags, Users, Wallet } from "lucide-react";
import { MASTER_ITEMS, REPORT_ITEMS, TRANSACTION_ITEMS } from "@/lib/navigation";

const MASTER_ICONS = { company: Building2, branch: Store, users: Users, category: Layers3, brand: Tags, tax: Percent, "price-level": BadgeIndianRupee, party: Users, "payment-account": Wallet };
const TRANSACTION_ICONS = { sales: ShoppingBag, purchase: Package, "sales-return": RotateCcw, "purchase-return": RotateCcw, receipt: ReceiptText, payment: CreditCard };

function allowed(user, kind, id) {
  const list = kind === "master" ? user.allowed_masters : user.allowed_modules;
  return !Array.isArray(list) || list.includes(id);
}

export function AppShell({ user, companies, companyId, onCompanyChange, branches, branchId, onBranchChange, section, master, onNavigate, onLogout, loggingOut, logoutError, children }) {
  const [sidebarFlyout, setSidebarFlyout] = useState(null);
  const [workspacePicker, setWorkspacePicker] = useState(null);
  const [flyoutTop, setFlyoutTop] = useState(160);
  const workspaceButtonRef = useRef(null);
  const mastersButtonRef = useRef(null);
  const flyoutRef = useRef(null);
  const profileRef = useRef(null);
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
      if (!activeButton?.contains(event.target) && !flyoutRef.current?.contains(event.target)) {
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
    return () => { document.removeEventListener("pointerdown", closeOutside); document.removeEventListener("keydown", closeEscape); };
  }, [sidebarFlyout]);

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

  function toggleSidebarFlyout(name, buttonRef) {
    if (sidebarFlyout !== name && buttonRef.current) setFlyoutTop(Math.max(70, Math.min(buttonRef.current.getBoundingClientRect().top, window.innerHeight - 135)));
    setWorkspacePicker(null);
    setSidebarFlyout((current) => current === name ? null : name);
  }

  function go(module) {
    setTopMenu(null);
    setSidebarFlyout(null);
    setWorkspacePicker(null);
    setMobileRailOpen(false);
    onNavigate(module === "masters" ? "/dashboard/masters/company" : `/dashboard/${module}`);
  }

  function goMaster(item) {
    setTopMenu(null);
    setSidebarFlyout(null);
    setWorkspacePicker(null);
    setMobileRailOpen(false);
    onNavigate(`/dashboard/masters/${item}`);
  }

  const initials = user.name?.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "U";
  const selectedCompany = companies.find((company) => String(company._id ?? company.id) === companyId);
  const selectedBranch = branches.find((branch) => String(branch._id ?? branch.id) === branchId);

  return (
    <div className="app-shell">
      <aside className={`icon-rail ${mobileRailOpen ? "is-open" : ""}`} aria-label="Sidebar navigation">
        <button className="rail-brand" type="button" onClick={() => go("dashboard")} aria-label="Retail Billing dashboard">
          <img src="/images/retail-billing-logo.png" alt="" />
        </button>
        <div className="rail-links">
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
        <div className="workspace-flyout-heading">Context</div>
        <div className="workspace-menu">
          <button type="button" className={workspacePicker === "company" ? "is-active" : ""} onClick={() => setWorkspacePicker((current) => current === "company" ? null : "company")} aria-expanded={workspacePicker === "company"}>
            <span className="workspace-menu-icon"><Building2 size={19} aria-hidden="true" /></span>
            <span>Switch Company</span>
            <ChevronRight size={18} aria-hidden="true" />
          </button>
          <button type="button" className={workspacePicker === "branch" ? "is-active" : ""} onClick={() => setWorkspacePicker((current) => current === "branch" ? null : "branch")} aria-expanded={workspacePicker === "branch"} disabled={!branches.length}>
            <span className="workspace-menu-icon"><Store size={19} aria-hidden="true" /></span>
            <span>Switch Branch</span>
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>
        {workspacePicker && <div className="workspace-picker" aria-label={`Select ${workspacePicker}`}>
          <div className="workspace-picker-heading">Select {workspacePicker === "company" ? "Company" : "Branch"}</div>
          <div className="workspace-picker-list">
            {(workspacePicker === "company" ? companies : branches).map((option) => {
              const id = String(option._id ?? option.id);
              const label = workspacePicker === "company" ? (option.company_name ?? option.name) : (option.branch_name ?? option.name);
              const isSelected = id === (workspacePicker === "company" ? companyId : branchId);
              const Icon = workspacePicker === "company" ? Building2 : Store;
              return <button key={id} type="button" className={isSelected ? "is-selected" : ""} onClick={() => { (workspacePicker === "company" ? onCompanyChange : onBranchChange)(id); setWorkspacePicker(null); }}>
                <span className="workspace-picker-icon"><Icon size={17} aria-hidden="true" /></span>
                <span>{label}</span>
                {isSelected && <Check size={16} aria-hidden="true" />}
              </button>;
            })}
          </div>
        </div>}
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
          <div ref={profileRef} className="profile-wrap">
            <button className="profile-trigger" type="button" aria-haspopup="menu" aria-expanded={profileOpen} onClick={() => setProfileOpen((open) => !open)}><span className="avatar">{initials}</span><span className="profile-name">{user.name}</span><ChevronDown size={14} /></button>
            {profileOpen && <div className="profile-menu" role="menu">
              <div className="profile-menu-profile"><CircleUserRound size={16} /><span><strong>Profile</strong><small>{user.email}</small></span></div>
              <button type="button" role="menuitem" onClick={onLogout} disabled={loggingOut}><LogOut size={15} />{loggingOut ? "Signing out…" : "Sign out"}</button>
              {logoutError && <p role="alert">{logoutError}</p>}
            </div>}
          </div>
        </header>

        <nav className="module-nav" aria-label="Main modules">
          <div className="module-scroll">
            <div className="module-item"><button className={`module-link ${section === "dashboard" ? "is-active" : ""}`} type="button" onClick={() => go("dashboard")} aria-current={section === "dashboard" ? "page" : undefined}>Dashboard</button></div>
            {transactions.length > 0 && <div className={`module-item ${transactions.some((item) => item.id === section) ? "is-selected" : ""}`}><button className="module-link" type="button" onClick={() => setTopMenu(topMenu === "transactions" ? null : "transactions")} aria-expanded={topMenu === "transactions"}>Transactions <ChevronDown size={14} /></button></div>}
            {allowed(user, "module", "reports") && <div className={`module-item ${section === "reports" ? "is-selected" : ""}`}><button className="module-link" type="button" onClick={() => setTopMenu(topMenu === "reports" ? null : "reports")} aria-expanded={topMenu === "reports"}>Reports <ChevronDown size={14} /></button></div>}
          </div>
          <div className="nav-actions">{allowed(user, "module", "sales") && <button className="new-sale-button" type="button" title="New sales will be available when Sales is implemented" disabled><Plus size={16} />New sale</button>}</div>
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
