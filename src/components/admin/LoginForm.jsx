"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { localLoginAction, localSetupAdminAction } from "@/app/admin/actions";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";

// Only send people back to an admin screen or the preview, never elsewhere
function safeNextPath(raw) {
  const value = String(raw || "");
  return /^\/(admin|preview)(\/|\?|$)/.test(value) ? value : "/admin";
}

// Supabase's messages, in plain words
function friendlyAuthError(message) {
  const text = String(message || "");
  if (/invalid login credentials/i.test(text)) return "Wrong email or password.";
  if (/email not confirmed/i.test(text)) {
    return "This email is not confirmed yet. In Supabase → Authentication → Users, open the user and confirm it (or create it again with “Auto Confirm User” ticked).";
  }
  if (/rate limit|too many/i.test(text)) return "Too many attempts. Wait a minute and try again.";
  if (/failed to fetch|network/i.test(text)) return "Could not reach Supabase. Check your internet connection, or whether the Supabase project is paused.";
  return text || "Could not sign in.";
}

export default function LoginForm({ mode = "local", needsLocalSetup = false }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (mode === "local") {
        const res = needsLocalSetup
          ? await localSetupAdminAction({ email, password })
          : await localLoginAction({ email, password });

        if (!res?.ok) {
          setError(res?.error || "Could not sign in.");
          setLoading(false);
          return;
        }
      } else {
        const supabase = createBrowserSupabaseClient();
        if (!supabase) {
          setError("Supabase is not configured yet.");
          setLoading(false);
          return;
        }

        const { error: authErr } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (authErr) {
          setError(friendlyAuthError(authErr.message));
          setLoading(false);
          return;
        }
      }

      router.push(safeNextPath(searchParams.get("next")));
      router.refresh();
    } catch {
      setError("Could not sign in right now. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="adm-login-wrap">
      <form className="adm-login-card adm-stack" onSubmit={handleSubmit}>
        <div className="adm-brand" style={{ padding: 0 }}>
          <span className="adm-brand-mark">Z</span>
          <div>
            <div>Zevo Technologies CMS</div>
            <div style={{ fontSize: 12, fontWeight: 500, color: "var(--adm-text-muted)" }}>
              {mode === "local"
                ? needsLocalSetup
                  ? "One-time local setup — create your admin login"
                  : "Local Studio Mode — sign in to edit your site"
                : "Sign in to manage your website"}
            </div>
          </div>
        </div>

        {mode === "local" && needsLocalSetup && (
          <div className="adm-toast adm-toast--info" style={{ fontSize: 12, lineHeight: 1.5 }}>
            No database setup needed. Choose any email and password (6+ characters) to unlock the local Admin Panel right now.
          </div>
        )}

        {error && (
          <div className="adm-toast adm-toast--error" role="alert">
            {error}
          </div>
        )}

        <div className="adm-field">
          <label className="adm-label" htmlFor="admEmail">
            Admin Email
          </label>
          <input
            id="admEmail"
            type="email"
            required
            autoComplete="email"
            className="adm-input"
            placeholder="admin@zevotechnologies.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="adm-field">
          <label className="adm-label" htmlFor="admPassword">
            Password
          </label>
          <div className="adm-password-field">
            <input
              id="admPassword"
              type={showPassword ? "text" : "password"}
              required
              minLength={needsLocalSetup ? 6 : undefined}
              autoComplete={needsLocalSetup ? "new-password" : "current-password"}
              className="adm-input"
              placeholder={needsLocalSetup ? "Create a password (min 6 characters)" : "Enter password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              className="adm-password-toggle"
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              onClick={() => setShowPassword((v) => !v)}
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
        </div>

        <button type="submit" className="adm-btn adm-btn-primary" disabled={loading} style={{ padding: "10px 16px" }}>
          {loading
            ? needsLocalSetup
              ? "Creating admin..."
              : "Signing in..."
            : needsLocalSetup
              ? "Create Account & Open Admin"
              : "Sign In to Admin Panel"}
        </button>

        <a href="/" className="adm-login-back" style={{ alignSelf: "center", marginTop: 4 }}>
          ← Back to the website
        </a>
      </form>
    </div>
  );
}
