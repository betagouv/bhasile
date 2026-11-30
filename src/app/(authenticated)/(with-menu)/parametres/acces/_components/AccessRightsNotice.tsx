import Alert from "@codegouvfr/react-dsfr/Alert";
import { ReactElement } from "react";

export const AccessRightsNotice = (): ReactElement => (
  <Alert
    small
    severity="info"
    description={
      <>
        <strong>« Voir » une structure</strong> permet d’accéder à la page de
        cette structure, de son éventuel CPOM et de son opérateur et d’exporter
        leurs données.
        <br />
        <strong>« Éditer » une structure</strong> permet l’équivalent de « Voir
        » ainsi que de modifier certaines données.
        <br />
        <strong>« Administrer » une structure</strong> permet l’équivalent d’«
        Éditer » ainsi que de gérer les accès à celle-ci.
      </>
    }
  />
);
