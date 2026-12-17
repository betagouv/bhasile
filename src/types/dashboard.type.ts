import type { StructureType } from "@/generated/prisma/client";
import type { AnomalieCode } from "@/types/anomalie.type";

export const InitialisationStatus = [
  "A_INITIALISER",
  "A_FINALISER",
  "FINALISEE",
] as const;

export type InitialisationStatus = (typeof InitialisationStatus)[number];

export const ActualisationStatus = [
  "A_DEBUTER",
  "EN_COURS",
  "FINALISEE",
] as const;

export type ActualisationStatus = (typeof ActualisationStatus)[number];

export type DashboardStructureRow = {
  id: number;
  codeBhasile: string | null;
  type: StructureType | null;
  operateurName: string | null;
  communeAdministrative: string | null;
  departementAdministratif: string | null;
  initialisationStatus: InitialisationStatus;
  actualisationStatus: ActualisationStatus;
  actionUrl: string | null;
};

export type InitialisationsActualisationsApiRead = {
  initialisationDeadline: string | null;
  actualisationDeadline: string | null;
  total: number;
  rows: DashboardStructureRow[];
};

export type OperateurActualisationRow = Omit<
  DashboardStructureRow,
  "initialisationStatus" | "actualisationStatus" | "actionUrl"
> & { actionUrl: string };

export type OperateurActualisationsApiRead = {
  deadline: string | null;
  isDeadlinePassed: boolean;
  total: number;
  rows: OperateurActualisationRow[];
};

export type DashboardTransformationStatus = "A_INITIALISER" | "A_FINALISER";

export type DashboardTransformationRow = {
  transformationId: number;
  operateurName: string | null;
  departementAdministratif: string | null;
  summary: string;
  status: DashboardTransformationStatus;
  updatedAt: string | null;
  actionUrl: string | null;
};

export type RappelEchelle = "STRUCTURE" | "CPOM";

export type RappelCriticite = "IMPORTANT" | "URGENT";

export type RappelTaskType =
  | "RENOUVELLEMENT_AUTORISATION"
  | "RENOUVELLEMENT_CONVENTION"
  | "EVALUATION"
  | "RENOUVELLEMENT_CPOM";

export type RappelGroupBy = "STRUCTURE" | "CPOM" | "TASK" | "CRITICITE";

export type DashboardRappel = {
  id: string;
  echelle: RappelEchelle;
  taskType: RappelTaskType;
  taskLabel: string;
  deadline: string | null;
  criticite: RappelCriticite;
  actionUrl: string;

  structureId: number | null;
  structureCodeBhasile: string | null;
  structureType: StructureType | null;
  structureCommune: string | null;
  structureDepartement: string | null;
  operateurName: string | null;

  cpomId: number | null;
  cpomLabel: string | null;
  cpomDepartements: string[];
};

export type RappelGroupHeader =
  | {
      kind: "STRUCTURE";
      structureCodeBhasile: string | null;
      structureType: StructureType | null;
      operateurName: string | null;
      structureCommune: string | null;
      structureDepartement: string | null;
    }
  | { kind: "CPOM"; cpomLabel: string | null; cpomDepartements: string[] }
  | { kind: "TASK"; taskType: RappelTaskType; taskLabel: string }
  | { kind: "CRITICITE"; criticite: RappelCriticite };

type RappelGroupNodeBase = {
  key: string;
  header: RappelGroupHeader;
  importantCount: number;
  urgentCount: number;
};

export type RappelGroupNode =
  | (RappelGroupNodeBase & { children: RappelGroupNode[] })
  | (RappelGroupNodeBase & { rappels: DashboardRappel[] });

export type AnomalieGroupBy = "STRUCTURE" | "CODE";

export type DashboardAnomalie = {
  id: number;
  code: AnomalieCode;
  label: string;
  year: number;
  isJustified: boolean | null;
  commentaire: string | null;
  actionUrl: string | null;
  canJustify: boolean;

  structureId: number;
  structureCodeBhasile: string | null;
  structureType: StructureType | null;
  structureCommune: string | null;
  structureDepartement: string | null;
  operateurName: string | null;
};

export type AnomalieGroupNode = {
  key: string;
  activeCount: number;
  anomalies: DashboardAnomalie[];
};
