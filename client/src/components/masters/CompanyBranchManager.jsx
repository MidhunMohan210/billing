import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Building2, CheckCircle2, Edit3, EllipsisVertical, Plus, Power, RotateCcw, Search, Star, Store } from "lucide-react";
import { useDispatch } from "react-redux";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/common/DataTable";
import { CompanyFields, BranchAddressFields, MasterFormActions, emptyBranchForm, emptyCompanyForm } from "@/components/masters/MasterForms";
import { ConfirmationDialog, MasterDialog } from "@/components/masters/MasterDialog";
import {
  companyKeys,
  createBranch,
  createCompany,
  setBranchStatus,
  setCompanyStatus,
  setDefaultBranch,
  updateBranch,
  updateCompany,
} from "@/lib/companyQueries";
import { setSelectedBranchId, setSelectedCompanyId } from "@/store";
import { cn } from "@/lib/utils";

const companyEditFields = ["company_name", "business_type", "phone", "email"];
const branchEditFields = ["branch_name", "branch_code", "phone", "email", "gstin", "address_line1", "address_line2", "city", "state", "pincode", "country"];

function valuesFrom(record, fields, defaults) {
  return Object.fromEntries(fields.map((field) => [field, record?.[field] ?? defaults[field] ?? ""]));
}

function errorMessage(error) {
  return error?.response?.data?.message || (error ? "The request could not be completed. Please try again." : "");
}

function StatusActionMenu({ record, entity, disabled = false, disabledReason, onSelect }) {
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
      aria-label={`More actions for ${record.company_name ?? record.branch_name}`}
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
          className={cn("flex min-h-[34px] w-full cursor-pointer select-none items-center gap-2 rounded-[5px] px-[9px] py-[7px] text-left text-xs font-semibold outline-none hover:bg-[#e9eef3] focus-visible:bg-[#e9eef3] disabled:cursor-not-allowed disabled:opacity-40 [&_svg]:size-[15px]", isInactive ? "text-[#315578] hover:text-[#173454]" : "text-[#a5483d] hover:bg-[#fff0ee] hover:text-[#953b31] focus-visible:bg-[#fff0ee] focus-visible:text-[#953b31]")}
          disabled={disabled}
          title={disabled ? disabledReason : undefined}
          onClick={() => {
            setOpen(false);
            onSelect(entity, record);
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

export default function CompanyBranchManager({ type, companies, selectedCompany, branches, selectedBranchId }) {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const [editor, setEditor] = useState(null);
  const [confirmation, setConfirmation] = useState(null);
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const isCompany = type === "company";
  const isAdmin = selectedCompany?.role === "admin";
  const canManage = isCompany ? companies.some((company) => company.role === "admin") : isAdmin;

  const saveMutation = useMutation({
    mutationFn: async ({ entity, mode, recordId, values }) => {
      if (entity === "company" && mode === "create") return { entity, mode, data: await createCompany(values) };
      if (entity === "company") return { entity, mode, data: await updateCompany({ companyId: recordId, payload: values }) };
      if (mode === "create") return { entity, mode, data: await createBranch({ companyId: selectedCompany._id, payload: values }) };
      return { entity, mode, data: await updateBranch({ companyId: selectedCompany._id, branchId: recordId, payload: values }) };
    },
    onSuccess: ({ entity, mode, data }) => {
      if (entity === "company" && mode === "create") {
        const companyId = String(data.company._id);
        const branchId = String(data.main_branch._id);
        queryClient.setQueryData(companyKeys.all, (current = []) => [...current, { ...data.company, role: "admin" }]);
        dispatch(setSelectedCompanyId(companyId));
        dispatch(setSelectedBranchId(branchId));
        queryClient.setQueryData(companyKeys.branches(companyId), [data.main_branch]);
      }
      queryClient.invalidateQueries({ queryKey: companyKeys.all });
      if (entity === "branch") queryClient.invalidateQueries({ queryKey: companyKeys.branches(selectedCompany._id) });
      setNotice(`${entity === "company" ? "Company" : "Branch"} ${mode === "create" ? "created" : "updated"} successfully.`);
      setEditor(null);
    },
  });

  const statusMutation = useMutation({
    mutationFn: async ({ entity, recordId, isActive }) => entity === "company"
      ? { entity, isActive, data: await setCompanyStatus({ companyId: recordId, is_active: isActive }) }
      : { entity, isActive, data: await setBranchStatus({ companyId: selectedCompany._id, branchId: recordId, is_active: isActive }) },
    onSuccess: ({ entity, isActive, data }) => {
      if (entity === "company") {
        queryClient.setQueryData(companyKeys.all, (current = []) => current.map((company) => company._id === data.company._id ? { ...company, ...data.company } : company));
        queryClient.invalidateQueries({ queryKey: companyKeys.all });
      } else {
        queryClient.setQueryData(companyKeys.branches(selectedCompany._id), (current = []) => current.map((branch) => branch._id === data.branch._id ? data.branch : branch));
        queryClient.invalidateQueries({ queryKey: companyKeys.branches(selectedCompany._id) });
        if (!isActive && String(data.branch._id) === selectedBranchId) dispatch(setSelectedBranchId(null));
      }
      setNotice(`${entity === "company" ? "Company" : "Branch"} ${isActive ? "reactivated" : "deactivated"}.`);
      setConfirmation(null);
    },
  });

  const defaultMutation = useMutation({
    mutationFn: (branchId) => setDefaultBranch({ companyId: selectedCompany._id, branchId }),
    onSuccess: ({ branch }) => {
      dispatch(setSelectedBranchId(String(branch._id)));
      queryClient.invalidateQueries({ queryKey: companyKeys.branches(selectedCompany._id) });
      setNotice(`${branch.branch_name} is now the default branch.`);
      setConfirmation(null);
    },
  });

  function changeEditorField(event) {
    const { name, value } = event.target;
    setEditor((current) => ({ ...current, values: { ...current.values, [name]: value } }));
  }

  function openCompany(mode, company = null) {
    saveMutation.reset();
    setNotice("");
    setEditor({ entity: "company", mode, recordId: company?._id, values: mode === "create" ? { ...emptyCompanyForm } : valuesFrom(company, companyEditFields, emptyCompanyForm) });
  }

  function openBranch(mode, branch = null) {
    saveMutation.reset();
    setNotice("");
    setEditor({ entity: "branch", mode, recordId: branch?._id, values: mode === "create" ? { ...emptyBranchForm } : valuesFrom(branch, branchEditFields, emptyBranchForm) });
  }

  function submitEditor(event) {
    event.preventDefault();
    saveMutation.mutate(editor);
  }

  function confirmStatus(entity, record) {
    statusMutation.reset();
    setConfirmation({ kind: "status", entity, record, isActive: !record.is_active });
  }

  function confirmDefault(branch) {
    defaultMutation.reset();
    setConfirmation({ kind: "default", entity: "branch", record: branch });
  }

  const activeBranchCount = branches.filter((branch) => branch.is_active !== false).length;
  const companyColumns = [
    { key: "company_name", label: "Company", emphasis: true },
    { key: "business_type", label: "Business Type" },
    { key: "phone", label: "Phone" },
    { key: "status", label: "Status", badge: true },
    { key: "actions", label: "Actions", render: (company) => company.role === "admin" ? <div className="flex items-center gap-[3px] whitespace-nowrap max-[600px]:items-stretch max-[600px]:flex-col [&_button]:text-[#315578] [&_button]:hover:bg-[#e9eef3] [&_button]:hover:text-[#173454]">
      <Button variant="ghost" size="sm" onClick={() => openCompany("edit", company)}><Edit3 aria-hidden="true" /> Edit</Button>
      <StatusActionMenu record={company} entity="company" onSelect={confirmStatus} />
    </div> : <span className="whitespace-nowrap rounded-full border border-[#ace3d9] bg-[#eaf9f5] px-[11px] py-[7px] text-[11px] font-bold text-[#167b74]">Read only</span> },
  ];
  const branchColumns = [
    { key: "branch_name", label: "Branch", emphasis: true },
    { key: "branch_code", label: "Code" },
    { key: "phone", label: "Phone" },
    { key: "default", label: "Default", render: (branch) => branch.is_default ? <span className="inline-flex items-center gap-1 rounded-full border border-[#b9ddd7] bg-[#edf9f6] px-2 py-1 text-[10px] font-extrabold tracking-[.04em] text-[#087e75] uppercase [&_svg]:size-3.5"><Star aria-hidden="true" /> Default</span> : "—" },
    { key: "status", label: "Status", badge: true },
    { key: "actions", label: "Actions", render: (branch) => isAdmin ? <div className="flex items-center gap-[3px] whitespace-nowrap max-[600px]:items-stretch max-[600px]:flex-col [&_button]:text-[#315578] [&_button]:hover:bg-[#e9eef3] [&_button]:hover:text-[#173454] [&_button:disabled]:opacity-40">
      <Button variant="ghost" size="sm" onClick={() => openBranch("edit", branch)}><Edit3 aria-hidden="true" /> Edit</Button>
      {!branch.is_default && <Button variant="ghost" size="sm" onClick={() => confirmDefault(branch)} disabled={branch.is_active === false} title={branch.is_active === false ? "Reactivate the branch before making it default" : undefined}><Star aria-hidden="true" /> Make default</Button>}
      <StatusActionMenu
        record={branch}
        entity="branch"
        disabled={branch.is_active !== false && (branch.is_default || activeBranchCount <= 1)}
        disabledReason={branch.is_default ? "Change the default branch before deactivating it" : "The last active branch cannot be deactivated"}
        onSelect={confirmStatus}
      />
    </div> : <span className="whitespace-nowrap rounded-full border border-[#ace3d9] bg-[#eaf9f5] px-[11px] py-[7px] text-[11px] font-bold text-[#167b74]">Read only</span> },
  ];

  const tableRows = (isCompany ? companies : branches).map((record) => ({
    ...record,
    status: record.is_active === false ? "Inactive" : "Active",
  }));
  const normalizedSearch = search.trim().toLowerCase();
  const filteredRows = normalizedSearch
    ? tableRows.filter((record) => Object.values(record).some((value) => typeof value === "string" && value.toLowerCase().includes(normalizedSearch)))
    : tableRows;

  return <>
    <div className="flex h-full min-h-0 flex-col gap-[18px] max-[600px]:gap-3">
      <section className="-mx-[34px] flex min-h-[76px] shrink-0 items-center justify-between gap-6 border-b border-[#dce5ed] bg-white px-[34px] py-3.5 shadow-[0_5px_17px_rgb(23_52_84/10%)] max-[800px]:-mx-[23px] max-[800px]:px-[23px] max-[600px]:-mx-3.5 max-[600px]:min-h-0 max-[600px]:flex-col max-[600px]:items-stretch max-[600px]:gap-3 max-[600px]:px-3.5 max-[600px]:py-[13px]" aria-labelledby="master-list-title">
        <h1 className="flex min-w-0 items-center gap-[9px] text-[21px] font-bold leading-tight text-[#273b54] max-[600px]:text-[19px] [&_svg]:size-[21px] [&_svg]:shrink-0 [&_svg]:text-[#078c7e]" id="master-list-title">{isCompany ? <Building2 aria-hidden="true" /> : <Store aria-hidden="true" />}{isCompany ? "Companies" : "Branches"}</h1>
        <div className="flex items-center justify-end gap-2.5 max-[600px]:w-full">
          <label className="flex h-[38px] w-[clamp(190px,23vw,320px)] items-center gap-2 rounded-[7px] border border-[#ccd9e5] bg-white px-[11px] text-[#7a8ca2] transition-[border-color,box-shadow] focus-within:border-[#6e9caa] focus-within:shadow-[0_0_0_3px_rgb(14_179_158/12%)] max-[600px]:w-auto max-[600px]:flex-1">
            <Search className="size-[17px] shrink-0" aria-hidden="true" />
            <span className="sr-only">Search {isCompany ? "companies" : "branches"}</span>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="min-w-0 flex-1 border-0 bg-transparent text-[13px] text-[#273b54] outline-none placeholder:text-[#8b9bb0]"
              placeholder={`Search ${isCompany ? "companies" : "branches"}`}
            />
          </label>
          {canManage
            ? <Button className="bg-[#111827] text-white shadow-[0_3px_8px_rgb(17_24_39/18%)] hover:bg-[#283548]" size="icon" aria-label={`Create ${isCompany ? "company" : "branch"}`} title={`Create ${isCompany ? "company" : "branch"}`} onClick={() => isCompany ? openCompany("create") : openBranch("create")}><Plus aria-hidden="true" /></Button>
            : <span className="whitespace-nowrap rounded-full border border-[#ace3d9] bg-[#eaf9f5] px-[11px] py-[7px] text-[11px] font-bold text-[#167b74]">Read-only access</span>}
        </div>
      </section>
      {notice && <div className="flex items-center gap-2 rounded-[7px] border border-[#b9ddd7] bg-[#edf9f6] px-[13px] py-[11px] text-xs font-bold text-[#087e75] [&_svg]:size-[17px]" role="status"><CheckCircle2 aria-hidden="true" /> {notice}</div>}
      <DataTable
        columns={isCompany ? companyColumns : branchColumns}
        rows={filteredRows}
        emptyTitle={normalizedSearch ? "No matching results" : `No ${isCompany ? "companies" : "branches"} to show`}
        emptyDescription={normalizedSearch ? `Try a different ${isCompany ? "company" : "branch"} search.` : `Accessible ${isCompany ? "companies" : "branches"} will appear here.`}
        paginated
        pageSize={10}
        fillHeight
        resetKey={`${type}:${normalizedSearch}`}
      />
    </div>

    {editor && <MasterDialog
      title={`${editor.mode === "create" ? "Create" : "Edit"} ${editor.entity}`}
      description={editor.entity === "company" && editor.mode === "create" ? "A Main Branch and admin membership will be created automatically." : `Update the ${editor.entity} information below.`}
      onClose={() => setEditor(null)}
    >
      <form className="grid gap-6" onSubmit={submitEditor}>
        {editor.entity === "company"
          ? <CompanyFields values={editor.values} onChange={changeEditorField} includeMainBranch={editor.mode === "create"} idPrefix="manage-company" />
          : <BranchAddressFields values={editor.values} onChange={changeEditorField} idPrefix="manage-branch" />}
        <MasterFormActions pending={saveMutation.isPending} error={errorMessage(saveMutation.error)} submitLabel={editor.mode === "create" ? `Create ${editor.entity}` : `Save ${editor.entity}`} onCancel={() => setEditor(null)} />
      </form>
    </MasterDialog>}

    {confirmation?.kind === "status" && <ConfirmationDialog
      title={`${confirmation.isActive ? "Reactivate" : "Deactivate"} ${confirmation.record.company_name ?? confirmation.record.branch_name}?`}
      description={confirmation.isActive ? "This record will become available again." : "This record will be hidden from active workspace selection. No data will be deleted."}
      confirmLabel={`${confirmation.isActive ? "Reactivate" : "Deactivate"} ${confirmation.entity}`}
      destructive={!confirmation.isActive}
      pending={statusMutation.isPending}
      error={errorMessage(statusMutation.error)}
      onCancel={() => setConfirmation(null)}
      onConfirm={() => statusMutation.mutate({ entity: confirmation.entity, recordId: confirmation.record._id, isActive: confirmation.isActive })}
    />}
    {confirmation?.kind === "default" && <ConfirmationDialog
      title={`Make ${confirmation.record.branch_name} the default?`}
      description="The current default branch will be replaced atomically."
      confirmLabel="Change default branch"
      pending={defaultMutation.isPending}
      error={errorMessage(defaultMutation.error)}
      onCancel={() => setConfirmation(null)}
      onConfirm={() => defaultMutation.mutate(confirmation.record._id)}
    />}
  </>;
}
