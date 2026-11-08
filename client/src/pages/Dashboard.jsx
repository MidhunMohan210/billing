import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Building2, LayoutDashboard } from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { AppShell } from "@/components/layout/AppShell";
import { DataTable } from "@/components/common/DataTable";
import { MASTER_ITEMS, MODULES, UNITS } from "@/lib/navigation";

const companyColumns = [
  { key: "company_name", label: "Company", emphasis: true },
  { key: "business_type", label: "Business type" },
  { key: "phone", label: "Phone" },
  { key: "status", label: "Status", badge: true },
];

const masterColumns = {
  branch: [{ key: "branch_name", label: "Branch" }, { key: "branch_code", label: "Code" }, { key: "phone", label: "Phone" }, { key: "status", label: "Status", badge: true }],
  users: [{ key: "name", label: "User" }, { key: "email", label: "Email" }, { key: "role", label: "Company role" }, { key: "status", label: "Status", badge: true }],
  category: [{ key: "category_name", label: "Category" }, { key: "description", label: "Description" }, { key: "status", label: "Status", badge: true }],
  brand: [{ key: "brand_name", label: "Brand" }, { key: "description", label: "Description" }, { key: "status", label: "Status", badge: true }],
  tax: [{ key: "tax_name", label: "Tax" }, { key: "tax_type", label: "Type" }, { key: "tax_rate", label: "Rate" }, { key: "status", label: "Status", badge: true }],
  "price-level": [{ key: "name", label: "Price level" }, { key: "is_default", label: "Default" }, { key: "status", label: "Status", badge: true }],
  party: [{ key: "party_name", label: "Party" }, { key: "party_type", label: "Type" }, { key: "phone", label: "Phone" }, { key: "status", label: "Status", badge: true }],
  "payment-account": [{ key: "account_name", label: "Payment account" }, { key: "account_type", label: "Type" }, { key: "branch_names", label: "Branch access" }, { key: "status", label: "Status", badge: true }],
  units: [{ key: "name", label: "Unit" }, { key: "code", label: "Code" }],
};

const SAMPLE_COMPANIES = [
  {
    id: "acme-retail",
    company_name: "Acme Retail",
    business_type: "General Retail",
    phone: "+91 98765 41001",
    is_active: true,
    branches: [
      { id: "acme-main", branch_name: "Main Branch", is_default: true },
      { id: "acme-city", branch_name: "City Centre" },
      { id: "acme-north", branch_name: "North Outlet" },
    ],
  },
  {
    id: "bluebird-textiles",
    company_name: "Bluebird Textiles",
    business_type: "Textile & Clothing",
    phone: "+91 98765 41002",
    is_active: true,
    branches: [
      { id: "bluebird-main", branch_name: "Main Branch", is_default: true },
      { id: "bluebird-market", branch_name: "Market Road" },
    ],
  },
  {
    id: "greenmart-grocery",
    company_name: "GreenMart Grocery",
    business_type: "Grocery",
    phone: "+91 98765 41003",
    is_active: true,
    branches: [
      { id: "greenmart-main", branch_name: "Main Branch", is_default: true },
      { id: "greenmart-east", branch_name: "East Junction" },
      { id: "greenmart-lakeside", branch_name: "Lakeside" },
    ],
  },
];

function PageHeading({ icon: Icon, eyebrow, title, description, action }) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow && <p className="page-eyebrow">{eyebrow}</p>}
        <h1><Icon size={23} strokeWidth={2} aria-hidden="true" />{title}</h1>
        <p className="page-description">{description}</p>
      </div>
      {action}
    </div>
  );
}

export default function Dashboard({ user, onLogout }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [companyId, setCompanyId] = useState(SAMPLE_COMPANIES[0].id);
  const [branchId, setBranchId] = useState(SAMPLE_COMPANIES[0].branches.find((branch) => branch.is_default).id);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  const companies = SAMPLE_COMPANIES;
  const selectedCompany = companies.find((company) => String(company._id ?? company.id) === companyId) ?? companies[0];
  const branches = Array.isArray(selectedCompany?.branches) ? selectedCompany.branches : [];
  const selectedBranch = branches.find((branch) => String(branch._id ?? branch.id) === branchId) ?? branches.find((branch) => branch.is_default) ?? branches[0];

  const parts = location.pathname.replace(/^\/dashboard\/?/, "").split("/").filter(Boolean);
  const section = MODULES.some((module) => module.id === parts[0]) ? parts[0] : "masters";
  const master = MASTER_ITEMS.some((item) => item.id === parts[1]) ? parts[1] : "company";
  const masterItem = MASTER_ITEMS.find((item) => item.id === master);
  const moduleItem = MODULES.find((module) => module.id === section);
  const companyRows = companies.map((company) => ({ ...company, status: company.is_active === false ? "Inactive" : "Active" }));

  function selectCompany(value) {
    setCompanyId(value);
    const company = companies.find((item) => item.id === value);
    const defaultBranch = company?.branches.find((branch) => branch.is_default) ?? company?.branches[0];
    setBranchId(defaultBranch?.id ?? "");
  }

  async function logout() {
    setLoggingOut(true);
    setLogoutError("");
    try {
      await api.post("/api/auth/logout");
      onLogout();
    } catch {
      setLogoutError("Could not log out. Please try again.");
      setLoggingOut(false);
    }
  }

  return (
    <AppShell
      user={user}
      companies={companies}
      companyId={selectedCompany ? String(selectedCompany._id ?? selectedCompany.id) : ""}
      onCompanyChange={selectCompany}
      branches={branches}
      branchId={selectedBranch ? String(selectedBranch._id ?? selectedBranch.id) : ""}
      onBranchChange={setBranchId}
      section={section}
      master={master}
      onNavigate={navigate}
      onLogout={logout}
      loggingOut={loggingOut}
      logoutError={logoutError}
    >
      {section === "masters" ? (
        <>
          <PageHeading
            icon={Building2}
            title={masterItem.title}
            description={masterItem.description}
            action={master === "units" ? <span className="readonly-label">Application constants · read only</span> : null}
          />
          <DataTable
            columns={master === "company" ? companyColumns : masterColumns[master]}
            rows={master === "company" ? companyRows : master === "units" ? UNITS : []}
            emptyTitle={`No ${masterItem.emptyName} to show`}
            emptyDescription={master === "company" ? "Companies you can access will appear here." : "Records for this master will appear here when available."}
          />
        </>
      ) : (
        <>
          <PageHeading
            icon={LayoutDashboard}
            eyebrow="Retail Billing workspace"
            title={moduleItem.label}
            description={section === "dashboard" ? "Choose a company and branch to work in your retail workspace." : `${moduleItem.label} is part of the planned navigation. Its detailed screen has not been finalized yet.`}
          />
          <div className="workspace-card">
            <div className="workspace-icon"><LayoutDashboard size={23} strokeWidth={1.8} /></div>
            <h2>{section === "dashboard" ? "Your workspace is ready" : `${moduleItem.label} workspace`}</h2>
            <p>{section === "dashboard" ? "Use Masters to review your V1 setup structure." : "The shared application layout is ready for this module."}</p>
            <Button variant="outline" onClick={() => navigate("/dashboard/masters/company")}>View masters</Button>
          </div>
        </>
      )}
    </AppShell>
  );
}
