import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import { apiErrorResponse } from "@/app/utils/api-error-response.util";
import {
  canAccessApp,
  canUpdateStructure,
  canUpdateStructureFields,
} from "@/lib/casl";
import { authOptions } from "@/lib/next-auth/auth";
import {
  structureAgentUpdateApiSchema,
  structureByOperateurUpdateApiSchema,
  structureIdSchema,
} from "@/schemas/api/structure.schema";
import { SessionUser } from "@/types/global";

import { createStructureEvent } from "../../user-actions/user-action.service";
import {
  getFullStructure,
  getStructureForOperateur,
  getStructureScope,
  updateStructureAgent,
  updateStructureByOperateur,
} from "../structure.service";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const isAuthenticated =
      !!session?.user && canAccessApp(session.user as SessionUser);

    const id = request.nextUrl.pathname.split("/").pop();
    const structure = isAuthenticated
      ? await getFullStructure(
          Number(id),
          session?.user as SessionUser | undefined
        )
      : await getStructureForOperateur(Number(id));

    if (!structure) {
      return NextResponse.json(
        { error: "Structure not found" },
        { status: 404 }
      );
    }

    createStructureEvent(request.method, structure.id);

    return NextResponse.json(structure);
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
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
      const updatedStructure = await updateStructureAgent(input);
      createStructureEvent(request.method, updatedStructure.id);
      return NextResponse.json("Structure mise à jour avec succès", {
        status: 200,
      });
    }

    const input = structureByOperateurUpdateApiSchema.parse({
      ...body,
      id: scope.id,
    });
    const updatedFields = Object.keys(input).filter((key) => key !== "id");
    if (
      updatedFields.length === 0 ||
      !canUpdateStructureFields(user, scope, updatedFields)
    ) {
      return NextResponse.json(
        { error: "Droits insuffisants" },
        { status: 403 }
      );
    }

    const updatedStructure = await updateStructureByOperateur(input, scope);
    createStructureEvent(request.method, updatedStructure.id);
    return NextResponse.json("Structure mise à jour avec succès", {
      status: 200,
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
