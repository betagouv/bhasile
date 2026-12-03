import { PropsWithChildren, ReactElement, ReactNode } from "react";

export const AccessRow = ({
  icon = "fr-icon-focus-3-line",
  description,
  children,
}: Props): ReactElement => (
  <li className="flex flex-col gap-1 pb-0">
    <span className="flex items-center justify-between gap-6">
      <span className="flex items-center gap-4">
        <span className={`${icon} text-title-blue-france`} aria-hidden="true" />
        <span>{description}</span>
      </span>
      <span className="flex items-center gap-2">{children}</span>
    </span>
  </li>
);

export const LockedRole = ({
  role,
  icon,
}: {
  role: string;
  icon: string;
}): ReactElement => (
  <span
    className="flex items-center gap-3 bg-contrast-grey text-mention-grey px-4 py-1.5 min-w-46"
    title="Non modifiable"
  >
    <span className={`${icon} fr-icon--sm`} aria-hidden="true" />
    <span className="grow">{role}</span>
    <span className="fr-icon-lock-line fr-icon--sm" aria-hidden="true" />
  </span>
);

export const ZoneDescription = ({
  zone,
  suffix = "leur éventuel CPOM et leur opérateur",
}: {
  zone: { prefix: string; name: string };
  suffix?: string;
}): ReactElement => (
  <>
    Toutes les structures {zone.prefix} <strong>{zone.name}</strong>,
    <br />
    {suffix}
  </>
);

type Props = PropsWithChildren<{
  icon?: string;
  description: ReactNode;
}>;
