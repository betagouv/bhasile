import { ReactElement } from "react";

export const LockedRole = ({ role, icon }: Props): ReactElement => (
  <span
    className="flex items-center gap-3 bg-contrast-grey text-mention-grey px-4 py-1.5 min-w-46"
    title="Non modifiable"
  >
    <span className={`${icon} fr-icon--sm`} aria-hidden="true" />
    <span className="grow">{role}</span>
    <span className="fr-icon-lock-line fr-icon--sm" aria-hidden="true" />
  </span>
);

type Props = {
  role: string;
  icon: string;
};
