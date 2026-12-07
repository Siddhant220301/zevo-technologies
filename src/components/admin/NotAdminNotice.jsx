import { signOutAnyAction } from "@/app/admin/actions";

// Shown on the sign-in page to someone who signed in with an account that is
// not on the admin list (Supabase → admin_users)
export default function NotAdminNotice({ email }) {
  return (
    <div className="adm-login-wrap">
      <div className="adm-login-card adm-stack">
        <div className="adm-brand" style={{ padding: 0 }}>
          <span className="adm-brand-mark">Z</span>
          <div>Zevo Technologies CMS</div>
        </div>
        <div className="adm-toast adm-toast--error" role="alert">
          {email ? <strong>{email}</strong> : "This account"} is signed in but is not an admin of this website.
        </div>
        <p className="adm-subtitle" style={{ margin: 0 }}>
          Sign out and use the admin account instead. To give this account admin access, add it to the
          admin list in Supabase (see the setup guide, step &ldquo;Make yourself the admin&rdquo;).
        </p>
        <form action={signOutAnyAction}>
          <button type="submit" className="adm-btn adm-btn-primary" style={{ width: "100%", padding: "10px 16px" }}>
            Sign out
          </button>
        </form>
        <a href="/" className="adm-login-back">
          ← Back to the website
        </a>
      </div>
    </div>
  );
}
