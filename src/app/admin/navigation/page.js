import { Suspense } from "react";
import AdminShell from "@/components/admin/AdminShell";
import NavigationEditorClient from "@/components/admin/NavigationEditorClient";
import SetupNotice from "@/components/admin/SetupNotice";
import { requireAdminOrRedirect } from "@/lib/cms/auth";
import { getAdminMediaAssets, getSiteSettings } from "@/lib/cms/queries";

export const metadata = {
  title: "Nav & Footer",
};

async function NavGate() {
  const session = await requireAdminOrRedirect();
  if (!session.configured) return <SetupNotice />;

  const [settings, assets] = await Promise.all([getSiteSettings(), getAdminMediaAssets()]);

  return (
    <AdminShell adminEmail={session.admin.email}>
      <NavigationEditorClient initialSettings={settings} initialAssets={assets} />
    </AdminShell>
  );
}

export default function AdminNavigationPage() {
  return (
    <Suspense fallback={<div className="adm-main">Loading navigation editor...</div>}>
      <NavGate />
    </Suspense>
  );
}
