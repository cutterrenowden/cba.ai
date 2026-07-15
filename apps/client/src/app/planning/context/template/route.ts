import { loadFixture } from "@cba/contracts";
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";

/**
 * Serves the `context-import-template` fixture as a downloadable JSON file
 * for the "Download template" affordance on `/planning/context`. Any signed-
 * in session can download it (it's a blank worked example, not company
 * data) — the `manageAssumptions` gate applies to actually importing
 * context, not to viewing the shape of the template.
 */
export async function GET() {
  await requireUser();
  const template = loadFixture("context-import-template");
  return new NextResponse(JSON.stringify(template, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": 'attachment; filename="context-import-template.json"',
    },
  });
}
