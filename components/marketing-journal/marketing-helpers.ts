"use client";
import { HUES, type Hue } from "@/components/kinetic/hues";
import {
  DEFAULT_SERVICE_TYPES, DEFAULT_TAGS,
  type MktClient, type MktService, type MktCampaign, type MktLearning,
  type ClientStatus, type ServiceStatus, type CampaignStatus, type Verdict,
} from "@/lib/db/marketing-repository";

// ─── Labels and tile colours ──────────────────────────────────────
export const CLIENT_STATUS: Record<ClientStatus, string> = { active: "Active", paused: "Paused", past: "Past" };
export const SERVICE_STATUS: Record<ServiceStatus, string> = { active: "Active", paused: "Paused", finished: "Finished" };
export const CAMPAIGN_STATUS: Record<CampaignStatus, { label: string; hue: Hue }> = {
  planning: { label: "Planning", hue: HUES.sky },
  running: { label: "Running", hue: HUES.violet },
  finished: { label: "Finished", hue: HUES.stone },
};
export const VERDICT: Record<Verdict, { label: string; hue: Hue }> = {
  worked: { label: "Worked", hue: HUES.green },
  mixed: { label: "Mixed", hue: HUES.marigold },
  didnt: { label: "Didn't work", hue: HUES.coral },
};
export const LEARNING_TYPE = {
  worked: { label: "What worked", hue: HUES.green },
  didnt: { label: "What didn't", hue: HUES.coral },
} as const;

/** A campaign wears its verdict once it has one, its status until then. */
export const campaignLook = (c: MktCampaign) => (c.verdict ? VERDICT[c.verdict] : CAMPAIGN_STATUS[c.status]);

export const optionsOf = (labels: Record<string, string | { label: string }>) =>
  Object.entries(labels).map(([value, l]) => ({ value, label: typeof l === "string" ? l : l.label }));

/** The client's own colour, lightened so dark text stays readable on it. */
export function hueOfClient(color: string | null): Hue {
  const c = color ?? "#FFD600";
  return { color: `color-mix(in srgb, ${c} 76%, #fff)`, pale: `color-mix(in srgb, ${c} 26%, #fff)` };
}

export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-IN")} ${n === 1 ? one : many}`;

// ─── Money — INR, no decimals, graceful on null ───────────────────
export function money(n: number | null | undefined): string | null {
  if (n === null || n === undefined || !Number.isFinite(n)) return null;
  return "₹" + Math.round(n).toLocaleString("en-IN");
}

/** Compact money for stat counters: ₹1.2L, ₹48k, ₹900. */
export function moneyCompact(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return "₹0";
  const v = Math.round(n);
  if (v >= 10000000) return "₹" + (v / 10000000).toFixed(v % 10000000 ? 1 : 0) + "Cr";
  if (v >= 100000) return "₹" + (v / 100000).toFixed(v % 100000 ? 1 : 0) + "L";
  if (v >= 1000) return "₹" + (v / 1000).toFixed(v % 1000 ? 1 : 0) + "k";
  return "₹" + v;
}

/** A number for display, or null when missing — never 0/NaN as a stand-in. */
export function num(n: number | null | undefined): string | null {
  if (n === null || n === undefined || !Number.isFinite(n)) return null;
  return n.toLocaleString("en-IN");
}

/**
 * Cost per lead: use the stored value if present; otherwise derive it from
 * budget ÷ leads when both exist. Returns { value, derived } or null.
 */
export function costPerLead(c: MktCampaign): { value: number; derived: boolean } | null {
  if (c.costPerLead !== null) return { value: c.costPerLead, derived: false };
  if (c.budgetSpent !== null && c.leads !== null && c.leads > 0) {
    return { value: c.budgetSpent / c.leads, derived: true };
  }
  return null;
}

// ─── Derived selectors (data is small; joins run in memory) ───────
export const servicesForClient = (services: MktService[], clientId: string) =>
  services.filter((s) => s.clientId === clientId);

export const activeServicesForClient = (services: MktService[], clientId: string) =>
  services.filter((s) => s.clientId === clientId && s.status === "active");

export const campaignsForService = (campaigns: MktCampaign[], serviceId: string) =>
  campaigns.filter((c) => c.serviceId === serviceId);

export function campaignsForClient(
  services: MktService[], campaigns: MktCampaign[], clientId: string
): MktCampaign[] {
  const ids = new Set(servicesForClient(services, clientId).map((s) => s.id));
  return campaigns
    .filter((c) => ids.has(c.serviceId))
    .sort((a, b) => (b.startDate ?? b.createdAt).localeCompare(a.startDate ?? a.createdAt));
}

export const learningsForCampaign = (learnings: MktLearning[], campaignId: string) =>
  learnings.filter((l) => l.campaignId === campaignId);

/** Spend tracked = sum of every campaign's budgetSpent that has a value. */
export function totalSpend(campaigns: MktCampaign[]): number {
  return campaigns.reduce((n, c) => n + (c.budgetSpent ?? 0), 0);
}

/** Distinct service types seen so far, merged with defaults (for datalists). */
export function knownServiceTypes(services: MktService[]): string[] {
  const set = new Set<string>(DEFAULT_SERVICE_TYPES);
  for (const s of services) if (s.type.trim()) set.add(s.type.trim());
  return [...set];
}

/** Distinct tags seen so far, merged with defaults. */
export function knownTags(learnings: MktLearning[]): string[] {
  const set = new Set<string>(DEFAULT_TAGS);
  for (const l of learnings) for (const t of l.tags) if (t.trim()) set.add(t.trim());
  return [...set].sort();
}

/** For a learning, resolve its campaign → service → client chain. */
export function resolveChain(
  learning: MktLearning,
  campaigns: MktCampaign[],
  services: MktService[],
  clients: MktClient[]
) {
  const campaign = campaigns.find((c) => c.id === learning.campaignId) ?? null;
  const service = campaign ? services.find((s) => s.id === campaign.serviceId) ?? null : null;
  const client = service ? clients.find((c) => c.id === service.clientId) ?? null : null;
  return { campaign, service, client };
}

/** Campaign → its service and client (for detail pages & pickers). */
export function campaignChain(
  campaign: MktCampaign,
  services: MktService[],
  clients: MktClient[]
) {
  const service = services.find((s) => s.id === campaign.serviceId) ?? null;
  const client = service ? clients.find((c) => c.id === service.clientId) ?? null : null;
  return { service, client };
}
