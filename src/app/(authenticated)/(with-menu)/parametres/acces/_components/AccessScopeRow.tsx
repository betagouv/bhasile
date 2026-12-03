import { ReactElement } from "react";

export const AccessScopeRow = ({ zone, role, icon }: Props): ReactElement => (
  <li className="flex items-center justify-between gap-6 pb-0">
    <span className="flex items-center gap-4">
      <span
        className="fr-icon-focus-3-line text-title-blue-france"
        aria-hidden="true"
      />
      <span>
        Toutes les structures {zone.prefix} <strong>{zone.name}</strong>,
        <br />
        leur éventuel CPOM et leur opérateur
      </span>
    </span>
    <span
      className="flex items-center gap-3 bg-contrast-grey text-mention-grey px-4 py-1.5 min-w-46"
      title="Non modifiable"
    >
      <span className={`${icon} fr-icon--sm`} aria-hidden="true" />
      <span className="grow">{role}</span>
      <span className="fr-icon-lock-line fr-icon--sm" aria-hidden="true" />
    </span>
  </li>
);

type Props = {
  zone: { prefix: string; name: string };
  role: string;
  icon: string;
};
