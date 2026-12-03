"use client";

import { SegmentedControl } from "@codegouvfr/react-dsfr/SegmentedControl";
import { useRouter } from "next/navigation";
import { ReactElement } from "react";

import {
  ACCESS_MANAGEMENT_PAGE,
  OPERATEUR_ACCESS_PAGE,
} from "@/lib/casl/pages";

export const AccountTypeTabs = ({ active }: Props): ReactElement => {
  const router = useRouter();
  const toSegment = ({ value, label, href }: (typeof TABS)[number]) => ({
    label,
    nativeInputProps: {
      value,
      checked: active === value,
      onChange: () => router.push(href),
    },
  });

  return (
    <SegmentedControl
      small
      legend="Type de compte"
      hideLegend
      segments={[toSegment(TABS[0]), toSegment(TABS[1])]}
    />
  );
};

const TABS = [
  {
    value: "agents",
    label: "Services de l’État",
    href: ACCESS_MANAGEMENT_PAGE,
  },
  { value: "operateurs", label: "Opérateur", href: OPERATEUR_ACCESS_PAGE },
] as const;

type Props = {
  active: (typeof TABS)[number]["value"];
};
