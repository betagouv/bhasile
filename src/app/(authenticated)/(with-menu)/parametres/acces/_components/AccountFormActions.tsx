import Button from "@codegouvfr/react-dsfr/Button";
import { ReactElement } from "react";

export const AccountFormActions = ({
  cancelHref,
  disabled,
}: Props): ReactElement => (
  <div className="flex justify-end gap-4 mt-8">
    <Button priority="secondary" linkProps={{ href: cancelHref }}>
      Annuler
    </Button>
    <Button type="submit" disabled={disabled}>
      Créer le compte
    </Button>
  </div>
);

type Props = {
  cancelHref: string;
  disabled: boolean;
};
