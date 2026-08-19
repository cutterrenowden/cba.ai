// Static import (not `loadFixture`): the fixture must be inlined into the
// server bundle - the production standalone image has no fixtures directory.
import contextImportTemplateJson from "@cba/contracts/fixtures/context-import-template.json";
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";

/**
 * Serves the `context-import-template` fixture as a downloadable JSON file
 * for the "Download template" affordance on `/planning/context`. Any signed-
 * in session can download it (it's a blank worked example, not company
 * data) - the `manageAssumptions` gate applies to actually importing
 * context, not to viewing the shape of the template.
 */
export async function GET() {
  await requireUser();
  return new NextResponse(JSON.stringify(contextImportTemplateJson, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": 'attachment; filename="context-import-template.json"',
    },
  });
}
