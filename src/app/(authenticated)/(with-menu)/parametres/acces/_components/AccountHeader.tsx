import Badge from "@codegouvfr/react-dsfr/Badge";
import Link from "next/link";
import { ReactElement } from "react";

import { ACCESS_MANAGEMENT_PAGE } from "@/lib/casl/pages";

export const AccountHeader = ({
  title,
  subtitle,
  badge,
  backHref = ACCESS_MANAGEMENT_PAGE,
}: Props): ReactElement => (
  <div className="sticky top-0 z-50 bg-lifted-grey flex border-b border-b-border-default-grey px-6 py-3 items-center gap-2">
    <Link
      href={backHref}
      className="fr-btn fr-btn--tertiary-no-outline fr-icon-arrow-left-s-line"
      title="Retour à la liste des comptes"
    >
      Retour
    </Link>
    <div>
      <p className="text-title-blue-france text-xs uppercase font-bold mb-0">
        Paramètres
      </p>
      <h2 className="text-title-blue-france fr-h6 mb-0 flex items-center gap-3">
        <span>
          {title}
          {subtitle && (
            <span className="font-normal italic"> – {subtitle}</span>
          )}
        </span>
        {badge && (
          <Badge small noIcon className="fr-badge--purple-glycine">
            {badge}
          </Badge>
        )}
      </h2>
    </div>
  </div>
);

type Props = {
  title: string;
  subtitle?: string;
  badge?: string;
  backHref?: string;
};
