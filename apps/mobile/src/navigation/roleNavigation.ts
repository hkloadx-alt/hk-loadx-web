/**
 * HK LOADX role-aware mobile navigation model.
 *
 * This is presentation/navigation metadata only. It does not grant access:
 * Supabase RLS and server-side RPCs remain the authorization boundary.
 * Keep database role identifiers unchanged (company is displayed as Shipper).
 */

export type MobileRole =
  | "admin"
  | "executive"
  | "company"
  | "driver"
  | "transporter"
  | "pending";

export type ExecutivePermission =
  | "manage_loads"
  | "manage_drivers"
  | "verify_drivers"
  | "manage_routes"
  | "manage_companies"
  | "manage_rates"
  | "manage_payments"
  | "manage_invoices";

export type RoleDestination =
  | "overview"
  | "loads"
  | "assigned-loads"
  | "trips"
  | "payments"
  | "documents"
  | "support"
  | "profile"
  | "fleet"
  | "drivers"
  | "earnings"
  | "verification"
  | "finance"
  | "more"
  | "routes"
  | "shippers"
  | "rates"
  | "invoices";

export type RoleNavigationItem = {
  id: RoleDestination;
  label: string;
  icon: string;
  /** Executive-only items require the named server-issued permission. */
  permission?: ExecutivePermission;
  /** Admin-only destinations are never included in non-admin navigation. */
  adminOnly?: boolean;
};

const SHIPPER_NAV: readonly RoleNavigationItem[] = [
  { id: "overview", label: "Home", icon: "home" },
  { id: "loads", label: "Loads", icon: "truck" },
  { id: "payments", label: "Payments", icon: "wallet" },
  { id: "documents", label: "Documents", icon: "files" },
  { id: "support", label: "Support", icon: "headset" },
  { id: "profile", label: "Profile", icon: "user-round" },
];

const DRIVER_NAV: readonly RoleNavigationItem[] = [
  { id: "overview", label: "Home", icon: "home" },
  { id: "assigned-loads", label: "Assigned", icon: "package" },
  { id: "trips", label: "Trips", icon: "route" },
  { id: "documents", label: "Documents", icon: "files" },
  { id: "earnings", label: "Earnings", icon: "wallet" },
  { id: "support", label: "Support", icon: "headset" },
  { id: "profile", label: "Profile", icon: "user-round" },
];

const TRANSPORTER_NAV: readonly RoleNavigationItem[] = [
  { id: "overview", label: "Home", icon: "home" },
  { id: "loads", label: "Loads", icon: "truck" },
  { id: "fleet", label: "Fleet", icon: "truck" },
  { id: "drivers", label: "Drivers", icon: "users" },
  { id: "payments", label: "Payments", icon: "wallet" },
  { id: "documents", label: "Documents", icon: "files" },
  { id: "support", label: "Support", icon: "headset" },
  { id: "profile", label: "Profile", icon: "user-round" },
];

const ADMIN_NAV: readonly RoleNavigationItem[] = [
  { id: "overview", label: "Overview", icon: "layout-dashboard", adminOnly: true },
  { id: "loads", label: "Orders", icon: "package", adminOnly: true },
  { id: "verification", label: "Verification", icon: "shield-check", adminOnly: true },
  { id: "fleet", label: "Fleet", icon: "truck", adminOnly: true },
  { id: "finance", label: "Finance", icon: "wallet", adminOnly: true },
  { id: "more", label: "More", icon: "menu", adminOnly: true },
];

const EXECUTIVE_NAV: readonly RoleNavigationItem[] = [
  { id: "overview", label: "Overview", icon: "layout-dashboard" },
  { id: "loads", label: "Orders", icon: "package", permission: "manage_loads" },
  { id: "drivers", label: "Drivers", icon: "users", permission: "manage_drivers" },
  { id: "routes", label: "Routes", icon: "route", permission: "manage_routes" },
  { id: "shippers", label: "Shippers", icon: "building-2", permission: "manage_companies" },
  { id: "rates", label: "Rates", icon: "chart-no-axes-combined", permission: "manage_rates" },
  { id: "payments", label: "Payments", icon: "wallet", permission: "manage_payments" },
  { id: "invoices", label: "Invoices", icon: "file-text", permission: "manage_invoices" },
];

const NAVIGATION_BY_ROLE: Partial<Record<MobileRole, readonly RoleNavigationItem[]>> = {
  company: SHIPPER_NAV,
  driver: DRIVER_NAV,
  transporter: TRANSPORTER_NAV,
  admin: ADMIN_NAV,
  executive: EXECUTIVE_NAV,
};

/**
 * Returns only destinations appropriate to the authenticated role.
 * Executive destinations are filtered by permissions fetched for that user.
 * Pending accounts intentionally receive no workspace navigation.
 */
export function getRoleNavigation(
  role: MobileRole | null,
  executivePermissions: Readonly<Partial<Record<ExecutivePermission, boolean>>> = {},
): RoleNavigationItem[] {
  if (!role) return [];
  const items = NAVIGATION_BY_ROLE[role] ?? [];
  if (role === "executive") {
    return items.filter((item) => !item.permission || executivePermissions[item.permission] === true);
  }
  return [...items];
}

/**
 * UI guard for destination selection. This is not a substitute for backend
 * authorization and must never be used to authorize a Supabase operation.
 */
export function canOpenRoleDestination(
  role: MobileRole | null,
  destination: RoleDestination,
  executivePermissions: Readonly<Partial<Record<ExecutivePermission, boolean>>> = {},
): boolean {
  return getRoleNavigation(role, executivePermissions).some((item) => item.id === destination);
}
