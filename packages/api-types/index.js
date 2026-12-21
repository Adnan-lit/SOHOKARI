/** Runtime constants shared by the web and mobile apps. Types are in index.d.ts. */

export const SERVICE_CATEGORIES = [
  { key: "ELECTRICIAN", label: "Electrician" },
  { key: "PLUMBER", label: "Plumber" },
  { key: "CLEANER", label: "Cleaner" },
  { key: "BUA", label: "House Maid" },
  { key: "AC_CLEANER", label: "AC Service" },
  { key: "REPAIRMAN", label: "Repairman" },
  { key: "TECHNICIAN", label: "Technician" },
  { key: "OTHER", label: "Other" },
];

export const BOOKING_STATUSES = [
  "REQUESTED",
  "ACCEPTED",
  "IN_PROGRESS",
  "COMPLETED",
  "REVIEWED",
  "REJECTED",
  "CANCELLED",
];
