import { ReactElement } from "react";

export const OperateurReadOnlyNotice = (): ReactElement => (
  <p className="fr-message fr-message--info mb-6">
    Les opérateurs sont pour l’instant en lecture seule : Éditer et Administrer
    prendront effet à l’ouverture de l’écriture.
  </p>
);
