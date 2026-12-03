import { ReactElement } from "react";

export const OperateurAccountTabs = (): ReactElement => (
  <nav className="flex gap-2 border-b border-default-grey">
    <span
      aria-current="page"
      className="px-4 py-2 text-sm font-bold uppercase text-title-blue-france border-b-2 border-action-high-blue-france"
    >
      Comptes
    </span>
    <span
      aria-disabled
      title="Bientôt disponible"
      className="px-4 py-2 text-sm font-bold uppercase text-disabled-grey"
    >
      Demandes d’accès
    </span>
  </nav>
);
