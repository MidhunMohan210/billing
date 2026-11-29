import { Building2, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const emptyCompanyForm = {
  company_name: "",
  business_type: "",
  phone: "",
  email: "",
  gstin: "",
  address_line1: "",
  address_line2: "",
  city: "",
  state: "",
  pincode: "",
  country: "India",
};

export const emptyBranchForm = {
  branch_name: "",
  branch_code: "",
  phone: "",
  email: "",
  gstin: "",
  address_line1: "",
  address_line2: "",
  city: "",
  state: "",
  pincode: "",
  country: "India",
};

export function FormField({ idPrefix, label, name, values, onChange, required = false, ...props }) {
  const id = `${idPrefix}-${name}`;
  return (
    <div className="grid gap-[7px]">
      <Label className="text-xs font-bold text-[#52677f]" htmlFor={id}>{label}{required && <span className="text-[#b54c40]" aria-hidden="true"> *</span>}</Label>
      <Input className="h-[41px] border-[#ccd9e5] bg-white" id={id} name={name} value={values[name] ?? ""} onChange={onChange} required={required} {...props} />
    </div>
  );
}

export function CompanyFields({ values, onChange, idPrefix = "company", phoneLabel = "Phone" }) {
  return <section className="grid gap-[15px]">
    <div className="flex items-center gap-2 text-[13px] font-extrabold tracking-[.05em] text-[#315578] uppercase [&_svg]:size-[17px] [&_svg]:text-primary"><Building2 aria-hidden="true" /> Company details</div>
    <div className="grid grid-cols-2 gap-x-[18px] gap-y-[17px] max-[600px]:grid-cols-1">
      <FormField idPrefix={idPrefix} label="Company name" name="company_name" values={values} onChange={onChange} required maxLength={120} autoFocus />
      <FormField idPrefix={idPrefix} label="Business type" name="business_type" values={values} onChange={onChange} required maxLength={100} />
      <FormField idPrefix={idPrefix} label={phoneLabel} name="phone" values={values} onChange={onChange} required maxLength={30} inputMode="tel" />
      <FormField idPrefix={idPrefix} label="Email" name="email" values={values} onChange={onChange} maxLength={254} type="email" />
    </div>
  </section>;
}

function AddressFields({ values, onChange, idPrefix }) {
  return <>
    <FormField idPrefix={idPrefix} label="GSTIN" name="gstin" values={values} onChange={onChange} maxLength={15} pattern="[0-9]{2}[A-Za-z]{5}[0-9]{4}[A-Za-z][1-9A-Za-z]Z[0-9A-Za-z]" />
    <FormField idPrefix={idPrefix} label="Address line 1" name="address_line1" values={values} onChange={onChange} required maxLength={200} />
    <FormField idPrefix={idPrefix} label="Address line 2" name="address_line2" values={values} onChange={onChange} maxLength={200} />
    <FormField idPrefix={idPrefix} label="City" name="city" values={values} onChange={onChange} required maxLength={100} />
    <FormField idPrefix={idPrefix} label="State" name="state" values={values} onChange={onChange} required maxLength={100} />
    <FormField idPrefix={idPrefix} label="Pincode" name="pincode" values={values} onChange={onChange} required inputMode="numeric" pattern="[1-9][0-9]{5}" maxLength={6} />
    <FormField idPrefix={idPrefix} label="Country" name="country" values={values} onChange={onChange} required maxLength={100} />
  </>;
}

export function MainBranchFields({ values, onChange, idPrefix = "main-branch" }) {
  return <section className="grid gap-[15px]">
    <div className="flex items-center gap-2 text-[13px] font-extrabold tracking-[.05em] text-[#315578] uppercase [&_svg]:size-[17px] [&_svg]:text-primary"><Store aria-hidden="true" /> Main Branch details</div>
    <div className="grid grid-cols-2 gap-x-[18px] gap-y-[17px] max-[600px]:grid-cols-1">
      <AddressFields values={values} onChange={onChange} idPrefix={idPrefix} />
    </div>
  </section>;
}

export function BranchFields({ values, onChange, idPrefix = "branch" }) {
  return <section className="grid gap-[15px]">
    <div className="flex items-center gap-2 text-[13px] font-extrabold tracking-[.05em] text-[#315578] uppercase [&_svg]:size-[17px] [&_svg]:text-primary"><Store aria-hidden="true" /> Branch details</div>
    <div className="grid grid-cols-2 gap-x-[18px] gap-y-[17px] max-[600px]:grid-cols-1">
      <FormField idPrefix={idPrefix} label="Branch name" name="branch_name" values={values} onChange={onChange} required maxLength={120} autoFocus />
      <FormField idPrefix={idPrefix} label="Branch code" name="branch_code" values={values} onChange={onChange} required maxLength={30} pattern="[A-Za-z0-9_-]+" />
      <FormField idPrefix={idPrefix} label="Phone" name="phone" values={values} onChange={onChange} required maxLength={30} inputMode="tel" />
      <FormField idPrefix={idPrefix} label="Email" name="email" values={values} onChange={onChange} maxLength={254} type="email" />
      <AddressFields values={values} onChange={onChange} idPrefix={idPrefix} />
    </div>
  </section>;
}

export function MasterFormActions({ pending, error, submitLabel, onCancel }) {
  return <>
    {error && <p className="rounded-md border border-[#efcbc6] bg-[#fff3f1] px-3 py-2.5 text-xs text-[#ad4438]" role="alert">{error}</p>}
    <div className="flex items-center justify-end gap-2 pt-0.5 max-[600px]:flex-col-reverse max-[600px]:items-stretch max-[600px]:[&_button]:w-full">
      <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>Cancel</Button>
      <Button className="bg-primary text-primary-foreground hover:bg-primary/90" type="submit" disabled={pending}>{pending ? "Saving…" : submitLabel}</Button>
    </div>
  </>;
}
