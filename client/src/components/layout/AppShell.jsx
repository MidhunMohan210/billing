import { useState } from "react";
import { Bell, Building2, ChevronDown, CircleUserRound, FileText, Layers3, LayoutDashboard, Menu, Plus, ReceiptText, Settings2, ShoppingBag, BarChart3 } from "lucide-react";
import { MASTER_ITEMS, MODULES } from "@/lib/navigation";

const RAIL_ITEMS = [
  { id: "dashboard", label: "Dashboard", Icon: LayoutDashboard },
  { id: "masters", label: "Masters", Icon: Layers3 },
  { id: "sales", label: "Sales", Icon: ShoppingBag },
  { id: "reports", label: "Reports", Icon: BarChart3 },
  { id: "settings", label: "Settings", Icon: Settings2 },
];

function ContextSelect({ id, label, icon: Icon, value, options, onChange, emptyLabel, getLabel }) {
  return (
    <label className="context-select" htmlFor={id}>
      <Icon size={17} aria-hidden="true" />
      <span className="sr-only">{label}</span>
      <select id={id} aria-label={label} value={value} onChange={(event) => onChange(event.target.value)} disabled={!options.length}>
        {!options.length && <option value="">{emptyLabel}</option>}
        {options.map((option) => <option key={option._id ?? option.id} value={String(option._id ?? option.id)}>{getLabel(option)}</option>)}
      </select>
      <ChevronDown size={15} aria-hidden="true" />
    </label>
  );
}

export function AppShell({ user, companies, companyId, onCompanyChange, branches, branchId, onBranchChange, section, master, onNavigate, onLogout, loggingOut, logoutError, children }) {
  const [mastersOpen, setMastersOpen] = useState(false);
  const [mobileRailOpen, setMobileRailOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  function go(module) {
    setMastersOpen(false);
    setMobileRailOpen(false);
    onNavigate(module === "masters" ? "/dashboard/masters/company" : `/dashboard/${module}`);
  }

  function goMaster(item) {
    setMastersOpen(false);
    setMobileRailOpen(false);
    onNavigate(`/dashboard/masters/${item}`);
  }

  const initials = user.name?.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "U";

  return (
    <div className="app-shell">
      <aside className={`icon-rail ${mobileRailOpen ? "is-open" : ""}`} aria-label="Quick navigation">
        <button className="rail-brand" type="button" onClick={() => go("dashboard")} aria-label="Retail Billing dashboard"><ReceiptText size={26} strokeWidth={2} /></button>
        <div className="rail-links">
          <button className="rail-action" type="button" onClick={() => go("sales")} aria-label="Sales"><Plus size={23} strokeWidth={2.6} /></button>
          {RAIL_ITEMS.map(({ id, label, Icon }) => <button key={id} className={`rail-link ${section === id ? "is-active" : ""}`} type="button" onClick={() => go(id)} aria-label={label} aria-current={section === id ? "page" : undefined}><Icon size={21} strokeWidth={2} /></button>)}
        </div>
      </aside>

      <div className="app-main">
        <header className="top-header">
          <button className="mobile-menu" type="button" onClick={() => setMobileRailOpen((open) => !open)} aria-label={mobileRailOpen ? "Close navigation" : "Open navigation"}><Menu size={23} /></button>
          <div className="brand-name">RETAIL <span>BILLING</span></div>
          <span className="header-divider" aria-hidden="true" />
          <div className="context-controls">
            <ContextSelect id="company-switcher" label="Company" icon={Building2} value={companyId} options={companies} onChange={onCompanyChange} emptyLabel="No company selected" getLabel={(company) => company.company_name ?? company.name} />
            <ContextSelect id="branch-switcher" label="Branch" icon={FileText} value={branchId} options={branches} onChange={onBranchChange} emptyLabel="No branch selected" getLabel={(branch) => branch.branch_name ?? branch.name} />
          </div>
          <span className="workspace-indicator"><span className="workspace-dot" />Retail workspace</span>
          <div className="header-spacer" />
          <div className="profile-wrap">
            <button className="profile-trigger" type="button" aria-expanded={profileOpen} onClick={() => setProfileOpen((open) => !open)}><span className="avatar">{initials}</span><span className="profile-name">{user.name}</span><ChevronDown size={15} /></button>
            {profileOpen && <div className="profile-menu"><div className="profile-menu-user"><CircleUserRound size={17} />{user.email}</div><button type="button" onClick={onLogout} disabled={loggingOut}>{loggingOut ? "Signing out…" : "Sign out"}</button>{logoutError && <p role="alert">{logoutError}</p>}</div>}
          </div>
          <button className="header-signout" type="button" onClick={onLogout} disabled={loggingOut}>{loggingOut ? "Signing out…" : "Sign out"}</button>
        </header>

        <nav className="module-nav" aria-label="Main modules">
          <span className="modules-label">Modules</span>
          <div className="module-scroll">
            {MODULES.map((module) => <div className="module-item" key={module.id}>
              <button className={`module-link ${section === module.id ? "is-active" : ""}`} type="button" onClick={() => go(module.id)} aria-current={section === module.id ? "page" : undefined}>{module.label}</button>
              {module.id === "masters" && <button className={`module-chevron ${section === "masters" ? "is-active" : ""}`} type="button" onClick={() => setMastersOpen((open) => !open)} aria-label="Open masters menu" aria-expanded={mastersOpen}><ChevronDown size={15} /></button>}
            </div>)}
          </div>
          <div className="nav-actions"><button className="notification-button" type="button" aria-label="Notifications" title="Notifications are not available yet" disabled><Bell size={19} /></button><button className="new-sale-button" type="button" title="New sales will be available when Sales is implemented" disabled><Plus size={18} />New sale</button></div>
          {mastersOpen && <div className="masters-menu" role="menu" aria-label="Masters">{MASTER_ITEMS.map((item) => <button key={item.id} type="button" role="menuitem" className={section === "masters" && master === item.id ? "is-active" : ""} onClick={() => goMaster(item.id)}>{item.label}{item.id === "units" && <span>Read only</span>}</button>)}</div>}
        </nav>

        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}
