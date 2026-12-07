import { requireAdminPage } from "@/lib/auth.ts";
import { PasswordForm } from "@/components/admin/password-form";

export default async function AccountPage() {
  const admin = await requireAdminPage();
  return (
    <div className="mx-auto max-w-lg">
      <p className="eyebrow">Security</p>
      <h1 className="display mt-2 text-5xl">Account</h1>
      <p className="mt-3 text-sm text-muted">
        Signed in as <span className="text-bone">{admin.email}</span>. Changing the password signs out all other sessions.
      </p>
      <PasswordForm />
    </div>
  );
}
