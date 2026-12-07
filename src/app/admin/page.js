import { Suspense } from "react";
import AdminShell from "@/components/admin/AdminShell";
import PagesDashboard from "@/components/admin/PagesDashboard";
import SetupNotice from "@/components/admin/SetupNotice";
import { requireAdminOrRedirect } from "@/lib/cms/auth";
import { getAdminAllPages } from "@/lib/cms/queries";

// The admin layout's "%s | Zevo Admin" template only reaches pages in folders
// below it, so this page (same folder as the layout) spells its title out
export const metadata = {
  title: { absolute: "Pages | Zevo Admin" },
};

async function PagesGate() {
  const session = await requireAdminOrRedirect();
  if (!session.configured) return <SetupNotice />;

  const pages = await getAdminAllPages();

  return (
    <AdminShell adminEmail={session.admin.email}>
      <PagesDashboard initialPages={pages} />
    </AdminShell>
  );
}

export default function AdminPagesHome() {
  return (
    <Suspense fallback={<div className="adm-main">Loading pages...</div>}>
      <PagesGate />
    </Suspense>
  );
}
