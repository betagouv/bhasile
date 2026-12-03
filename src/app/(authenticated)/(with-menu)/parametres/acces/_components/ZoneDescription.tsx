import { ReactElement } from "react";

export const ZoneDescription = ({
  zone,
  suffix = "leur éventuel CPOM et leur opérateur",
}: Props): ReactElement => (
  <>
    Toutes les structures {zone.prefix} <strong>{zone.name}</strong>,
    <br />
    {suffix}
  </>
);

type Props = {
  zone: { prefix: string; name: string };
  suffix?: string;
};
