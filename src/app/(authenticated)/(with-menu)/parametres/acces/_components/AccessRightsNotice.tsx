import { ReactElement } from "react";

export const AccessRightsNotice = (): ReactElement => (
  <div className="flex items-center gap-4 bg-contrast-info rounded-[10px] px-4 py-3 text-sm">
    <span
      className="fr-icon-info-fill text-default-info shrink-0"
      aria-hidden="true"
    />
    <p className="mb-0">
      <strong>« Voir » une structure</strong> permet d’accéder à la page de
      cette structure, de son éventuel CPOM et de son opérateur et d’exporter
      leurs données.
      <br />
      <strong>« Éditer » une structure</strong> permet l’équivalent de « Voir »
      ainsi que de modifier certaines données.
      <br />
      <strong>« Administrer » une structure</strong> permet l’équivalent de «
      Éditer » ainsi que de gérer les accès à celle-ci.
    </p>
  </div>
);
