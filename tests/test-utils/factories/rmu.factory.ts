import { RmuBlock, RmuCell } from "@/app/api/rmu-imports/rmu-xlsx.util";

export const JANVIER_2025 = new Date("2025-01-31T12:00:00Z");
export const FEVRIER_2025 = new Date("2025-02-28T12:00:00Z");

export const createRmuCell = (overrides: Partial<RmuCell> = {}): RmuCell => ({
  categorie: "referesEngages",
  date: JANVIER_2025,
  value: 3,
  ...overrides,
});

export const createRmuBlock = (
  overrides: Partial<RmuBlock> = {}
): RmuBlock => ({
  name: "Aisne",
  isRegionTotal: false,
  cells: [createRmuCell()],
  ...overrides,
});

export const RMU_DEPARTEMENTS = [
  { numero: "02", name: "Aisne" },
  { numero: "59", name: "Nord" },
  { numero: "93", name: "Seine-Saint-Denis" },
];
