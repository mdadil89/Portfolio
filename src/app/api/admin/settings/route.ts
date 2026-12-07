import { requireAdmin } from "@/lib/auth.ts";
import { getSettings, saveSettings, validateSettings } from "@/lib/settings.ts";
import { errorResponse } from "@/lib/upload.ts";

export async function GET(req: Request) {
  const admin = await requireAdmin(req);
  if (admin instanceof Response) return admin;
  return Response.json({ settings: getSettings() });
}

export async function PUT(req: Request) {
  const admin = await requireAdmin(req);
  if (admin instanceof Response) return admin;
  try {
    const next = validateSettings(await req.json(), getSettings());
    saveSettings(next);
    return Response.json({ settings: next });
  } catch (e) {
    return errorResponse(e);
  }
}
