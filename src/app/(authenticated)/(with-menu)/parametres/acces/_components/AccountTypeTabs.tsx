"use client";

import { SegmentedControl } from "@codegouvfr/react-dsfr/SegmentedControl";
import { useRouter } from "next/navigation";
import { ReactElement } from "react";

import {
  ACCESS_MANAGEMENT_PAGE,
  OPERATEUR_ACCESS_PAGE,
  UNASSIGNED_ACCOUNTS_PAGE,
} from "@/lib/casl/pages";

export const AccountTypeTabs = ({
  active,
  unassignedCount,
}: Props): ReactElement => {
  const router = useRouter();
  const toSegment = ({ value, label, href }: (typeof TABS)[number]) => ({
    label: value === "en-attente" ? `${label} (${unassignedCount})` : label,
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
      segments={[toSegment(TABS[0]), toSegment(TABS[1]), toSegment(TABS[2])]}
    />
  );
};

const TABS = [
  {
    value: "agents",
    label: "Services de l’État",
    href: ACCESS_MANAGEMENT_PAGE,
  },
  { value: "operateurs", label: "Opérateurs", href: OPERATEUR_ACCESS_PAGE },
  {
    value: "en-attente",
    label: "Utilisateurs en attente",
    href: UNASSIGNED_ACCOUNTS_PAGE,
  },
] as const;

type Props = {
  active: AccountType;
  unassignedCount: number;
};

export type AccountType = (typeof TABS)[number]["value"];
