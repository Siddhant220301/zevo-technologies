import { Suspense } from "react";
import { redirect } from "next/navigation";
import LoginForm from "@/components/admin/LoginForm";
import NotAdminNotice from "@/components/admin/NotAdminNotice";
import SetupNotice from "@/components/admin/SetupNotice";
import { getAdminSession } from "@/lib/cms/auth";
import { hasLocalAdminConfigured } from "@/lib/cms/localAuth";

export const metadata = {
  title: "Sign In",
};

// The sign-in page decides where a visitor belongs:
//   no Supabase on Vercel     → how to connect it
//   an admin already          → straight into the panel
//   signed in, not an admin   → says so, with a sign-out button
//   not signed in             → the sign-in form
async function LoginGate() {
  const session = await getAdminSession();
  if (!session.configured) return <SetupNotice />;
  if (session.user && session.admin) redirect("/admin");
  if (session.user && !session.admin) {
    return <NotAdminNotice email={session.user.email || ""} />;
  }
  const needsLocalSetup = session.mode === "local" ? !(await hasLocalAdminConfigured()) : false;
  return <LoginForm mode={session.mode} needsLocalSetup={needsLocalSetup} />;
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<div className="adm-login-wrap" />}>
      <LoginGate />
    </Suspense>
  );
}
