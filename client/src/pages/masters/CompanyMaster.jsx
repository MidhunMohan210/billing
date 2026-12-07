import { useState } from "react";
import { notifySuccess } from "@/lib/notifications";
import { useDispatch, useSelector } from "react-redux";
import { Building2, Edit3, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/common/DataTable";
import { CompanyForm } from "@/components/masters/MasterForms";
import { companyFormValues, emptyCompanyForm } from "@/schemas/companySchema";
import {
  ConfirmationDialog,
  MasterDialog,
} from "@/components/common/MasterDialog";
import { StatusActionMenu } from "@/components/masters/StatusActionMenu";
import { useCompanyStatusMutation, useCreateCompanyMutation, useUpdateCompanyMutation } from "@/queries/companyQueries";
import { setSelectedBranchId, setSelectedCompanyId } from "@/redux/slices/workspaceSlice";

function errorMessage(error) {
  return (
    error?.response?.data?.message ||
    (error ? "The request could not be completed. Please try again." : "")
  );
}

export default function CompanyMaster({ companies, canCreateCompany }) {
  const dispatch = useDispatch();
  const selectedCompanyId = useSelector((state) => state.workspace.selectedCompanyId);
  const [editor, setEditor] = useState(null);
  const [statusConfirmation, setStatusConfirmation] = useState(null);
  const [search, setSearch] = useState("");
  const canManage = Boolean(canCreateCompany);

  const createMutation = useCreateCompanyMutation((data) => {
    dispatch(setSelectedCompanyId(String(data.company._id)));
    dispatch(setSelectedBranchId(String(data.main_branch._id)));
    notifySuccess("Company created successfully.");
    setEditor(null);
  });
  const updateMutation = useUpdateCompanyMutation(() => {
    notifySuccess("Company updated successfully.");
    setEditor(null);
  });
  const saveMutation = editor?.mode === "create" ? createMutation : updateMutation;

  const statusMutation = useCompanyStatusMutation(({ isActive }) => {
    notifySuccess(`Company ${isActive ? "reactivated" : "deactivated"}.`);
    setStatusConfirmation(null);
  });

  function openCompany(mode, company = null) {
    if (mode === "edit" && (company?.is_active === false || String(company?._id) === selectedCompanyId)) return;
    createMutation.reset();
    updateMutation.reset();
    const values =
      mode === "create"
        ? { ...emptyCompanyForm }
        : companyFormValues(company);
    setEditor({ mode, recordId: company?._id, values });
  }


  function isSelectedActiveCompany(company) {
    return company.is_active !== false && String(company._id) === selectedCompanyId;
  }

  function confirmStatus(company) {
    if (isSelectedActiveCompany(company)) return;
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
          <div className="flex items-center justify-end gap-2 whitespace-nowrap [&_button]:text-[#1e293b] [&_button]:hover:bg-accent [&_button]:hover:text-[#173454]">
            <Button
              variant="ghost"
              size="sm"
              disabled={company.is_active === false || String(company._id) === selectedCompanyId}
              title={String(company._id) === selectedCompanyId ? "Switch to another company before editing this company" : company.is_active === false ? "Reactivate the company before editing it" : undefined}
              onClick={() => openCompany("edit", company)}
            >
              <Edit3 aria-hidden="true" /> Edit
            </Button>
            <StatusActionMenu
              record={company}
              disabled={isSelectedActiveCompany(company)}
              disabledReason="Switch to another company before deactivating this company"
              onSelect={confirmStatus}
            />
          </div>
        ) : (
          <span className="whitespace-nowrap rounded-full border border-[#bfdbfe] bg-accent px-[11px] py-[7px] text-[11px] font-bold text-primary">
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
          className="-mx-[34px] flex min-h-[70px] shrink-0 items-center justify-between gap-6 border-b border-[#dce5ed] bg-white px-[34px] py-1.5 shadow-[0_5px_17px_rgb(23_52_84/10%)] max-[800px]:-mx-[23px] max-[800px]:px-[23px] max-[600px]:-mx-3.5 max-[600px]:min-h-0 max-[600px]:flex-col max-[600px]:items-stretch max-[600px]:gap-3 max-[600px]:px-3.5 max-[600px]:py-[13px]"
          aria-labelledby="master-list-title"
        >
          <h1
            className="flex min-w-0 items-center gap-[9px] text-[21px] font-bold leading-tight text-[#273b54] max-[600px]:text-[19px] [&_svg]:size-[21px] [&_svg]:shrink-0 [&_svg]:text-primary"
            id="master-list-title"
          >
            <Building2 aria-hidden="true" />
            Companies
          </h1>
          <div className="flex items-center justify-end gap-2.5 max-[600px]:w-full">
            <label className="flex h-[38px] w-[clamp(190px,23vw,320px)] items-center gap-2 rounded-[7px] border border-[#ccd9e5] bg-white px-[11px] text-[#7a8ca2] transition-[border-color,box-shadow] focus-within:border-primary focus-within:shadow-[0_0_0_3px_rgb(37_99_235/12%)] max-[600px]:w-auto max-[600px]:flex-1">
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
                variant="secondary"
                className="shadow-[0_3px_8px_rgb(20_47_80/18%)]"
                size="icon"
                aria-label="Create company"
                title="Create company"
                onClick={() => openCompany("create")}
              >
                <Plus aria-hidden="true" />
              </Button>
            ) : (
              <span className="whitespace-nowrap rounded-full border border-[#bfdbfe] bg-accent px-[11px] py-[7px] text-[11px] font-bold text-primary">
                Read-only access
              </span>
            )}
          </div>
        </section>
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
          gridLines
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
          <CompanyForm
            key={editor.recordId ?? "create"}
            creating={editor.mode === "create"}
            initialValues={editor.values}
            pending={saveMutation.isPending}
            error={editor.mode === "edit" && String(editor.recordId) === selectedCompanyId ? "Switch to another company before editing this company" : errorMessage(saveMutation.error)}
            onSubmit={(values) => {
              if (editor.mode === "create") return createMutation.mutateAsync(values);
              if (String(editor.recordId) === selectedCompanyId) return;
              return updateMutation.mutateAsync({ companyId: editor.recordId, payload: values });
            }}
            onCancel={() => setEditor(null)}
          />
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
          onConfirm={() => {
            if (!statusConfirmation.isActive && isSelectedActiveCompany(statusConfirmation.company)) return;
            statusMutation.mutate({
              companyId: statusConfirmation.company._id,
              isActive: statusConfirmation.isActive,
            });
          }}
        />
      )}
    </>
  );
}
