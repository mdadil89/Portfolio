import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { currentAdmin } from "@/lib/auth.ts";
import { db } from "@/lib/db.ts";
import { AdminNav } from "@/components/admin/nav";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await currentAdmin();
  if (!admin) redirect("/admin/login");
  const unread = (db().prepare("SELECT COUNT(*) AS n FROM messages WHERE read=0").get() as { n: number }).n;
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[248px_1fr]">
      <AdminNav email={admin.email} unread={unread} />
      <main className="min-w-0 px-5 py-8 sm:px-8 lg:px-12 lg:py-10">{children}</main>
    </div>
  );
}
