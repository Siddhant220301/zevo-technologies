import "./admin.css";
import FieldLabelLinker from "@/components/admin/FieldLabelLinker";

export const metadata = {
  title: { default: "Admin Panel", template: "%s | Zevo Admin" },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }) {
  return (
    <div className="zevo-admin-root">
      {children}
      <FieldLabelLinker />
    </div>
  );
}
