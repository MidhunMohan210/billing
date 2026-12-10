import { Barcode, Building2, Percent, Store } from "lucide-react";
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

export const emptyTaxForm = {
  tax_code: "",
  tax_name: "",
  tax_type: "GST",
  tax_rate: "",
  cess_rate: "0",
  is_tax_inclusive: false,
  effective_from: new Date().toISOString().slice(0, 10),
  effective_to: "",
};

export const emptyHsnSacForm = { code: "", code_type: "GOODS_HSN", description: "", default_tax_id: "" };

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

export function TaxFields({ values, onChange, idPrefix = "tax" }) {
  return <section className="grid gap-[15px]">
    <div className="flex items-center gap-2 text-[13px] font-extrabold tracking-[.05em] text-[#315578] uppercase [&_svg]:size-[17px] [&_svg]:text-primary"><Percent aria-hidden="true" /> Tax details</div>
    <div className="grid grid-cols-2 gap-x-[18px] gap-y-[17px] max-[600px]:grid-cols-1">
      <FormField idPrefix={idPrefix} label="Tax code" name="tax_code" values={values} onChange={onChange} required maxLength={40} autoFocus />
      <FormField idPrefix={idPrefix} label="Tax name" name="tax_name" values={values} onChange={onChange} required maxLength={120} />
      <div className="grid gap-[7px]"><Label htmlFor={`${idPrefix}-tax_type`}>Tax type</Label><select id={`${idPrefix}-tax_type`} name="tax_type" value={values.tax_type} onChange={onChange} className="h-[41px] rounded-md border border-[#ccd9e5] bg-white px-3 text-sm"><option value="GST">GST</option><option value="CESS">CESS</option><option value="EXEMPT">Exempt</option><option value="NIL_RATED">Nil rated</option><option value="NON_GST">Non-GST</option></select></div>
      <FormField idPrefix={idPrefix} label="Tax rate" name="tax_rate" values={values} onChange={onChange} required type="number" step="any" inputMode="decimal" />
      <FormField idPrefix={idPrefix} label="Cess rate" name="cess_rate" values={values} onChange={onChange} type="number" step="any" inputMode="decimal" />
      <FormField idPrefix={idPrefix} label="Effective from" name="effective_from" values={values} onChange={onChange} required type="date" />
      <FormField idPrefix={idPrefix} label="Effective to" name="effective_to" values={values} onChange={onChange} type="date" />
      <label className="flex items-center gap-2 text-sm font-semibold text-[#52677f]"><input type="checkbox" name="is_tax_inclusive" checked={values.is_tax_inclusive} onChange={onChange} /> Tax included in price</label>
    </div>
  </section>;
}

export function HsnSacFields({ values, onChange, taxes, idPrefix = "hsn-sac" }) {
  return <section className="grid gap-[15px]"><div className="flex items-center gap-2 text-[13px] font-extrabold tracking-[.05em] text-[#315578] uppercase [&_svg]:size-[17px] [&_svg]:text-primary"><Barcode aria-hidden="true" /> HSN/SAC details</div><div className="grid grid-cols-2 gap-x-[18px] gap-y-[17px] max-[600px]:grid-cols-1"><FormField idPrefix={idPrefix} label="Code" name="code" values={values} onChange={onChange} required maxLength={20} autoFocus /><div className="grid gap-[7px]"><Label htmlFor={`${idPrefix}-code_type`}>Code type</Label><select id={`${idPrefix}-code_type`} name="code_type" value={values.code_type} onChange={onChange} className="h-[41px] rounded-md border border-[#ccd9e5] bg-white px-3 text-sm"><option value="GOODS_HSN">Goods HSN</option><option value="SERVICE_SAC">Service SAC</option></select></div><FormField idPrefix={idPrefix} label="Description" name="description" values={values} onChange={onChange} required maxLength={500} /><div className="grid gap-[7px]"><Label htmlFor={`${idPrefix}-default_tax_id`}>Default tax</Label><select id={`${idPrefix}-default_tax_id`} name="default_tax_id" value={values.default_tax_id} onChange={onChange} required className="h-[41px] rounded-md border border-[#ccd9e5] bg-white px-3 text-sm"><option value="" disabled>Select a tax</option>{taxes.filter((tax) => tax.is_active !== false).map((tax) => <option key={tax._id} value={tax._id}>{tax.tax_code} — {tax.tax_name}</option>)}</select></div></div></section>;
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
