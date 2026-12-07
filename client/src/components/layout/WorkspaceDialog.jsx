import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Building2, Check, Store, X } from "lucide-react";
import { useBranchesQuery } from "@/queries/branchQueries";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CloudLoader } from "@/components/common/CloudLoader";

export function WorkspaceDialog({ companies, companyId, branchId, onSwitch, onClose, onSwitchingChange }) {
  const [step, setStep] = useState("company");
  const [draftCompanyId, setDraftCompanyId] = useState(companyId);
  const [draftBranchId, setDraftBranchId] = useState(branchId);
  const [error, setError] = useState("");
  const [switching, setSwitching] = useState(false);
  const [destination, setDestination] = useState(null);
  const switchingRef = useRef(false);
  const mountedRef = useRef(true);
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const selectedCompany = companies.find((company) => String(company._id ?? company.id) === draftCompanyId);
  const branchesQuery = useBranchesQuery(draftCompanyId, step === "branch" && Boolean(selectedCompany));
  const branches = (branchesQuery.data ?? []).filter((branch) => branch.is_active !== false);
  const validBranch = branches.some((branch) => String(branch._id ?? branch.id) === draftBranchId);
  const currentWorkspace = draftCompanyId === companyId && draftBranchId === branchId;

  useEffect(() => {
    mountedRef.current = true;
    const previousFocus = document.activeElement;
    closeRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function handleKeyDown(event) {
      if (switchingRef.current) {
        if (event.key === "Escape" || event.key === "Tab") event.preventDefault();
        return;
      }
      if (event.key === "Escape") onCloseRef.current();
      if (event.key !== "Tab") return;
      const focusable = dialogRef.current?.querySelectorAll('button:not(:disabled)');
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      mountedRef.current = false;
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      previousFocus?.focus?.();
    };
  }, []);

  function chooseCompany(id) {
    setDraftCompanyId(id);
    setDraftBranchId(id === companyId ? branchId : null);
    setError("");
  }

  async function switchWorkspace() {
    if (switchingRef.current || !selectedCompany || !validBranch || currentWorkspace) return;
    switchingRef.current = true;
    setSwitching(true);
    const branch = branches.find((branch) => String(branch._id ?? branch.id) === draftBranchId);
    setDestination({ companyName: selectedCompany.company_name ?? selectedCompany.name, branchName: branch.branch_name ?? branch.name });
    setError("");
    onSwitchingChange?.(true);
    dialogRef.current?.focus();
    const [result] = await Promise.allSettled([
      Promise.resolve().then(() => onSwitch(draftCompanyId, draftBranchId)),
      new Promise((resolve) => setTimeout(resolve, 1200)),
    ]);
    if (!mountedRef.current) return;
    switchingRef.current = false;
    setSwitching(false);
    onSwitchingChange?.(false);
    if (result.status === "fulfilled" && result.value) onCloseRef.current();
    else setError("Could not switch workspace. Please try again.");
  }

  return (
    <div className="fixed inset-0 z-[100] grid place-items-center bg-[#081524]/70 p-4 backdrop-blur-[3px]" onMouseDown={(event) => { if (!switchingRef.current && event.target === event.currentTarget) onClose(); }}>
      <section ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-busy={switching} aria-labelledby="workspace-dialog-title" className="flex max-h-[min(88dvh,640px)] w-full max-w-[480px] flex-col overflow-hidden rounded-2xl bg-white shadow-[0_24px_70px_rgb(3_12_24/45%)] outline-none">
        {switching ? <div className="flex min-h-0 flex-col items-center overflow-y-auto px-6 py-10 text-center" role="status" aria-live="polite">
          <CloudLoader />
          <h2 id="workspace-dialog-title" className="mt-4 text-xl font-semibold tracking-tight text-[#23354d]">Switching workspace</h2>
          <p className="mt-4 max-w-full break-words text-base font-semibold text-primary">{destination.companyName}</p>
          <p className="mt-1 max-w-full break-words text-sm text-[#52677f]">{destination.branchName}</p>
          <p className="mt-6 text-sm text-[#71829b]">Preparing your workspace...</p>
        </div> : <>
        <header className="flex items-start justify-between gap-4 bg-[#1d2d40] px-6 py-5 max-[600px]:px-4">
          <div>
            <p className="text-[11px] font-bold tracking-[.12em] text-[#a9bbd0] uppercase">Retail Billing</p>
            <h2 id="workspace-dialog-title" className="mt-1 text-xl font-bold text-white">Switch workspace</h2>
            <p className="mt-1 text-sm text-[#b7c5d5]">{step === "company" ? "Choose a company to continue." : `Choose a branch in ${selectedCompany?.company_name ?? selectedCompany?.name ?? "this company"}.`}</p>
          </div>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Close workspace selector" className="grid size-9 shrink-0 place-items-center rounded-md text-[#b7c5d5] transition-colors hover:bg-[#142f50] hover:text-white focus-visible:outline-2 focus-visible:outline-primary"><X size={18} /></button>
        </header>

        <div key={step} className="min-h-0 overflow-y-auto px-6 py-5 animate-in fade-in duration-200 max-[600px]:px-4">
          {step === "branch" && <button type="button" onClick={() => { setStep("company"); setError(""); }} className="mb-4 flex items-center gap-2 text-sm font-semibold text-primary transition-colors hover:text-primary/80"><ArrowLeft size={16} /> Back to companies</button>}
          <p className="mb-3 text-xs font-bold tracking-[.08em] text-[#52677f] uppercase">{step === "company" ? "Companies" : "Branches"}</p>
          {step === "company" && (companies.length ? <div className="grid gap-2">{companies.map((company) => {
            const id = String(company._id ?? company.id);
            const selected = id === draftCompanyId;
            return <button key={id} type="button" onClick={() => chooseCompany(id)} className={cn("flex min-h-14 items-center gap-3 rounded-xl border px-4 py-3 text-left transition-colors hover:border-primary hover:bg-accent focus-visible:outline-2 focus-visible:outline-primary", selected ? "border-primary bg-accent" : "border-[#d9e4ef] bg-white")}>
              <Building2 className={cn("size-5 shrink-0", selected ? "text-primary" : "text-[#71829b]")} />
              <span className="min-w-0 flex-1 truncate text-sm font-semibold text-[#23354d]">{company.company_name ?? company.name}</span>
              {id === companyId && <span className="text-[11px] font-medium text-[#52677f]">Active</span>}
              {selected && <Check className="size-5 shrink-0 text-primary" aria-label="Selected company" />}
            </button>;
          })}</div> : <p className="rounded-xl border border-[#d9e4ef] bg-[#f8fafc] px-4 py-6 text-sm text-[#52677f]">No available companies.</p>)}
          {step === "branch" && (branchesQuery.isPending ? <p className="rounded-xl border border-[#d9e4ef] bg-[#f8fafc] px-4 py-6 text-sm text-[#52677f]" role="status">Loading branches…</p> : branchesQuery.isError && branchesQuery.data === undefined ? <div className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-4 py-5 text-sm text-[#991b1b]" role="alert">Could not load branches. <button type="button" onClick={() => branchesQuery.refetch()} className="font-semibold underline">Try again</button></div> : branches.length ? <div className="grid gap-2">{branches.map((branch) => {
            const id = String(branch._id ?? branch.id);
            const selected = id === draftBranchId;
            return <button key={id} type="button" onClick={() => { setDraftBranchId(id); setError(""); }} className={cn("flex min-h-14 items-center gap-3 rounded-xl border px-4 py-3 text-left transition-colors hover:border-primary hover:bg-accent focus-visible:outline-2 focus-visible:outline-primary", selected ? "border-primary bg-accent" : "border-[#d9e4ef] bg-white")}>
              <Store className={cn("size-5 shrink-0", selected ? "text-primary" : "text-[#71829b]")} />
              <span className="min-w-0 flex-1 truncate text-sm font-semibold text-[#23354d]">{branch.branch_name ?? branch.name}</span>
              {draftCompanyId === companyId && id === branchId && <span className="text-[11px] font-medium text-[#52677f]">Active</span>}
              {selected && <Check className="size-5 shrink-0 text-primary" aria-label="Selected branch" />}
            </button>;
          })}</div> : <p className="rounded-xl border border-[#d9e4ef] bg-[#f8fafc] px-4 py-6 text-sm text-[#52677f]">No active branches are available for this company.</p>)}
        </div>

        <footer className="border-t border-[#d9e4ef] bg-white px-6 py-4 max-[600px]:px-4">
          {error && <p className="mb-3 text-sm text-[#991b1b]" role="alert">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose} className="border-primary bg-white text-primary hover:bg-accent hover:text-primary">Cancel</Button>
            {step === "company" ? (
              <Button type="button" onClick={() => setStep("branch")} disabled={!selectedCompany}>Select Branch</Button>
            ) : (
              <Button type="button" onClick={switchWorkspace} disabled={!selectedCompany || !validBranch || currentWorkspace}>Switch Workspace</Button>
            )}
          </div>
        </footer>
        </>}
      </section>
    </div>
  );
}
