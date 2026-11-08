export const MODULES = [
  { id: "dashboard", label: "Dashboard" },
  { id: "masters", label: "Masters" },
  { id: "purchase", label: "Purchase" },
  { id: "purchase-return", label: "Purchase Return" },
  { id: "sales", label: "Sales" },
  { id: "sales-return", label: "Sales Return" },
  { id: "receipt", label: "Receipt" },
  { id: "payment", label: "Payment" },
  { id: "reports", label: "Reports" },
  { id: "settings", label: "Settings" },
];

export const MASTER_ITEMS = [
  { id: "company", label: "Company", title: "Company profiles", description: "Manage the companies in your retail workspace.", emptyName: "companies" },
  { id: "branch", label: "Branch", title: "Branches", description: "Branch details and GST information for the selected company.", emptyName: "branches" },
  { id: "users", label: "User & CompanyUser", title: "Users & company access", description: "Company members, roles, and branch access.", emptyName: "users" },
  { id: "category", label: "Category", title: "Categories", description: "Company-wide product categories shared across branches.", emptyName: "categories" },
  { id: "brand", label: "Brand", title: "Brands", description: "Company-wide brands shared across branches.", emptyName: "brands" },
  { id: "tax", label: "Tax", title: "Taxes", description: "Tax configurations for the selected company.", emptyName: "taxes" },
  { id: "price-level", label: "Price Level", title: "Price levels", description: "Selling price levels shared across branches.", emptyName: "price levels" },
  { id: "party", label: "Party", title: "Parties", description: "Customers and suppliers in one company-wide catalog.", emptyName: "parties" },
  { id: "payment-account", label: "Payment Account", title: "Payment accounts", description: "Cash, bank, and UPI accounts with branch access.", emptyName: "payment accounts" },
  { id: "units", label: "Units", title: "Units", description: "Standard units available to every company.", emptyName: "units" },
];

export const TRANSACTION_ITEMS = [
  { id: "sales", label: "Sales", description: "Create and review invoices" },
  { id: "purchase", label: "Purchase", description: "Record supplier purchases" },
  { id: "sales-return", label: "Sales Return", description: "Review returned sales" },
  { id: "purchase-return", label: "Purchase Return", description: "Review purchase returns" },
  { id: "receipt", label: "Receipt", description: "Record incoming payments" },
  { id: "payment", label: "Payment", description: "Record outgoing payments" },
];

// No individual report routes exist in V1 yet.
export const REPORT_ITEMS = [];

export const UNITS = [
  ["Pieces", "PCS"], ["Kilogram", "KG"], ["Gram", "GM"], ["Litre", "LTR"],
  ["Millilitre", "ML"], ["Meter", "MTR"], ["Centimeter", "CM"], ["Box", "BOX"],
  ["Packet", "PKT"], ["Dozen", "DOZ"], ["Pair", "PAIR"], ["Set", "SET"], ["Bag", "BAG"],
].map(([name, code]) => ({ name, code }));
