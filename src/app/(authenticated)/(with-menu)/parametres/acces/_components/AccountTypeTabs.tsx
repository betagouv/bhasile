"use client";

import { SegmentedControl } from "@codegouvfr/react-dsfr/SegmentedControl";
import { ReactElement } from "react";

export const AccountTypeTabs = (): ReactElement => (
  <SegmentedControl
    small
    legend="Type de compte"
    hideLegend
    segments={[
      {
        label: "Services de l’État",
        nativeInputProps: { value: "agents", checked: true, readOnly: true },
      },
      {
        label: "Opérateur",
        nativeInputProps: { value: "operateurs", disabled: true },
      },
    ]}
  />
);
