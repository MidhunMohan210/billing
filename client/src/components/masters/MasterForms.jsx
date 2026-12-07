import { useEffect, useRef } from "react";
import { useForm, useFormContext, FormProvider, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Building2, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BUSINESS_TYPES } from "@/constants/businessTypes";
import { companySchema, createCompanySchema, emptyCompanyForm } from "@/schemas/companySchema";
import { branchSchema, emptyBranchForm } from "@/schemas/branchSchema";

const grid = "grid grid-cols-2 gap-x-[18px] gap-y-[17px] max-[600px]:grid-cols-1";
const selectStyle = "h-[41px] rounded-md border border-[#ccd9e5] bg-white px-3 text-sm";

function FieldError({ name }) {
  const { getFieldState, formState } = useFormContext();
  const { error } = getFieldState(name, formState);
  return error ? <p id={`${name}-error`} role="alert" className="text-xs text-destructive">{error.message}</p> : null;
}

function FormField({ label, name, required = false, ...props }) {
  const { register, getFieldState, formState } = useFormContext();
  const { error } = getFieldState(name, formState);
  return <div className="grid gap-[7px]">
    <Label className="text-xs font-bold text-[#52677f]" htmlFor={name}>{label}{required && <span className="text-[#b54c40]" aria-hidden="true"> *</span>}</Label>
    <Input className="h-[41px] border-[#ccd9e5] bg-white" id={name} required={required} aria-invalid={Boolean(error)} aria-describedby={error ? `${name}-error` : undefined} {...register(name)} {...props} />
    <FieldError name={name} />
  </div>;
}

function AddressFields({ prefix = "address" }) {
  return <>
    <FormField label="Address line" name={`${prefix}.line`} required maxLength={200} />
    <FormField label="City" name={`${prefix}.city`} required maxLength={100} />
    <FormField label="PIN code" name={`${prefix}.pincode`} required inputMode="numeric" maxLength={6} />
    {/* Disabled inputs are display-only; schema defaults put the fixed values in every payload. */}
    <div className="grid gap-[7px]"><Label className="text-xs font-bold text-[#52677f]" htmlFor={`${prefix}.state`}>State</Label><Input id={`${prefix}.state`} value="Kerala" disabled className="h-[41px] border-[#ccd9e5] bg-white" /></div>
    <div className="grid gap-[7px]"><Label className="text-xs font-bold text-[#52677f]" htmlFor={`${prefix}.country`}>Country</Label><Input id={`${prefix}.country`} value="India" disabled className="h-[41px] border-[#ccd9e5] bg-white" /></div>
  </>;
}

function GstFields({ prefix = "" }) {
  const { register, control, setValue, formState: { errors } } = useFormContext();
  const typeName = `${prefix}gst_registration_type`;
  const gstinName = `${prefix}gstin`;
  const type = useWatch({ control, name: typeName });
  useEffect(() => {
    if (type === "unregistered") setValue(gstinName, "", { shouldValidate: true });
  }, [type, gstinName, setValue]);
  const error = prefix ? errors.main_branch?.gst_registration_type : errors.gst_registration_type;
  return <>
    <div className="grid gap-[7px]">
      <Label className="text-xs font-bold text-[#52677f]" htmlFor={typeName}>GST Registration Type</Label>
      <select id={typeName} className={selectStyle} aria-invalid={Boolean(error)} aria-describedby={error ? `${typeName}-error` : undefined} {...register(typeName)}>
        <option value="unregistered">Unregistered</option><option value="regular">Regular</option><option value="composition">Composition</option>
      </select>
      <FieldError name={typeName} />
    </div>
    {type !== "unregistered" && <FormField label="GSTIN" name={gstinName} required maxLength={15} />}
  </>;
}

function CompanyFields({ creating }) {
  const { register, formState: { errors } } = useFormContext();
  return <section className="grid gap-[15px]">
    <div className="flex items-center gap-2 text-[13px] font-extrabold tracking-[.05em] text-[#315578] uppercase"><Building2 size={17} aria-hidden="true" /> Company details</div>
    <div className={grid}>
      <FormField label="Company name" name="company_name" required maxLength={120} autoFocus />
      <div className="grid gap-[7px]">
        <Label className="text-xs font-bold text-[#52677f]" htmlFor="business_type">Business type <span aria-hidden="true">*</span></Label>
        <select id="business_type" className={selectStyle} required aria-invalid={Boolean(errors.business_type)} aria-describedby={errors.business_type ? "business_type-error" : undefined} {...register("business_type")}>
          <option value="">Select business type</option>{BUSINESS_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
        </select><FieldError name="business_type" />
      </div>
      <FormField label={creating ? "Phone / Main Branch phone" : "Phone"} name="phone" required maxLength={30} inputMode="tel" />
      <FormField label="Email" name="email" maxLength={254} type="email" />
      <FormField label="Website" name="website" maxLength={2048} />
      <AddressFields />
    </div>
  </section>;
}

function MainBranchFields() {
  const { register, control } = useFormContext();
  const sameAddress = useWatch({ control, name: "same_as_company_address" });
  return <section className="grid gap-[15px]">
    <div className="flex items-center gap-2 text-[13px] font-extrabold tracking-[.05em] text-[#315578] uppercase"><Store size={17} aria-hidden="true" /> Main Branch details</div>
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" {...register("same_as_company_address")} /> Same as company address</label>
    <div className={grid}><GstFields prefix="main_branch." />{!sameAddress && <AddressFields prefix="main_branch.address" />}</div>
  </section>;
}

export function CompanyForm({ creating = false, initialValues = emptyCompanyForm, pending, error, onSubmit, onCancel, submitLabel }) {
  const form = useForm({ resolver: zodResolver(creating ? createCompanySchema : companySchema),
    mode: "onSubmit", reValidateMode: "onChange", defaultValues: initialValues });
  const submitting = useRef(false);
  const { reset, formState: { isSubmitting } } = form;
  useEffect(() => { reset(initialValues); }, [initialValues, reset]);
  async function submit(values) {
    try { await onSubmit(values); } catch { /* Mutation exposes the API error below. */ }
  }
  function handleFormSubmit(event) {
    event.preventDefault();
    if (pending || submitting.current) return;
    submitting.current = true;
    void form.handleSubmit(submit)(event).finally(() => { submitting.current = false; });
  }
  return <FormProvider {...form}><form className="grid gap-6" noValidate onSubmit={handleFormSubmit}>
    <fieldset disabled={pending || isSubmitting} className="grid min-w-0 gap-6">
      <CompanyFields creating={creating} />{creating && <MainBranchFields />}
    </fieldset>
    <MasterFormActions pending={pending || isSubmitting} error={error} onCancel={onCancel} submitLabel={submitLabel ?? (creating ? "Create company" : "Save company")} />
  </form></FormProvider>;
}

export function BranchForm({ initialValues = emptyBranchForm, pending, error, onSubmit, onCancel, submitLabel = "Save branch" }) {
  const form = useForm({ resolver: zodResolver(branchSchema), mode: "onSubmit", reValidateMode: "onChange", defaultValues: initialValues });
  const submitting = useRef(false);
  const { reset, formState: { isSubmitting } } = form;
  useEffect(() => { reset(initialValues); }, [initialValues, reset]);
  async function submit(values) {
    try { await onSubmit(values); } catch { /* Mutation exposes the API error below. */ }
  }
  function handleFormSubmit(event) {
    event.preventDefault();
    if (pending || submitting.current) return;
    submitting.current = true;
    void form.handleSubmit(submit)(event).finally(() => { submitting.current = false; });
  }
  return <FormProvider {...form}><form className="grid gap-6" noValidate onSubmit={handleFormSubmit}>
    <fieldset disabled={pending || isSubmitting} className="grid min-w-0 gap-[15px]">
      <div className="flex items-center gap-2 text-[13px] font-extrabold tracking-[.05em] text-[#315578] uppercase"><Store size={17} aria-hidden="true" /> Branch details</div>
      <div className={grid}>
        <FormField label="Branch name" name="branch_name" required maxLength={120} autoFocus />
        <FormField label="Phone" name="phone" required maxLength={30} inputMode="tel" />
        <FormField label="Email" name="email" maxLength={254} type="email" />
        <GstFields /><AddressFields />
      </div>
    </fieldset>
    <MasterFormActions pending={pending || isSubmitting} error={error} onCancel={onCancel} submitLabel={submitLabel} />
  </form></FormProvider>;
}

export function MasterFormActions({ pending, error, submitLabel, onCancel }) {
  return <>
    {error && <p className="rounded-md border border-[#efcbc6] bg-[#fff3f1] px-3 py-2.5 text-xs text-[#ad4438]" role="alert">{error}</p>}
    <div className="flex items-center justify-end gap-2 pt-0.5 max-[600px]:flex-col-reverse max-[600px]:items-stretch max-[600px]:[&_button]:w-full">
      {onCancel && <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>Cancel</Button>}
      <Button className="bg-primary text-primary-foreground hover:bg-primary/90" type="submit" disabled={pending}>{pending ? "Saving…" : submitLabel}</Button>
    </div>
  </>;
}
