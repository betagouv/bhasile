import { PropsWithChildren } from "react";

import { ModificationGuard } from "../_components/ModificationGuard";

export default function FinalisationLayout({ children }: PropsWithChildren) {
  return (
    <ModificationGuard structureForm="finalisation">
      {children}
    </ModificationGuard>
  );
}
