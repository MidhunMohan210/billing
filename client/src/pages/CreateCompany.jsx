import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useDispatch } from "react-redux";
import { Building2, LogOut, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CompanyFields, MainBranchFields, emptyCompanyForm } from "@/components/masters/MasterForms";
import { ConfirmationDialog } from "@/components/masters/MasterDialog";
import { companyKeys, createCompany, setCompanyStatus } from "@/lib/companyQueries";
import { setSelectedBranchId, setSelectedCompanyId } from "@/store";

export default function CreateCompany({ user, onLogout, loggingOut = false, logoutError = "", companies = [] }) {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const [form, setForm] = useState(emptyCompanyForm);
  const [reactivating, setReactivating] = useState(null);
  const inactiveCompanies = companies.filter((company) => company.is_active === false);
  const mutation = useMutation({
    mutationFn: createCompany,
    onSuccess: ({ company, main_branch: mainBranch }) => {
      const companyId = String(company._id);
      const branchId = String(mainBranch._id);
      queryClient.setQueryData(companyKeys.all, (companies = []) => [...companies, company]);
      queryClient.setQueryData(companyKeys.branches(companyId), [mainBranch]);
      dispatch(setSelectedCompanyId(companyId));
      dispatch(setSelectedBranchId(branchId));
      queryClient.invalidateQueries({ queryKey: companyKeys.all });
      queryClient.invalidateQueries({ queryKey: companyKeys.branches(companyId) });
    },
  });
  const statusMutation = useMutation({
    mutationFn: setCompanyStatus,
    onSuccess: ({ company }) => {
      const companyId = String(company._id);
      queryClient.setQueryData(companyKeys.all, (current = []) => current.map((item) => item._id === company._id ? { ...item, ...company } : item));
      dispatch(setSelectedCompanyId(companyId));
      dispatch(setSelectedBranchId(null));
      queryClient.invalidateQueries({ queryKey: companyKeys.all });
      queryClient.invalidateQueries({ queryKey: companyKeys.branches(companyId) });
      setReactivating(null);
    },
  });

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function submit(event) {
    event.preventDefault();
    mutation.mutate(form);
  }

  const errorMessage = mutation.error?.response?.data?.message ||
    (mutation.error ? "Could not create the company. Please try again." : "");

  return (
    <main className="min-h-dvh bg-[#f8fafc] font-sans text-[#23354d]">
      <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-[18px] border-b border-[#2c435e] bg-[#1d2d40] px-7 py-2.5 text-white shadow-[0_3px_12px_#142d4d1f] max-[600px]:items-start max-[600px]:px-3.5 max-[600px]:py-3">
        <div className="flex items-center gap-2.5 text-[13px] font-extrabold tracking-[.14em]">
          <img className="size-[29px] brightness-0 invert" src="/images/retail-billing-logo.png" alt="" />
          <span>RETAIL <strong>BILLING</strong></span>
        </div>
        <div className="flex items-center gap-[13px] text-[13px] font-semibold max-[600px]:flex-col max-[600px]:items-end max-[600px]:gap-[5px]">
          <span className="max-[600px]:max-w-[125px] max-[600px]:overflow-hidden max-[600px]:text-ellipsis max-[600px]:whitespace-nowrap">{user.name}</span>
          <Button className="border-[#607086] bg-transparent text-white hover:bg-white/10 hover:text-white" variant="outline" size="sm" onClick={onLogout} disabled={loggingOut}><LogOut aria-hidden="true" /> {loggingOut ? "Signing out…" : "Log out"}</Button>
        </div>
      </header>
      {logoutError && <p role="alert" className="mx-auto mt-4 w-[min(calc(100%_-_28px),920px)] text-sm text-destructive">{logoutError}</p>}

      <div className="mx-auto w-[min(calc(100%_-_28px),920px)] py-[42px] pb-[60px] max-[600px]:pt-5">
        {inactiveCompanies.length > 0 && <Card className="mb-5 w-[min(100%,960px)] gap-0 border-[#d9e4ef]">
          <CardHeader>
            <CardTitle>Inactive companies</CardTitle>
            <CardDescription>Reactivate an existing company or create a new one below.</CardDescription>
          </CardHeader>
          <CardContent className="pt-5">
            <div className="grid gap-2.5">
              {inactiveCompanies.map((company) => <div className="flex items-center justify-between gap-4 rounded-lg border border-[#e1e8ef] bg-[#f8fafc] px-3.5 py-[13px] max-[600px]:items-stretch max-[600px]:flex-col" key={company._id}>
                <span className="grid min-w-0 gap-[3px]"><strong className="overflow-hidden text-ellipsis whitespace-nowrap text-[13px] text-[#29425e]">{company.company_name}</strong><small className="text-[11px] text-[#7c8ba0]">{company.business_type}</small></span>
                {company.role === "admin" ? <Button className="max-[600px]:w-full" type="button" variant="outline" size="sm" onClick={() => { statusMutation.reset(); setReactivating(company); }}><RotateCcw aria-hidden="true" /> Reactivate</Button> : <span className="whitespace-nowrap rounded-full border border-[#bfdbfe] bg-accent px-[11px] py-[7px] text-[11px] font-bold text-primary">Read only</span>}
              </div>)}
            </div>
          </CardContent>
        </Card>}
        <Card className="gap-0 overflow-hidden border-[#d9e4ef] shadow-[0_10px_35px_#17345412]">
          <CardHeader className="relative border-b border-[#e3eaf1] bg-[#f8fafc] pt-7 pr-8 pb-6 pl-[92px] max-[600px]:pt-[23px] max-[600px]:pr-5 max-[600px]:pb-5 max-[600px]:pl-[72px]">
            <div className="absolute top-[27px] left-8 grid size-[43px] place-items-center rounded-[10px] bg-accent text-primary max-[600px]:top-[21px] max-[600px]:left-5 max-[600px]:size-[39px] [&_svg]:size-[22px]"><Building2 aria-hidden="true" /></div>
            <CardTitle className="text-[22px] text-[#23354d] max-[600px]:text-[19px]">Create your company</CardTitle>
            <CardDescription className="mt-[5px] text-[#71829b]">
              {inactiveCompanies.length
                ? "Create a new company if you do not want to reactivate an existing one."
                : "Set up your company and Main Branch to enter the billing workspace."}
            </CardDescription>
          </CardHeader>
          <CardContent className="px-8 pt-[29px] pb-[34px] max-[600px]:px-5 max-[600px]:pt-[23px] max-[600px]:pb-[27px]">
            <form className="grid gap-[29px]" onSubmit={submit}>
              <CompanyFields values={form} onChange={updateField} idPrefix="create-company" phoneLabel="Phone / Main Branch phone" />
              <MainBranchFields values={form} onChange={updateField} idPrefix="create-company-main" />

              {errorMessage && <p className="text-[13px] text-[#b3483c]" role="alert">{errorMessage}</p>}
              <div className="flex items-center justify-end gap-[15px] pt-1 max-[600px]:flex-col max-[600px]:items-stretch">
                <Button className="min-w-[148px] bg-primary text-primary-foreground hover:bg-primary/90 max-[600px]:w-full" type="submit" disabled={mutation.isPending}>
                  {mutation.isPending ? "Creating company…" : "Create company and Main Branch"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
      {reactivating && <ConfirmationDialog
        title={`Reactivate ${reactivating.company_name}?`}
        description="The company will become selectable again with its existing active branches."
        confirmLabel="Reactivate company"
        pending={statusMutation.isPending}
        error={statusMutation.error?.response?.data?.message}
        onCancel={() => setReactivating(null)}
        onConfirm={() => statusMutation.mutate({ companyId: reactivating._id, is_active: true })}
      />}
    </main>
  );
}
