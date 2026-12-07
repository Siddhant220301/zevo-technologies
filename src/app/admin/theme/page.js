import { Suspense } from "react";
import AdminShell from "@/components/admin/AdminShell";
import SetupNotice from "@/components/admin/SetupNotice";
import ThemeStudioClient from "@/components/admin/ThemeStudioClient";
import { requireAdminOrRedirect } from "@/lib/cms/auth";
import { getThemeConfig } from "@/lib/cms/queries";

export const metadata = {
  title: "Theme Studio",
};

async function ThemeGate() {
  const session = await requireAdminOrRedirect();
  if (!session.configured) return <SetupNotice />;

  const theme = await getThemeConfig();

  return (
    <AdminShell adminEmail={session.admin.email}>
      <ThemeStudioClient initialTheme={theme} />
    </AdminShell>
  );
}

export default function AdminThemePage() {
  return (
    <Suspense fallback={<div className="adm-main">Loading Theme Studio...</div>}>
      <ThemeGate />
    </Suspense>
  );
}
