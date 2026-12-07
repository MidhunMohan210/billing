# Company and Branch backend contract

Existing URLs and access controls are retained. Company names may repeat. Branch names are unique per company through a case-insensitive MongoDB unique index; the existing company/code unique index remains.

Files changed in this implementation (relative to `server/`):

- Models: `src/models/Company.js`, `src/models/Branch.js`, new `src/models/masterFields.js`.
- Validation: `src/validators/companyValidator.js`, `src/validators/branchValidator.js`, new `src/validators/masterFields.js`.
- Services: `src/services/companyService.js`, `src/services/branchService.js`, new `src/services/masterCompatibility.js`.
- Startup and inspection: `src/index.js`, new `scripts/check-master-compatibility.js`.
- Tests: `tests/setup.js`, `tests/masters/companyBranch.test.js`, new `tests/masters/finalizedMasters.test.js`.
- Documentation: this file.

Pre-existing workspace changes were preserved; no frontend files were edited by this implementation.

## Payloads

Company creation (`POST /api/companies`):

```json
{
  "company_name": "Example Store",
  "business_type": "General Retail",
  "phone": "+91 98765 43210",
  "email": "store@example.com",
  "website": "example.com",
  "address": {
    "line": "Market Road",
    "city": "Kochi",
    "pincode": "682001"
  },
  "main_branch": {
    "gst_registration_type": "regular",
    "gstin": "32ABCDE1234F1Z5"
  }
}
```

`main_branch` is optional. Its address defaults to the company address; supply `main_branch.address` for a separate address. Main Branch inherits company phone/email. The optional logo field is retained as text only. Existing business type enum values are unchanged.

Standalone Branch creation (`POST /api/companies/:companyId/branches`):

```json
{
  "branch_name": "North Branch",
  "phone": "0484-2345678",
  "address": { "line": "North Road", "city": "Kochi", "pincode": "682001" },
  "gst_registration_type": "unregistered",
  "gstin": ""
}
```

Both addresses return `state: "kerala"` and `country: "india"`. These fields can be omitted or supplied with the fixed values (case-insensitive input); conflicting values fail validation. Flattened address fields and client branch codes are rejected. Address PATCH accepts partial fields and preserves unspecified address data.

Names retain case. Phones normalize to ten national digits, accepting Indian mobile and geographic landline formats with domestic trunk prefixes, +91/0091, spaces, parentheses, dots and hyphens. This is format validation, not subscriber verification. Email trims and lowercases. Websites trim, receive HTTPS when the protocol is absent, and must be HTTP/HTTPS. Empty optional email/website values are allowed.

Website hosts must be full domains such as `example.com` or `shop.example.co.in`. Single-label hosts, localhost, IP addresses and malformed domain labels are rejected in the frontend and backend. Paths, query strings and ports remain supported. Validation checks syntax only; it does not check DNS or website availability.

GST defaults to unregistered and requires an empty GSTIN. Regular/composition require a Kerala GSTIN; trim/uppercase happens before validation. A PATCH validates the merged record, so changing to unregistered requires clearing GSTIN. Conflicting types for the same company/GSTIN return 409, including inactive branches.

## Concurrency and storage

Company holds a private atomic branch sequence; no collection is added. New Company/Main Branch creation commits Company, BR001, and membership in one transaction. Standalone creates increment the sequence and insert the Branch in one transaction. Committed codes are immutable and remain consumed after deletion. Failed transactions consume no persistent code. Company creation JSON excludes internal counter fields.

Branch creates and edits write the Company document before checking GST consistency and writing the Branch. MongoDB transaction write conflicts force retry with a fresh snapshot, preventing conflicting concurrent create/create, create/edit, and edit/edit writes. All Branch GST changes must continue to use these service functions; direct database writes bypass this application invariant. Transactions require a replica set as before.

## Existing data and rollout

Run from `server/`: `node scripts/check-master-compatibility.js`. It reads the configured database with auto-index and auto-collection creation disabled, reports IDs/reasons, and exits nonzero when migration is required. It never changes data. Startup checks compatibility before explicitly creating Branch indexes and refuses incompatible data. No index is dropped or rebuilt automatically.

The December 6, 2026 read-only inspection found 2 existing companies and 5 branches requiring migration: incomplete fields, uninitialized company counters, flattened Branch addresses, and missing explicit GST registration types. No duplicate names/codes or conflicting declared GST types were reported. Missing GST types still require review, so this does not establish registration consistency for legacy GSTIN holders.

Before rollout, obtain reviewed values for missing required fields and GST types. Merge both old address lines without losing content; any merged value exceeding 200 characters needs a reviewed resolution. Preserve Company/Branch IDs, branch references, memberships and existing branch codes (including legacy MAIN/custom codes). Normalize state/country only after checking original values. Resolve any name collisions before adding the unique index. Initialize each company counter to at least its greatest existing BR numeric suffix and any historical allocated high-water mark; deleted historical codes cannot be reconstructed from current records alone. Never reset a counter or rename existing codes automatically. Re-run the checker against the migration result before deployment.

No migration or production data writes were performed. The current frontend still uses the old payload contract and needs a separate update before rollout.

## Verification

Jest tests cover validation/normalization, fixed addresses, database name uniqueness, immutable client-rejected codes, concurrent sequence allocation, GST create/edit consistency, compatibility reporting, transaction rollback, authorization and session security. Run `npm test` in `server/`; its guarded setup uses only a temporary MongoDB replica set.
