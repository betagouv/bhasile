"use client";

import { SegmentedControl } from "@codegouvfr/react-dsfr/SegmentedControl";
import { useRouter } from "next/navigation";
import { ReactElement } from "react";

import {
  ACCESS_MANAGEMENT_PAGE,
  OPERATEUR_ACCESS_PAGE,
  PENDING_ACCOUNTS_PAGE,
} from "@/lib/casl/pages";

export const AccountTypeTabs = ({
  active,
  pendingCount,
}: Props): ReactElement => {
  const router = useRouter();
  const toSegment = ({ value, label, href }: (typeof TABS)[number]) => ({
    label: value === "en-attente" ? `${label} (${pendingCount})` : label,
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
    label: "En attente",
    href: PENDING_ACCOUNTS_PAGE,
  },
] as const;

type Props = {
  active: AccountType;
  pendingCount: number;
};

export type AccountType = (typeof TABS)[number]["value"];
