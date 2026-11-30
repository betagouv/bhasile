"use client";

import { useRouter, useSelectedLayoutSegment } from "next/navigation";
import { useSession } from "next-auth/react";
import { PropsWithChildren, ReactNode, useEffect } from "react";

import { useCanDoOnStructure } from "@/app/hooks/useCanUpdateStructure";
import { useStructureContext } from "@/contexts/StructureContext";
import { getStructurePageAction, type StructureForm } from "@/lib/casl";

export const ModificationGuard = ({
  structureForm,
  children,
}: Props): ReactNode => {
  const router = useRouter();
  const { status } = useSession();
  const { structure } = useStructureContext();
  const pageAction = getStructurePageAction(
    structureForm,
    useSelectedLayoutSegment()
  );
  const canEdit = useCanDoOnStructure(structure, pageAction);

  useEffect(() => {
    if (status !== "loading" && !canEdit) {
      router.replace(`/structures/${structure.id}`);
    }
  }, [status, canEdit, router, structure.id]);

  if (status === "loading" || !canEdit) {
    return null;
  }

  return children;
};

type Props = PropsWithChildren<{
  structureForm: StructureForm;
}>;
