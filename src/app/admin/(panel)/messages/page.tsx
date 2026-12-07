import { requireAdminPage } from "@/lib/auth.ts";
import { db } from "@/lib/db.ts";
import { Inbox, type Message } from "@/components/admin/inbox";

export default async function MessagesPage() {
  await requireAdminPage();
  // node:sqlite rows have a null prototype; client components need plain objects
  const messages = db()
    .prepare("SELECT * FROM messages ORDER BY created_at DESC LIMIT 500")
    .all()
    .map((r) => ({ ...r })) as Message[];
  return <Inbox initial={messages} />;
}
