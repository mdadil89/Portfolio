import { requireAdminPage } from "@/lib/auth.ts";
import { getSettings } from "@/lib/settings.ts";
import { SettingsEditor } from "@/components/admin/settings-editor";

export default async function ContentPage() {
  await requireAdminPage();
  return <SettingsEditor initial={getSettings()} />;
}
