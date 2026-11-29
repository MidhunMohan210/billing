import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Building2,
  LayoutDashboard,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";
import { api } from "@/lib/api";
import {
  companyKeys,
  fetchBranches,
  fetchCompanies,
} from "@/lib/companyQueries";
import { Button } from "@/components/ui/button";
import { AppShell } from "@/components/layout/AppShell";
import { DataTable } from "@/components/common/DataTable";
import CompanyMaster from "@/components/masters/CompanyMaster";
import BranchMaster from "@/components/masters/BranchMaster";
import { MASTER_ITEMS, MODULES, UNITS } from "@/lib/navigation";
import { setSelectedBranchId, setSelectedCompanyId } from "@/store";
import CreateCompany from "@/pages/CreateCompany";

const masterColumns = {
  users: [
    { key: "name", label: "User" },
    { key: "email", label: "Email" },
    { key: "role", label: "Company role" },
    { key: "status", label: "Status", badge: true },
  ],
  category: [
    { key: "category_name", label: "Category" },
    { key: "description", label: "Description" },
    { key: "status", label: "Status", badge: true },
  ],
  brand: [
    { key: "brand_name", label: "Brand" },
    { key: "description", label: "Description" },
    { key: "status", label: "Status", badge: true },
  ],
  tax: [
    { key: "tax_name", label: "Tax" },
    { key: "tax_type", label: "Type" },
    { key: "tax_rate", label: "Rate" },
    { key: "status", label: "Status", badge: true },
  ],
  "price-level": [
    { key: "name", label: "Price level" },
    { key: "is_default", label: "Default" },
    { key: "status", label: "Status", badge: true },
  ],
  party: [
    { key: "party_name", label: "Party" },
    { key: "party_type", label: "Type" },
    { key: "phone", label: "Phone" },
    { key: "status", label: "Status", badge: true },
  ],
  "payment-account": [
    { key: "account_name", label: "Payment account" },
    { key: "account_type", label: "Type" },
    { key: "branch_names", label: "Branch access" },
    { key: "status", label: "Status", badge: true },
  ],
  units: [
    { key: "name", label: "Unit" },
    { key: "code", label: "Code" },
  ],
};

function PageHeading({ icon: Icon, eyebrow, title, description, action }) {
  return (
    <div className="mb-8 flex items-end justify-between gap-[18px] max-[600px]:mb-[23px] max-[600px]:flex-col max-[600px]:items-start max-[600px]:gap-[11px]">
      <div>
        {eyebrow && (
          <p className="mb-1.5 ml-[34px] text-[11px] font-bold tracking-[.08em] text-[#788ba2] uppercase max-[600px]:ml-[26px] max-[600px]:text-[9px]">
            {eyebrow}
          </p>
        )}
        <h1 className="flex items-center gap-3 text-[clamp(20px,1.8vw,25px)] font-extrabold tracking-[.13em] text-[#23354d] uppercase max-[600px]:gap-[7px] max-[600px]:text-[17px] max-[600px]:tracking-[.08em] [&_svg]:shrink-0 [&_svg]:text-primary">
          {" "}
          <Icon size={23} strokeWidth={2} aria-hidden="true" />
          {title}
        </h1>
        <p className="mt-[7px] text-base leading-6 text-[#52677f] max-[800px]:text-sm max-[600px]:mt-1.5 max-[600px]:text-[13px]">
          {description}
        </p>
      </div>
      {action}
    </div>
  );
}

function QueryState({
  loading = false,
  title,
  description,
  onRetry,
  onLogout,
  loggingOut = false,
  logoutError = "",
}) {
  return (
    <main className="grid min-h-dvh place-items-center bg-[#f8fafc] p-6 font-sans text-[#23354d]">
      <div className="grid w-[min(100%,430px)] justify-items-center gap-2.5 rounded-xl border border-[#d9e4ef] bg-white p-[38px] text-center shadow-[0_8px_30px_#17345412] [&>svg]:size-[34px] [&>svg]:text-primary">
        {loading ? (
          <LoaderCircle
            className="animate-spin text-primary"
            aria-hidden="true"
          />
        ) : (
          <Building2 aria-hidden="true" />
        )}
        <h1 className="mt-[7px] text-xl font-extrabold text-[#23354d]">
          {title}
        </h1>
        <p className="text-[13px] text-[#71829b]">{description}</p>
        <div className="mt-2.5 flex gap-2">
          {onRetry && (
            <Button onClick={onRetry}>
              <RefreshCw aria-hidden="true" /> Try again
            </Button>
          )}
          {onLogout && (
            <Button variant="outline" onClick={onLogout} disabled={loggingOut}>
              {loggingOut ? "Signing out…" : "Log out"}
            </Button>
          )}
        </div>
        {logoutError && <p role="alert" className="text-sm text-destructive">{logoutError}</p>}
      </div>
    </main>
  );
}

function PlaceholderScreen({ section, master, onNavigate }) {
  if (section === "masters") {
    const masterItem = MASTER_ITEMS.find((item) => item.id === master);
    const rows = master === "units" ? UNITS : [];

    return (
      <>
        <PageHeading
          icon={Building2}
          title={masterItem.title}
          description={masterItem.description}
          action={
            master === "units" ? (
              <span className="whitespace-nowrap rounded-full border border-[#bfdbfe] bg-accent px-[11px] py-[7px] text-[11px] font-bold text-primary">
                Application constants · read only
              </span>
            ) : null
          }
        />
        <DataTable
          columns={masterColumns[master]}
          rows={rows}
          emptyTitle={`No ${masterItem.emptyName} to show`}
          emptyDescription="Records for this master will appear here when available."
        />
      </>
    );
  }

  const moduleItem = MODULES.find((module) => module.id === section);
  return (
    <>
      <PageHeading
        icon={LayoutDashboard}
        eyebrow="Retail Billing workspace"
        title={moduleItem.label}
        description={
          section === "dashboard"
            ? "Choose a company and branch to work in your retail workspace."
            : `${moduleItem.label} is part of the planned navigation. Its detailed screen has not been finalized yet.`
        }
      />
      <div className="flex min-h-[396px] flex-col items-center justify-center gap-[11px] rounded-[10px] border border-[#d9e4ef] bg-white text-center shadow-[0_2px_4px_#1c3d5e1c] max-[600px]:min-h-[324px] max-[600px]:p-[18px]">
        <div className="grid size-[49px] place-items-center rounded-xl bg-accent text-primary">
          <LayoutDashboard size={23} strokeWidth={1.8} />
        </div>
        <h2 className="text-[17px] font-bold">
          {section === "dashboard"
            ? "Your workspace is ready"
            : `${moduleItem.label} workspace`}
        </h2>
        <p className="mb-1.5 text-[#71829b]">
          {section === "dashboard"
            ? "Use Masters to review your V1 setup structure."
            : "The shared application layout is ready for this module."}
        </p>
        <Button
          variant="outline"
          onClick={() => onNavigate("/dashboard/masters/company")}
        >
          View masters
        </Button>
      </div>
    </>
  );
}

export default function Dashboard({ user, onLogout }) {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const { selectedCompanyId, selectedBranchId } = useSelector(
    (state) => state.workspace,
  );
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  const companiesQuery = useQuery({
    queryKey: companyKeys.all,
    queryFn: fetchCompanies,
  });
  const companies = companiesQuery.data ?? [];
  const activeCompanies = companies.filter(
    (company) => company.is_active !== false,
  );
  const selectedCompany =
    activeCompanies.find(
      (company) => String(company._id) === selectedCompanyId,
    ) ?? null;
  const firstActiveCompanyId = activeCompanies[0]
    ? String(activeCompanies[0]._id)
    : null;

  const branchesQuery = useQuery({
    queryKey: companyKeys.branches(selectedCompanyId),
    queryFn: () => fetchBranches(selectedCompanyId),
    enabled: Boolean(selectedCompany),
  });
  const branches = selectedCompany ? (branchesQuery.data ?? []) : [];
  const activeBranches = branches.filter(
    (branch) => branch.is_active !== false,
  );
  const selectedBranch =
    activeBranches.find((branch) => String(branch._id) === selectedBranchId) ??
    null;
  const preferredBranch =
    activeBranches.find((branch) => branch.is_default) ?? activeBranches[0];
  const preferredBranchId = preferredBranch
    ? String(preferredBranch._id)
    : null;

  useEffect(() => {
    if (!companiesQuery.isSuccess) return;
    if (!firstActiveCompanyId) {
      if (selectedCompanyId) dispatch(setSelectedCompanyId(null));
      if (selectedBranchId) dispatch(setSelectedBranchId(null));
      return;
    }
    if (!selectedCompany) dispatch(setSelectedCompanyId(firstActiveCompanyId));
  }, [
    companiesQuery.isSuccess,
    dispatch,
    firstActiveCompanyId,
    selectedBranchId,
    selectedCompany,
    selectedCompanyId,
  ]);

  useEffect(() => {
    if (!selectedCompany || !branchesQuery.isSuccess) return;
    if (!preferredBranchId) {
      if (selectedBranchId) dispatch(setSelectedBranchId(null));
      return;
    }
    if (!selectedBranch) dispatch(setSelectedBranchId(preferredBranchId));
  }, [
    branchesQuery.isSuccess,
    dispatch,
    preferredBranchId,
    selectedBranch,
    selectedBranchId,
    selectedCompany,
  ]);

  const parts = location.pathname
    .replace(/^\/dashboard\/?/, "")
    .split("/")
    .filter(Boolean);
  const section = MODULES.some((module) => module.id === parts[0])
    ? parts[0]
    : "masters";
  const master = MASTER_ITEMS.some((item) => item.id === parts[1])
    ? parts[1]
    : "company";

  function switchWorkspace(companyId, branchId) {
    if (!activeCompanies.some((company) => String(company._id) === companyId)) return false;
    const availableBranches = queryClient.getQueryData(companyKeys.branches(companyId)) ?? [];
    if (!availableBranches.some((branch) => branch.is_active !== false && String(branch._id) === branchId)) return false;
    if (companyId === selectedCompanyId && branchId === selectedBranchId) return true;
    dispatch(setSelectedCompanyId(companyId));
    dispatch(setSelectedBranchId(branchId));
    queryClient.removeQueries({ queryKey: companyKeys.workspaceData });
    return true;
  }

  async function logout() {
    if (loggingOut) return;
    setLoggingOut(true);
    setLogoutError("");
    try {
      await api.post("/api/auth/logout");
      queryClient.clear();
      onLogout();
    } catch {
      setLogoutError("Could not log out. Please try again.");
      setLoggingOut(false);
    }
  }

  if (companiesQuery.isPending) {
    return (
      <QueryState
        loading
        title="Loading your workspace"
        description="Fetching the companies you can access…"
        onLogout={logout}
        loggingOut={loggingOut}
        logoutError={logoutError}
      />
    );
  }
  if (companiesQuery.isError) {
    return (
      <QueryState
        title="Could not load companies"
        description={
          companiesQuery.error?.response?.data?.message ||
          "Check your connection and try again."
        }
        onRetry={companiesQuery.refetch}
        onLogout={logout}
        loggingOut={loggingOut}
        logoutError={logoutError}
      />
    );
  }
  if (!activeCompanies.length) {
    return (
      <CreateCompany user={user} onLogout={logout} loggingOut={loggingOut} logoutError={logoutError} companies={companies} />
    );
  }

  const waitingForSelection =
    !selectedCompany ||
    branchesQuery.isPending ||
    (Boolean(preferredBranchId) && !selectedBranch);

  let content;
  if (branchesQuery.isError) {
    content = (
      <div className="flex min-h-[396px] flex-col items-center justify-center gap-[11px] rounded-[10px] border border-[#d9e4ef] bg-white text-center shadow-[0_2px_4px_#1c3d5e1c] max-[600px]:min-h-[324px] max-[600px]:p-[18px]">
        <div className="grid size-[49px] place-items-center rounded-xl bg-accent text-primary">
          <Building2 aria-hidden="true" />
        </div>
        <h2 className="text-[17px] font-bold">Could not load branches</h2>
        <p className="mb-1.5 text-[#71829b]">
          {branchesQuery.error?.response?.data?.message ||
            "Check your connection and try again."}
        </p>
        <Button variant="outline" onClick={() => branchesQuery.refetch()}>
          <RefreshCw aria-hidden="true" /> Try again
        </Button>
      </div>
    );
  } else if (waitingForSelection) {
    content = (
      <div
        className="flex min-h-[396px] flex-col items-center justify-center gap-[11px] rounded-[10px] border border-[#d9e4ef] bg-white text-center shadow-[0_2px_4px_#1c3d5e1c] max-[600px]:min-h-[324px] max-[600px]:p-[18px]"
        aria-live="polite"
      >
        <LoaderCircle
          className="animate-spin text-primary"
          aria-hidden="true"
        />
        <h2 className="text-[17px] font-bold">Loading workspace</h2>
        <p className="mb-1.5 text-[#71829b]">
          Validating your company and branch selection…
        </p>
      </div>
    );
  } else if (!preferredBranchId) {
    content = (
      <div className="flex min-h-[396px] flex-col items-center justify-center gap-[11px] rounded-[10px] border border-[#d9e4ef] bg-white text-center shadow-[0_2px_4px_#1c3d5e1c] max-[600px]:min-h-[324px] max-[600px]:p-[18px]">
        <div className="grid size-[49px] place-items-center rounded-xl bg-accent text-primary">
          <Building2 aria-hidden="true" />
        </div>
        <h2 className="text-[17px] font-bold">No active branch available</h2>
        <p className="mb-1.5 text-[#71829b]">
          Ask a company admin to activate a branch before continuing.
        </p>
      </div>
    );
  } else if (section === "masters" && master === "company") {
    content = <CompanyMaster companies={companies} />;
  } else if (section === "masters" && master === "branch") {
    content = (
      <BranchMaster
        selectedCompany={selectedCompany}
        branches={branches}
        selectedBranchId={selectedBranchId}
      />
    );
  } else {
    content = (
      <PlaceholderScreen
        section={section}
        master={master}
        onNavigate={navigate}
      />
    );
  }

  return (
    <AppShell
      user={user}
      companies={activeCompanies}
      companyId={selectedCompany ? String(selectedCompany._id) : ""}
      branches={activeBranches}
      branchId={selectedBranch ? String(selectedBranch._id) : ""}
      onSwitchWorkspace={switchWorkspace}
      section={section}
      master={master}
      onNavigate={navigate}
      onLogout={logout}
      loggingOut={loggingOut}
      logoutError={logoutError}
    >
      {content}
    </AppShell>
  );
}
