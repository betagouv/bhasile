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

type Props = PropsWithChildren<{
  icon?: string;
  description: ReactNode;
}>;
