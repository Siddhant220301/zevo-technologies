import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import PageEditorClient from "@/components/admin/PageEditorClient";
import SetupNotice from "@/components/admin/SetupNotice";
import { requireAdminOrRedirect } from "@/lib/cms/auth";
import { getAdminMediaAssets, getAdminPageWithSections, getSiteSettings } from "@/lib/cms/queries";

export const metadata = {
  title: "Edit Page",
};

async function EditorGate({ params }) {
  await connection();
  const session = await requireAdminOrRedirect();
  if (!session.configured) return <SetupNotice />;

  const { id } = await params;
  const [page, assets, siteSettings] = await Promise.all([
    getAdminPageWithSections(id),
    getAdminMediaAssets(),
    getSiteSettings(),
  ]);

  if (!page) notFound();

  return (
    <PageEditorClient
      initialPage={page}
      initialAssets={assets}
      siteSettings={siteSettings}
    />
  );
}

export default function AdminPageEditorRoute(props) {
  return (
    <Suspense fallback={<div className="adm-main">Loading page editor...</div>}>
      <EditorGate params={props.params} />
    </Suspense>
  );
}
