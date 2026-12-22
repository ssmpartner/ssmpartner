/** Shared looks of the employee portal content area (white cards on the light portal background). */
export const portalCard = "rounded-[18px] bg-card";
export const portalChip = (active: boolean) =>
  `inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-[10px] border px-4 text-sm font-semibold transition-colors ${
    active ? "border-portal-green bg-portal-green text-white" : "border-border bg-card text-portal-green hover:border-portal-sage"}`;
export const portalInput = "h-11 w-full rounded-[10px] border border-border bg-card px-4 text-sm text-portal-green placeholder:text-portal-sage focus:border-portal-green focus:outline-none";
export const portalSectionTitle = "text-xl font-semibold text-portal-green";
/** Button on the dark green page head. */
export const portalHeroButton = "inline-flex h-11 items-center gap-2 rounded-[10px] bg-white px-4 text-sm font-semibold text-portal-green hover:bg-white/90 disabled:opacity-60";
