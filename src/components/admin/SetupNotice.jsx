// Shown at /admin when Supabase is not connected and local mode is not
// available (on Vercel). The public website keeps working on its built-in
// content meanwhile.
export default function SetupNotice() {
  return (
    <div className="adm-login-wrap">
      <div className="adm-login-card adm-stack" style={{ maxWidth: 560 }}>
        <div className="adm-brand" style={{ padding: 0 }}>
          <span className="adm-brand-mark">Z</span>
          <div>Connect Supabase to use the admin panel</div>
        </div>
        <p className="adm-subtitle" style={{ margin: 0 }}>
          The website is live and showing its built-in content. To sign in and edit it, connect a free
          Supabase project (the full walkthrough is in <code>SETUP.md</code>):
        </p>
        <ol className="adm-setup-steps">
          <li>
            Create a project at <strong>supabase.com</strong>.
          </li>
          <li>
            In its <strong>SQL Editor</strong>, run <code>supabase/setup.sql</code>.
          </li>
          <li>
            Create your login under <strong>Authentication → Users</strong>, then run{" "}
            <code>select public.make_cms_admin(&apos;you@example.com&apos;);</code>
          </li>
          <li>
            In <strong>Vercel → Settings → Environment Variables</strong>, add{" "}
            <code>NEXT_PUBLIC_SUPABASE_URL</code>, <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> and{" "}
            <code>SUPABASE_SECRET_KEY</code>.
          </li>
          <li>Redeploy, then come back here and sign in.</li>
        </ol>
        <a href="/" className="adm-login-back">
          ← Back to the website
        </a>
      </div>
    </div>
  );
}
