import { ReactElement } from "react";

export const OperateurAdminNotice = (): ReactElement => (
  <p className="fr-message fr-message--info mb-6">
    Les opérateurs ne gèrent pas encore les accès : Administrer donne pour
    l’instant les mêmes droits qu’Éditer.
  </p>
);
