import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useDispatch } from "react-redux";
import { CheckCircle2, Edit3, Plus, Search, Star, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/common/DataTable";
import { BranchFields, MasterFormActions, emptyBranchForm } from "@/components/masters/MasterForms";
import { ConfirmationDialog, MasterDialog } from "@/components/masters/MasterDialog";
import { StatusActionMenu } from "@/components/masters/StatusActionMenu";
import { companyKeys, createBranch, setBranchStatus, setDefaultBranch, updateBranch } from "@/lib/companyQueries";
import { setSelectedBranchId } from "@/store";

const branchEditFields = ["branch_name", "branch_code", "phone", "email", "gstin", "address_line1", "address_line2", "city", "state", "pincode", "country"];

function errorMessage(error) {
  return error?.response?.data?.message || (error ? "The request could not be completed. Please try again." : "");
}

export default function BranchMaster({ selectedCompany, branches, selectedBranchId }) {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const [editor, setEditor] = useState(null);
  const [confirmation, setConfirmation] = useState(null);
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const isAdmin = selectedCompany?.role === "admin";
  const companyId = selectedCompany._id;

  const saveMutation = useMutation({
    mutationFn: async ({ mode, recordId, values }) => mode === "create"
      ? { mode, data: await createBranch({ companyId, payload: values }) }
      : { mode, data: await updateBranch({ companyId, branchId: recordId, payload: values }) },
    onSuccess: ({ mode }) => {
      queryClient.invalidateQueries({ queryKey: companyKeys.all });
      queryClient.invalidateQueries({ queryKey: companyKeys.branches(companyId) });
      setNotice(`Branch ${mode === "create" ? "created" : "updated"} successfully.`);
      setEditor(null);
    },
  });

  const statusMutation = useMutation({
    mutationFn: async ({ branchId, isActive }) => ({
      isActive,
      data: await setBranchStatus({ companyId, branchId, is_active: isActive }),
    }),
    onSuccess: ({ isActive, data }) => {
      queryClient.setQueryData(companyKeys.branches(companyId), (current = []) => current.map((branch) => branch._id === data.branch._id ? data.branch : branch));
      queryClient.invalidateQueries({ queryKey: companyKeys.branches(companyId) });
      if (!isActive && String(data.branch._id) === selectedBranchId) dispatch(setSelectedBranchId(null));
      setNotice(`Branch ${isActive ? "reactivated" : "deactivated"}.`);
      setConfirmation(null);
    },
  });

  const defaultMutation = useMutation({
    mutationFn: (branchId) => setDefaultBranch({ companyId, branchId }),
    onSuccess: ({ branch }) => {
      dispatch(setSelectedBranchId(String(branch._id)));
      queryClient.invalidateQueries({ queryKey: companyKeys.branches(companyId) });
      setNotice(`${branch.branch_name} is now the default branch.`);
      setConfirmation(null);
    },
  });

  function openBranch(mode, branch = null) {
    saveMutation.reset();
    setNotice("");
    const values = mode === "create"
      ? { ...emptyBranchForm }
      : Object.fromEntries(branchEditFields.map((field) => [field, branch[field] ?? emptyBranchForm[field]]));
    setEditor({ mode, recordId: branch?._id, values });
  }

  function changeEditorField(event) {
    const { name, value } = event.target;
    setEditor((current) => ({ ...current, values: { ...current.values, [name]: value } }));
  }

  function confirmStatus(branch) {
    statusMutation.reset();
    setConfirmation({ kind: "status", branch, isActive: !branch.is_active });
  }

  function confirmDefault(branch) {
    defaultMutation.reset();
    setConfirmation({ kind: "default", branch });
  }

  const activeBranchCount = branches.filter((branch) => branch.is_active !== false).length;
  const columns = [
    { key: "branch_name", label: "Branch", emphasis: true },
    { key: "branch_code", label: "Code" },
    { key: "phone", label: "Phone" },
    { key: "default", label: "Default", render: (branch) => branch.is_default ? <span className="inline-flex items-center gap-1 rounded-full border border-[#b9ddd7] bg-[#edf9f6] px-2 py-1 text-[10px] font-extrabold tracking-[.04em] text-[#087e75] uppercase [&_svg]:size-3.5"><Star aria-hidden="true" /> Default</span> : "—" },
    { key: "status", label: "Status", badge: true },
    { key: "actions", label: "Actions", render: (branch) => isAdmin ? <div className="flex items-center gap-[3px] whitespace-nowrap max-[600px]:items-stretch max-[600px]:flex-col [&_button]:text-[#315578] [&_button]:hover:bg-[#e9eef3] [&_button]:hover:text-[#173454] [&_button:disabled]:opacity-40">
      <Button variant="ghost" size="sm" onClick={() => openBranch("edit", branch)}><Edit3 aria-hidden="true" /> Edit</Button>
      {!branch.is_default && <Button variant="ghost" size="sm" onClick={() => confirmDefault(branch)} disabled={branch.is_active === false} title={branch.is_active === false ? "Reactivate the branch before making it default" : undefined}><Star aria-hidden="true" /> Make default</Button>}
      <StatusActionMenu record={branch} disabled={branch.is_active !== false && (branch.is_default || activeBranchCount <= 1)} disabledReason={branch.is_default ? "Change the default branch before deactivating it" : "The last active branch cannot be deactivated"} onSelect={confirmStatus} />
    </div> : <span className="whitespace-nowrap rounded-full border border-[#ace3d9] bg-[#eaf9f5] px-[11px] py-[7px] text-[11px] font-bold text-[#167b74]">Read only</span> },
  ];

  const tableRows = branches.map((branch) => ({ ...branch, status: branch.is_active === false ? "Inactive" : "Active" }));
  const normalizedSearch = search.trim().toLowerCase();
  const filteredRows = normalizedSearch
    ? tableRows.filter((branch) => Object.values(branch).some((value) => typeof value === "string" && value.toLowerCase().includes(normalizedSearch)))
    : tableRows;

  return <>
    <div className="flex h-full min-h-0 flex-col gap-[18px] max-[600px]:gap-3">
      <section className="-mx-[34px] flex min-h-[76px] shrink-0 items-center justify-between gap-6 border-b border-[#dce5ed] bg-white px-[34px] py-3.5 shadow-[0_5px_17px_rgb(23_52_84/10%)] max-[800px]:-mx-[23px] max-[800px]:px-[23px] max-[600px]:-mx-3.5 max-[600px]:min-h-0 max-[600px]:flex-col max-[600px]:items-stretch max-[600px]:gap-3 max-[600px]:px-3.5 max-[600px]:py-[13px]" aria-labelledby="master-list-title">
        <h1 className="flex min-w-0 items-center gap-[9px] text-[21px] font-bold leading-tight text-[#273b54] max-[600px]:text-[19px] [&_svg]:size-[21px] [&_svg]:shrink-0 [&_svg]:text-[#078c7e]" id="master-list-title"><Store aria-hidden="true" />Branches</h1>
        <div className="flex items-center justify-end gap-2.5 max-[600px]:w-full">
          <label className="flex h-[38px] w-[clamp(190px,23vw,320px)] items-center gap-2 rounded-[7px] border border-[#ccd9e5] bg-white px-[11px] text-[#7a8ca2] transition-[border-color,box-shadow] focus-within:border-[#6e9caa] focus-within:shadow-[0_0_0_3px_rgb(14_179_158/12%)] max-[600px]:w-auto max-[600px]:flex-1">
            <Search className="size-[17px] shrink-0" aria-hidden="true" />
            <span className="sr-only">Search branches</span>
            <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} className="min-w-0 flex-1 border-0 bg-transparent text-[13px] text-[#273b54] outline-none placeholder:text-[#8b9bb0]" placeholder="Search branches" />
          </label>
          {isAdmin
            ? <Button className="bg-[#111827] text-white shadow-[0_3px_8px_rgb(17_24_39/18%)] hover:bg-[#283548]" size="icon" aria-label="Create branch" title="Create branch" onClick={() => openBranch("create")}><Plus aria-hidden="true" /></Button>
            : <span className="whitespace-nowrap rounded-full border border-[#ace3d9] bg-[#eaf9f5] px-[11px] py-[7px] text-[11px] font-bold text-[#167b74]">Read-only access</span>}
        </div>
      </section>
      {notice && <div className="flex items-center gap-2 rounded-[7px] border border-[#b9ddd7] bg-[#edf9f6] px-[13px] py-[11px] text-xs font-bold text-[#087e75] [&_svg]:size-[17px]" role="status"><CheckCircle2 aria-hidden="true" /> {notice}</div>}
      <DataTable columns={columns} rows={filteredRows} emptyTitle={normalizedSearch ? "No matching results" : "No branches to show"} emptyDescription={normalizedSearch ? "Try a different branch search." : "Accessible branches will appear here."} paginated pageSize={10} fillHeight resetKey={`branch:${normalizedSearch}`} />
    </div>

    {editor && <MasterDialog title={`${editor.mode === "create" ? "Create" : "Edit"} branch`} description="Update the branch information below." onClose={() => setEditor(null)}>
      <form className="grid gap-6" onSubmit={(event) => { event.preventDefault(); saveMutation.mutate(editor); }}>
        <BranchFields values={editor.values} onChange={changeEditorField} idPrefix="manage-branch" />
        <MasterFormActions pending={saveMutation.isPending} error={errorMessage(saveMutation.error)} submitLabel={editor.mode === "create" ? "Create branch" : "Save branch"} onCancel={() => setEditor(null)} />
      </form>
    </MasterDialog>}

    {confirmation?.kind === "status" && <ConfirmationDialog
      title={`${confirmation.isActive ? "Reactivate" : "Deactivate"} ${confirmation.branch.branch_name}?`}
      description={confirmation.isActive ? "This record will become available again." : "This record will be hidden from active workspace selection. No data will be deleted."}
      confirmLabel={`${confirmation.isActive ? "Reactivate" : "Deactivate"} branch`}
      destructive={!confirmation.isActive}
      pending={statusMutation.isPending}
      error={errorMessage(statusMutation.error)}
      onCancel={() => setConfirmation(null)}
      onConfirm={() => statusMutation.mutate({ branchId: confirmation.branch._id, isActive: confirmation.isActive })}
    />}
    {confirmation?.kind === "default" && <ConfirmationDialog
      title={`Make ${confirmation.branch.branch_name} the default?`}
      description="The current default branch will be replaced atomically."
      confirmLabel="Change default branch"
      pending={defaultMutation.isPending}
      error={errorMessage(defaultMutation.error)}
      onCancel={() => setConfirmation(null)}
      onConfirm={() => defaultMutation.mutate(confirmation.branch._id)}
    />}
  </>;
}
