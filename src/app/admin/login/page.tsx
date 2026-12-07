import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { currentAdmin } from "@/lib/auth.ts";
import { LoginForm } from "@/components/admin/login-form";

export const metadata: Metadata = { title: "Sign in — Admin", robots: { index: false, follow: false } };

export default async function LoginPage() {
  if (await currentAdmin()) redirect("/admin");
  return (
    <main className="grid min-h-dvh place-items-center px-5">
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,rgba(242,163,58,0.10),transparent_60%)]" />
      <div className="w-full max-w-sm">
        <p className="eyebrow text-center">Portfolio admin</p>
        <h1 className="display mt-3 text-center text-5xl">Sign in</h1>
        <LoginForm />
      </div>
    </main>
  );
}
