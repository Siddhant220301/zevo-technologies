import { Suspense } from "react";
import AdminShell from "@/components/admin/AdminShell";
import SeoManagerClient from "@/components/admin/SeoManagerClient";
import SetupNotice from "@/components/admin/SetupNotice";
import { requireAdminOrRedirect } from "@/lib/cms/auth";
import { getAdminRedirects, getSiteSettings } from "@/lib/cms/queries";

export const metadata = {
  title: "SEO & Redirects",
};

async function SeoGate() {
  const session = await requireAdminOrRedirect();
  if (!session.configured) return <SetupNotice />;

  const [settings, redirects] = await Promise.all([getSiteSettings(), getAdminRedirects()]);

  return (
    <AdminShell adminEmail={session.admin.email}>
      <SeoManagerClient initialSettings={settings} initialRedirects={redirects} />
    </AdminShell>
  );
}

export default function AdminSeoPage() {
  return (
    <Suspense fallback={<div className="adm-main">Loading SEO manager...</div>}>
      <SeoGate />
    </Suspense>
  );
}
