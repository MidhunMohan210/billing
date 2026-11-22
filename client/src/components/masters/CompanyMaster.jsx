import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useDispatch } from "react-redux";
import { Building2, CheckCircle2, Edit3, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/common/DataTable";
import {
  CompanyFields,
  MainBranchFields,
  MasterFormActions,
  emptyCompanyForm,
} from "@/components/masters/MasterForms";
import {
  ConfirmationDialog,
  MasterDialog,
} from "@/components/masters/MasterDialog";
import { StatusActionMenu } from "@/components/masters/StatusActionMenu";
import {
  companyKeys,
  createCompany,
  setCompanyStatus,
  updateCompany,
} from "@/lib/companyQueries";
import { setSelectedBranchId, setSelectedCompanyId } from "@/store";

const companyEditFields = ["company_name", "business_type", "phone", "email"];

function errorMessage(error) {
  return (
    error?.response?.data?.message ||
    (error ? "The request could not be completed. Please try again." : "")
  );
}

export default function CompanyMaster({ companies }) {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const [editor, setEditor] = useState(null);
  const [statusConfirmation, setStatusConfirmation] = useState(null);
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const canManage = companies.some((company) => company.role === "admin");

  const saveMutation = useMutation({
    mutationFn: async ({ mode, recordId, values }) =>
      mode === "create"
        ? { mode, data: await createCompany(values) }
        : {
            mode,
            data: await updateCompany({ companyId: recordId, payload: values }),
          },
    onSuccess: ({ mode, data }) => {
      if (mode === "create") {
        const companyId = String(data.company._id);
        const branchId = String(data.main_branch._id);
        queryClient.setQueryData(companyKeys.all, (current = []) => [
          ...current,
          { ...data.company, role: "admin" },
        ]);
        dispatch(setSelectedCompanyId(companyId));
        dispatch(setSelectedBranchId(branchId));
        queryClient.setQueryData(companyKeys.branches(companyId), [
          data.main_branch,
        ]);
      }
      queryClient.invalidateQueries({ queryKey: companyKeys.all });
      setNotice(
        `Company ${mode === "create" ? "created" : "updated"} successfully.`,
      );
      setEditor(null);
    },
  });

  const statusMutation = useMutation({
    mutationFn: async ({ companyId, isActive }) => ({
      isActive,
      data: await setCompanyStatus({ companyId, is_active: isActive }),
    }),
    onSuccess: ({ isActive, data }) => {
      queryClient.setQueryData(companyKeys.all, (current = []) =>
        current.map((company) =>
          company._id === data.company._id
            ? { ...company, ...data.company }
            : company,
        ),
      );
      queryClient.invalidateQueries({ queryKey: companyKeys.all });
      setNotice(`Company ${isActive ? "reactivated" : "deactivated"}.`);
      setStatusConfirmation(null);
    },
  });

  function openCompany(mode, company = null) {
    saveMutation.reset();
    setNotice("");
    const values =
      mode === "create"
        ? { ...emptyCompanyForm }
        : Object.fromEntries(
            companyEditFields.map((field) => [
              field,
              company[field] ?? emptyCompanyForm[field],
            ]),
          );
    setEditor({ mode, recordId: company?._id, values });
  }

  function changeEditorField(event) {
    const { name, value } = event.target;
    setEditor((current) => ({
      ...current,
      values: { ...current.values, [name]: value },
    }));
  }

  function confirmStatus(company) {
    statusMutation.reset();
    setStatusConfirmation({ company, isActive: !company.is_active });
  }

  const columns = [
    { key: "company_name", label: "Company", emphasis: true },
    { key: "business_type", label: "Business Type" },
    { key: "phone", label: "Phone" },
    { key: "status", label: "Status", badge: true },
    {
      key: "actions",
      label: "Actions",
      render: (company) =>
        company.role === "admin" ? (
          <div className="flex items-center gap-[3px] whitespace-nowrap max-[600px]:items-stretch max-[600px]:flex-col [&_button]:text-[#315578] [&_button]:hover:bg-[#e9eef3] [&_button]:hover:text-[#173454]">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => openCompany("edit", company)}
            >
              <Edit3 aria-hidden="true" /> Edit
            </Button>
            <StatusActionMenu record={company} onSelect={confirmStatus} />
          </div>
        ) : (
          <span className="whitespace-nowrap rounded-full border border-[#ace3d9] bg-[#eaf9f5] px-[11px] py-[7px] text-[11px] font-bold text-[#167b74]">
            Read only
          </span>
        ),
    },
  ];

  const tableRows = companies.map((company) => ({
    ...company,
    status: company.is_active === false ? "Inactive" : "Active",
  }));
  const normalizedSearch = search.trim().toLowerCase();
  const filteredRows = normalizedSearch
    ? tableRows.filter((company) =>
        Object.values(company).some(
          (value) =>
            typeof value === "string" &&
            value.toLowerCase().includes(normalizedSearch),
        ),
      )
    : tableRows;

  return (
    <>
      <div className="flex h-full min-h-0 flex-col gap-[18px] max-[600px]:gap-3">
        <section
          className="-mx-[34px] flex min-h-[76px] shrink-0 items-center justify-between gap-6 border-b border-[#dce5ed] bg-white px-[34px] py-3.5 shadow-[0_5px_17px_rgb(23_52_84/10%)] max-[800px]:-mx-[23px] max-[800px]:px-[23px] max-[600px]:-mx-3.5 max-[600px]:min-h-0 max-[600px]:flex-col max-[600px]:items-stretch max-[600px]:gap-3 max-[600px]:px-3.5 max-[600px]:py-[13px]"
          aria-labelledby="master-list-title"
        >
          <h1
            className="flex min-w-0 items-center gap-[9px] text-[21px] font-bold leading-tight text-[#273b54] max-[600px]:text-[19px] [&_svg]:size-[21px] [&_svg]:shrink-0 [&_svg]:text-[#078c7e]"
            id="master-list-title"
          >
            <Building2 aria-hidden="true" />
            Companies
          </h1>
          <div className="flex items-center justify-end gap-2.5 max-[600px]:w-full">
            <label className="flex h-[38px] w-[clamp(190px,23vw,320px)] items-center gap-2 rounded-[7px] border border-[#ccd9e5] bg-white px-[11px] text-[#7a8ca2] transition-[border-color,box-shadow] focus-within:border-[#6e9caa] focus-within:shadow-[0_0_0_3px_rgb(14_179_158/12%)] max-[600px]:w-auto max-[600px]:flex-1">
              <Search className="size-[17px] shrink-0" aria-hidden="true" />
              <span className="sr-only">Search companies</span>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="min-w-0 flex-1 border-0 bg-transparent text-[13px] text-[#273b54] outline-none placeholder:text-[#8b9bb0]"
                placeholder="Search companies"
              />
            </label>
            {canManage ? (
              <Button
                className="bg-[#111827] text-white shadow-[0_3px_8px_rgb(17_24_39/18%)] hover:bg-[#283548]"
                size="icon"
                aria-label="Create company"
                title="Create company"
                onClick={() => openCompany("create")}
              >
                <Plus aria-hidden="true" />
              </Button>
            ) : (
              <span className="whitespace-nowrap rounded-full border border-[#ace3d9] bg-[#eaf9f5] px-[11px] py-[7px] text-[11px] font-bold text-[#167b74]">
                Read-only access
              </span>
            )}
          </div>
        </section>
        {notice && (
          <div
            className="flex items-center gap-2 rounded-[7px] border border-[#b9ddd7] bg-[#edf9f6] px-[13px] py-[11px] text-xs font-bold text-[#087e75] [&_svg]:size-[17px]"
            role="status"
          >
            <CheckCircle2 aria-hidden="true" /> {notice}
          </div>
        )}
        <DataTable
          columns={columns}
          rows={filteredRows}
          emptyTitle={
            normalizedSearch ? "No matching results" : "No companies to show"
          }
          emptyDescription={
            normalizedSearch
              ? "Try a different company search."
              : "Accessible companies will appear here."
          }
          paginated
          pageSize={10}
          fillHeight
          resetKey={`company:${normalizedSearch}`}
        />
      </div>

      {editor && (
        <MasterDialog
          title={`${editor.mode === "create" ? "Create" : "Edit"} company`}
          description={
            editor.mode === "create"
              ? "A Main Branch and admin membership will be created automatically."
              : "Update the company information below."
          }
          onClose={() => setEditor(null)}
        >
          <form
            className="grid gap-6"
            onSubmit={(event) => {
              event.preventDefault();
              saveMutation.mutate(editor);
            }}
          >
            <CompanyFields
              values={editor.values}
              onChange={changeEditorField}
              idPrefix="manage-company"
              phoneLabel={
                editor.mode === "create" ? "Phone / Main Branch phone" : "Phone"
              }
            />
            {editor.mode === "create" && (
              <MainBranchFields
                values={editor.values}
                onChange={changeEditorField}
                idPrefix="manage-company-main"
              />
            )}
            <MasterFormActions
              pending={saveMutation.isPending}
              error={errorMessage(saveMutation.error)}
              submitLabel={
                editor.mode === "create" ? "Create company" : "Save company"
              }
              onCancel={() => setEditor(null)}
            />
          </form>
        </MasterDialog>
      )}

      {statusConfirmation && (
        <ConfirmationDialog
          title={`${statusConfirmation.isActive ? "Reactivate" : "Deactivate"} ${statusConfirmation.company.company_name}?`}
          description={
            statusConfirmation.isActive
              ? "This record will become available again."
              : "This record will be hidden from active workspace selection. No data will be deleted."
          }
          confirmLabel={`${statusConfirmation.isActive ? "Reactivate" : "Deactivate"} company`}
          destructive={!statusConfirmation.isActive}
          pending={statusMutation.isPending}
          error={errorMessage(statusMutation.error)}
          onCancel={() => setStatusConfirmation(null)}
          onConfirm={() =>
            statusMutation.mutate({
              companyId: statusConfirmation.company._id,
              isActive: statusConfirmation.isActive,
            })
          }
        />
      )}
    </>
  );
}
