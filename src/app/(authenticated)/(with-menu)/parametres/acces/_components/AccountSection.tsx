import { PropsWithChildren, ReactElement } from "react";

export const AccountSection = ({
  title,
  icon,
  children,
}: Props): ReactElement => (
  <section className="bg-white border border-default-grey rounded-[10px] p-6">
    {title && (
      <h2 className="fr-h5 text-title-blue-france flex items-center gap-2">
        {icon && <span className={icon} aria-hidden="true" />}
        {title}
      </h2>
    )}
    {children}
  </section>
);

type Props = PropsWithChildren<{
  title?: string;
  icon?: string;
}>;
