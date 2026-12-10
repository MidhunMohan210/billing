import { useState } from "react";
import { CheckCircle2, Edit3, Percent, Plus, Search, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/common/DataTable";
import { ConfirmationDialog, MasterDialog } from "@/components/common/MasterDialog";
import { MasterFormActions, emptyTaxForm, TaxFields } from "@/components/masters/MasterForms";
import { StatusActionMenu } from "@/components/masters/StatusActionMenu";
import { useDefaultTaxMutation, useSaveTaxMutation, useTaxesQuery, useTaxStatusMutation } from "@/queries/taxQueries";

function errorMessage(error) {
  return error?.response?.data?.message || (error ? "The request could not be completed. Please try again." : "");
}

export default function TaxMaster({ selectedCompany }) {
  const [editor, setEditor] = useState(null);
  const [confirmation, setConfirmation] = useState(null);
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const companyId = selectedCompany._id;
  const isAdmin = selectedCompany.role === "admin";
  const taxesQuery = useTaxesQuery(companyId, Boolean(companyId));
  const taxes = taxesQuery.data ?? [];

  const saveMutation = useSaveTaxMutation(companyId, ({ mode }) => {
    setNotice(`Tax configuration ${mode === "create" ? "created" : "updated"} successfully.`);
    setEditor(null);
  });
  const statusMutation = useTaxStatusMutation(companyId, ({ tax }) => {
    setNotice(`Tax configuration ${tax.is_active === false ? "deactivated" : "reactivated"}.`);
    setConfirmation(null);
  });
  const defaultMutation = useDefaultTaxMutation(companyId, ({ tax }) => { setNotice(`${tax.tax_name} is now the default tax.`); setConfirmation(null); });

  function openTax(mode, tax = null) {
    saveMutation.reset();
    setNotice("");
    setEditor({
      mode,
      recordId: tax?._id,
      values: mode === "create" ? { ...emptyTaxForm } : {
        tax_code: tax.tax_code,
        tax_name: tax.tax_name,
        tax_type: tax.tax_type,
        tax_rate: tax.tax_rate,
        cess_rate: tax.cess_rate,
        is_tax_inclusive: tax.is_tax_inclusive,
        effective_from: tax.effective_from.slice(0, 10),
        effective_to: tax.effective_to?.slice(0, 10) ?? "",
      },
    });
  }

  function changeEditorField(event) {
    const { name, value, checked, type } = event.target;
    setEditor((current) => ({ ...current, values: { ...current.values, [name]: type === "checkbox" ? checked : value } }));
  }

  function confirmStatus(tax) {
    statusMutation.reset();
    setConfirmation({ tax, isActive: !tax.is_active });
  }

  const rows = taxes.map((tax) => ({ ...tax, rate: tax.tax_rate, cess: tax.cess_rate, inclusive: tax.is_tax_inclusive ? "Inclusive" : "Exclusive", effective: tax.effective_from?.slice(0, 10), status: tax.is_active === false ? "Inactive" : "Active" }));
  const normalizedSearch = search.trim().toLowerCase();
  const filteredRows = normalizedSearch
    ? rows.filter((tax) => [tax.tax_name, tax.tax_type, String(tax.tax_rate)].some((value) => value.toLowerCase().includes(normalizedSearch)))
    : rows;
  const columns = [
    { key: "tax_code", label: "Code", emphasis: true },
    { key: "tax_name", label: "Tax" },
    { key: "tax_type", label: "Type" },
    { key: "rate", label: "Rate" },
    { key: "cess", label: "Cess" },
    { key: "inclusive", label: "Price" },
    { key: "effective", label: "Effective from" },
    { key: "default", label: "Default", render: (tax) => tax.is_default ? <span className="inline-flex items-center gap-1 text-xs font-bold text-primary"><Star aria-hidden="true" /> Default</span> : "—" },
    { key: "status", label: "Status", badge: true },
    { key: "actions", label: "Actions", render: (tax) => isAdmin ? <div className="flex items-center gap-[3px] whitespace-nowrap [&_button]:text-[#315578] [&_button]:hover:bg-accent [&_button]:hover:text-[#173454]">
      <Button variant="ghost" size="sm" onClick={() => openTax("edit", tax)}><Edit3 aria-hidden="true" /> Edit</Button>
      {!tax.is_default && <Button variant="ghost" size="sm" disabled={tax.is_active === false} onClick={() => { defaultMutation.reset(); setConfirmation({ kind: "default", tax }); }}><Star aria-hidden="true" /> Default</Button>}
      <StatusActionMenu record={tax} onSelect={confirmStatus} />
    </div> : <span className="whitespace-nowrap rounded-full border border-[#bfdbfe] bg-accent px-[11px] py-[7px] text-[11px] font-bold text-primary">Read only</span> },
  ];

  return <>
    <div className="flex h-full min-h-0 flex-col gap-[18px] max-[600px]:gap-3">
      <section className="-mx-[34px] flex min-h-[76px] shrink-0 items-center justify-between gap-6 border-b border-[#dce5ed] bg-white px-[34px] py-3.5 shadow-[0_5px_17px_rgb(23_52_84/10%)] max-[800px]:-mx-[23px] max-[800px]:px-[23px] max-[600px]:-mx-3.5 max-[600px]:min-h-0 max-[600px]:flex-col max-[600px]:items-stretch max-[600px]:gap-3 max-[600px]:px-3.5 max-[600px]:py-[13px]" aria-labelledby="master-list-title">
        <h1 className="flex min-w-0 items-center gap-[9px] text-[21px] font-bold leading-tight text-[#273b54] max-[600px]:text-[19px] [&_svg]:size-[21px] [&_svg]:shrink-0 [&_svg]:text-primary" id="master-list-title"><Percent aria-hidden="true" />Tax configurations</h1>
        <div className="flex items-center justify-end gap-2.5 max-[600px]:w-full">
          <label className="flex h-[38px] w-[clamp(190px,23vw,320px)] items-center gap-2 rounded-[7px] border border-[#ccd9e5] bg-white px-[11px] text-[#7a8ca2] focus-within:border-primary focus-within:shadow-[0_0_0_3px_rgb(37_99_235/12%)] max-[600px]:w-auto max-[600px]:flex-1"><Search className="size-[17px] shrink-0" aria-hidden="true" /><span className="sr-only">Search tax configurations</span><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} className="min-w-0 flex-1 border-0 bg-transparent text-[13px] text-[#273b54] outline-none placeholder:text-[#8b9bb0]" placeholder="Search taxes" /></label>
          {isAdmin && <Button variant="secondary" className="shadow-[0_3px_8px_rgb(20_47_80/18%)]" size="icon" aria-label="Create tax configuration" title="Create tax configuration" onClick={() => openTax("create")}><Plus aria-hidden="true" /></Button>}
        </div>
      </section>
      {notice && <div className="flex items-center gap-2 rounded-[7px] border border-[#b9ddd7] bg-[#edf9f6] px-[13px] py-[11px] text-xs font-bold text-[#087e75]" role="status"><CheckCircle2 aria-hidden="true" /> {notice}</div>}
      {taxesQuery.isError ? <p className="rounded-md border border-[#efcbc6] bg-[#fff3f1] px-3 py-2.5 text-sm text-[#ad4438]" role="alert">{errorMessage(taxesQuery.error)}</p> : <DataTable columns={columns} rows={filteredRows} emptyTitle={normalizedSearch ? "No matching results" : "No tax configurations to show"} emptyDescription={normalizedSearch ? "Try a different tax search." : "Create a tax configuration to begin."} paginated pageSize={10} fillHeight resetKey={`tax:${normalizedSearch}`} />}
    </div>
    {editor && <MasterDialog title={`${editor.mode === "create" ? "Create" : "Edit"} tax configuration`} description="Update the tax information below." onClose={() => setEditor(null)}><form className="grid gap-6" onSubmit={(event) => { event.preventDefault(); saveMutation.mutate({ ...editor, values: { ...editor.values, effective_to: editor.values.effective_to || null } }); }}><TaxFields values={editor.values} onChange={changeEditorField} idPrefix="manage-tax" /><MasterFormActions pending={saveMutation.isPending} error={errorMessage(saveMutation.error)} submitLabel={editor.mode === "create" ? "Create tax" : "Save tax"} onCancel={() => setEditor(null)} /></form></MasterDialog>}
    {confirmation?.kind !== "default" && confirmation && <ConfirmationDialog title={`${confirmation.isActive ? "Reactivate" : "Deactivate"} ${confirmation.tax.tax_name}?`} description={confirmation.isActive ? "This record will become available again." : "This record will no longer be available for new transactions. No data will be deleted."} confirmLabel={`${confirmation.isActive ? "Reactivate" : "Deactivate"} tax`} destructive={!confirmation.isActive} pending={statusMutation.isPending} error={errorMessage(statusMutation.error)} onCancel={() => setConfirmation(null)} onConfirm={() => statusMutation.mutate({ taxId: confirmation.tax._id, isActive: confirmation.isActive })} />}
    {confirmation?.kind === "default" && <ConfirmationDialog title={`Make ${confirmation.tax.tax_name} the default?`} description="The current default tax will be replaced." confirmLabel="Set default tax" pending={defaultMutation.isPending} error={errorMessage(defaultMutation.error)} onCancel={() => setConfirmation(null)} onConfirm={() => defaultMutation.mutate(confirmation.tax._id)} />}
  </>;
}
