import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import { apiErrorResponse } from "@/app/utils/api-error-response.util";
import {
  canContributeToStructure,
  canUpdateStructure,
  canUpdateStructureFields,
} from "@/lib/casl/structure.ability";
import { authOptions } from "@/lib/next-auth/auth";
import {
  structureAgentUpdateApiSchema,
  structureByOperateurActualisationApiSchema,
  structureIdSchema,
} from "@/schemas/api/structure.schema";
import { SessionUser } from "@/types/global";

import { createStructureEvent } from "../../../user-actions/user-action.service";
import { getActualisationYear } from "../../actualisation.util";
import {
  getStructureScope,
  updateActualisation,
  updateActualisationByOperateur,
} from "../../structure.service";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
    }

    const year = getActualisationYear();
    if (year === null) {
      return NextResponse.json(
        { error: "Aucune campagne d'actualisation ouverte" },
        { status: 400 }
      );
    }

    const user = session.user as SessionUser;
    const { id } = await params;
    const body = await request.json();
    const scope = await getStructureScope(structureIdSchema.parse(Number(id)));

    if (canUpdateStructure(user, scope)) {
      const input = structureAgentUpdateApiSchema.parse({
        ...body,
        id: scope.id,
      });
      const updatedStructure = await updateActualisation(input, year);
      createStructureEvent(request.method, updatedStructure.id);
      return NextResponse.json("Structure actualisée avec succès", {
        status: 200,
      });
    }

    const input = structureByOperateurActualisationApiSchema.parse({
      ...body,
      id: scope.id,
    });
    const updatedFields = Object.keys(input).filter(
      (key) => key !== "id" && key !== "forms"
    );
    if (
      !canContributeToStructure(user, scope) ||
      !canUpdateStructureFields(user, scope, updatedFields)
    ) {
      return NextResponse.json(
        { error: "Droits insuffisants" },
        { status: 403 }
      );
    }

    const updatedStructure = await updateActualisationByOperateur(
      input,
      year,
      user,
      scope
    );
    createStructureEvent(request.method, updatedStructure.id);

    return NextResponse.json("Structure actualisée avec succès", {
      status: 200,
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
