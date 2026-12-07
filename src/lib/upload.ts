import { IMAGE_EXTENSIONS, VIDEO_EXTENSIONS } from "./constants.ts";
import { MAX_IMAGE_BYTES, MAX_VIDEO_BYTES, TooLargeError, newName, saveBody } from "./storage.ts";
import { ValidationError } from "./projects.ts";

/** Saves a raw (non-multipart) upload body into storage/<dir>/ after checking its extension and size. */
export async function receiveUpload(req: Request, kind: "video" | "image", dir: string) {
  const ext = (new URL(req.url).searchParams.get("ext") ?? "").toLowerCase().replace(/^\./, "");
  const allowed = kind === "video" ? VIDEO_EXTENSIONS : IMAGE_EXTENSIONS;
  if (!allowed.includes(ext)) throw new ValidationError(`Unsupported file type. Use ${allowed.join(", ").toUpperCase()}.`);
  const max = kind === "video" ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > max) throw new ValidationError(`File is too large (max ${Math.round(max / 1048576)} MB).`);
  if (!req.body) throw new ValidationError("Empty upload.");
  const rel = newName(dir, ext);
  try {
    const bytes = await saveBody(req.body, rel, max);
    if (!bytes) throw new ValidationError("Empty upload.");
  } catch (e) {
    if (e instanceof TooLargeError) throw new ValidationError(`File is too large (max ${Math.round(max / 1048576)} MB).`);
    throw e;
  }
  return rel;
}

/** Turn thrown errors into JSON responses; validation messages are shown to the admin, everything else is logged. */
export function errorResponse(e: unknown) {
  if (e instanceof ValidationError) return Response.json({ error: e.message }, { status: 400 });
  console.error(e);
  return Response.json({ error: e instanceof Error ? e.message : "Something went wrong." }, { status: 500 });
}
