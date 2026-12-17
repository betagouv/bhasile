import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import { apiErrorResponse } from "@/app/utils/api-error-response.util";
import { canUpdateStructure } from "@/lib/casl";
import { authOptions } from "@/lib/next-auth/auth";
import {
  structureAgentUpdateApiSchema,
  structureIdSchema,
} from "@/schemas/api/structure.schema";
import { SessionUser } from "@/types/global";

import { createStructureEvent } from "../../../user-actions/user-action.service";
import { getActualisationYear } from "../../actualisation.util";
import { getStructureScope, updateActualisation } from "../../structure.service";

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

    if (!canUpdateStructure(user, scope)) {
      return NextResponse.json(
        { error: "Droits insuffisants" },
        { status: 403 }
      );
    }

    const input = structureAgentUpdateApiSchema.parse({
      ...body,
      id: scope.id,
    });
    const updatedStructure = await updateActualisation(input, year);
    createStructureEvent(request.method, updatedStructure.id);

    return NextResponse.json("Structure actualisée avec succès", {
      status: 200,
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
