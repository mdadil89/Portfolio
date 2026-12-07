import { requireAdminPage } from "@/lib/auth.ts";
import { MAX_VIDEO_BYTES } from "@/lib/storage.ts";
import { Uploader } from "@/components/admin/uploader";

export default async function NewProjectPage() {
  await requireAdminPage();
  return <Uploader maxBytes={MAX_VIDEO_BYTES} />;
}
