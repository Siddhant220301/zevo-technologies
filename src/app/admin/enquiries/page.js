import { Suspense } from "react";
import AdminShell from "@/components/admin/AdminShell";
import EnquiriesInboxClient from "@/components/admin/EnquiriesInboxClient";
import SetupNotice from "@/components/admin/SetupNotice";
import { requireAdminOrRedirect } from "@/lib/cms/auth";
import { getAdminEnquiries, getSiteSettings } from "@/lib/cms/queries";

export const metadata = {
  title: "Enquiries Inbox",
};

async function EnquiriesGate() {
  const session = await requireAdminOrRedirect();
  if (!session.configured) return <SetupNotice />;

  const [enquiries, settings] = await Promise.all([getAdminEnquiries(), getSiteSettings()]);

  return (
    <AdminShell adminEmail={session.admin.email}>
      <EnquiriesInboxClient initialEnquiries={enquiries} initialSettings={settings} />
    </AdminShell>
  );
}

export default function AdminEnquiriesPage() {
  return (
    <Suspense fallback={<div className="adm-main">Loading Enquiries...</div>}>
      <EnquiriesGate />
    </Suspense>
  );
}
