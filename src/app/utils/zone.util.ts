import { formatFirstWithRestCount } from "@/app/utils/string.util";
import { REGIONS } from "@/constants";
import { getDepartementsForRegion } from "@/utils/region.util";

export const getZoneItems = (departementNumeros: string[]): ZoneItem[] => {
  const selected = new Set(departementNumeros);
  const completeRegions: ZoneItem[] = [];
  const looseDepartements: ZoneItem[] = [];
  const knownNumeros = new Set<string>();

  for (const region of REGIONS) {
    const regionDepartements = getDepartementsForRegion(region.name);
    const selectedInRegion = regionDepartements.filter((departement) =>
      selected.has(departement.numero)
    );
    if (selectedInRegion.length === 0) {
      continue;
    }
    selectedInRegion.forEach((departement) =>
      knownNumeros.add(departement.numero)
    );

    if (selectedInRegion.length === regionDepartements.length) {
      completeRegions.push({
        label: region.name,
        departementNumeros: selectedInRegion.map(({ numero }) => numero),
      });
    } else {
      looseDepartements.push(
        ...selectedInRegion.map((departement) => ({
          label: departement.name,
          departementNumeros: [departement.numero],
        }))
      );
    }
  }

  const unknownDepartements = departementNumeros
    .filter((numero) => !knownNumeros.has(numero))
    .map((numero) => ({ label: numero, departementNumeros: [numero] }));

  return [
    ...completeRegions.sort(byLabel),
    ...looseDepartements.sort(byLabel),
    ...unknownDepartements,
  ];
};

export const buildZoneSummary = (
  departementNumeros: string[]
): string | undefined =>
  formatFirstWithRestCount(
    getZoneItems(departementNumeros).map(({ label }) => label)
  );

const byLabel = (firstItem: ZoneItem, secondItem: ZoneItem): number =>
  firstItem.label.localeCompare(secondItem.label, "fr");

export type ZoneItem = {
  label: string;
  departementNumeros: string[];
};
