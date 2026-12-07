import { Suspense } from "react";
import AdminShell from "@/components/admin/AdminShell";
import MediaLibraryClient from "@/components/admin/MediaLibraryClient";
import SetupNotice from "@/components/admin/SetupNotice";
import { requireAdminOrRedirect } from "@/lib/cms/auth";
import { getAdminMediaAssets } from "@/lib/cms/queries";

export const metadata = {
  title: "Media Library",
};

async function MediaGate() {
  const session = await requireAdminOrRedirect();
  if (!session.configured) return <SetupNotice />;

  const assets = await getAdminMediaAssets();

  return (
    <AdminShell adminEmail={session.admin.email}>
      <MediaLibraryClient initialAssets={assets} />
    </AdminShell>
  );
}

export default function AdminMediaPage() {
  return (
    <Suspense fallback={<div className="adm-main">Loading media library...</div>}>
      <MediaGate />
    </Suspense>
  );
}
