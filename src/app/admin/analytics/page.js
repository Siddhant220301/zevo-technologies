import { Suspense } from "react";
import AdminShell from "@/components/admin/AdminShell";
import AnalyticsDashboardClient from "@/components/admin/AnalyticsDashboardClient";
import SetupNotice from "@/components/admin/SetupNotice";
import { requireAdminOrRedirect } from "@/lib/cms/auth";
import { getAdminAnalytics } from "@/lib/cms/queries";

export const metadata = {
  title: "Visitor Analytics",
};

async function AnalyticsGate() {
  const session = await requireAdminOrRedirect();
  if (!session.configured) return <SetupNotice />;

  const summary = await getAdminAnalytics();

  return (
    <AdminShell adminEmail={session.admin.email}>
      <AnalyticsDashboardClient summary={summary} />
    </AdminShell>
  );
}

export default function AdminAnalyticsPage() {
  return (
    <Suspense fallback={<div className="adm-main">Loading Analytics...</div>}>
      <AnalyticsGate />
    </Suspense>
  );
}
