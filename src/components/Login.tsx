import React, { useState } from "react";
import { HeartPulse, Lock, Mail, Users, ArrowRight } from "lucide-react";

interface LoginProps {
  onLoginSuccess: (user: any) => void;
  onNavigateToRegister: () => void;
}

export default function Login({ onLoginSuccess, onNavigateToRegister }: LoginProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"donor" | "hospital" | "admin">("hospital");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Quick-fill credentials for demo ease
  const handleQuickFill = (selectedRole: "donor" | "hospital" | "admin") => {
    setRole(selectedRole);
    if (selectedRole === "admin") {
      setEmail("admin@example.com");
      setPassword("password123");
    } else if (selectedRole === "hospital") {
      setEmail("swedish@example.com");
      setPassword("password123");
    } else if (selectedRole === "donor") {
      setEmail("aakash@example.com");
      setPassword("password123");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Please fill in all fields.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, role }),
      });

      const data = await response.json();
      if (response.ok && data.success) {
        onLoginSuccess(data.user);
      } else {
        setError(data.message || "Login failed. Please check your credentials.");
      }
    } catch (err) {
      setError("Server communication error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="login-container" className="min-h-screen flex items-center justify-center p-4 bg-slate-50 dark:bg-zinc-950 transition-colors duration-300">
      {/* Background Decorative Blobs */}
      <div className="absolute top-20 left-20 w-72 h-72 bg-red-500/10 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-20 right-20 w-80 h-80 bg-rose-600/10 rounded-full blur-3xl pointer-events-none"></div>

      <div className="w-full max-w-md relative z-10">
        {/* Brand Logo & Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-red-600 shadow-lg shadow-red-500/20 text-white mb-4 animate-bounce-subtle">
            <HeartPulse className="w-10 h-10" />
          </div>
          <h1 className="text-3xl font-display font-bold text-slate-900 dark:text-white tracking-tight leading-none">
            AI Blood Connect
          </h1>
          <p className="text-slate-500 dark:text-zinc-400 mt-2 text-sm max-w-xs mx-auto">
            Intelligent Emergency Blood Matching System
          </p>
        </div>

        {/* Login Form Card */}
        <div className="glass-panel rounded-3xl p-8 shadow-2xl overflow-hidden">
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="bg-red-50/80 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 p-3 rounded-xl text-sm font-medium">
                {error}
              </div>
            )}

            {/* Role Switcher */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-zinc-400 uppercase tracking-wider mb-3 text-center">
                Login As
              </label>
              <div className="grid grid-cols-3 gap-2 bg-slate-100/80 dark:bg-zinc-900/80 p-1 rounded-2xl border border-slate-200/50 dark:border-zinc-800/50">
                <button
                  id="role-hospital"
                  type="button"
                  onClick={() => handleQuickFill("hospital")}
                  className={`py-2 px-3 rounded-xl text-xs font-medium transition-all ${
                    role === "hospital"
                      ? "bg-red-600 text-white shadow-md shadow-red-500/15"
                      : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  Hospital
                </button>
                <button
                  id="role-donor"
                  type="button"
                  onClick={() => handleQuickFill("donor")}
                  className={`py-2 px-3 rounded-xl text-xs font-medium transition-all ${
                    role === "donor"
                      ? "bg-red-600 text-white shadow-md shadow-red-500/15"
                      : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  Donor
                </button>
                <button
                  id="role-admin"
                  type="button"
                  onClick={() => handleQuickFill("admin")}
                  className={`py-2 px-3 rounded-xl text-xs font-medium transition-all ${
                    role === "admin"
                      ? "bg-red-600 text-white shadow-md shadow-red-500/15"
                      : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  Admin
                </button>
              </div>
            </div>

            {/* Email Input */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700 dark:text-zinc-300">
                Email Address
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400 dark:text-zinc-500">
                  <Mail className="w-5 h-5" />
                </span>
                <input
                  id="login-email"
                  type="email"
                  required
                  placeholder="e.g. swedish@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 bg-white/50 dark:bg-zinc-900/50 border border-slate-200 dark:border-zinc-800 rounded-2xl text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-red-500/30 focus:border-red-500 transition-all text-sm"
                />
              </div>
            </div>

            {/* Password Input */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label className="text-sm font-medium text-slate-700 dark:text-zinc-300">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => alert("Credentials for testing: 'password123' for any pre-seeded user. You can also click the quick fill role buttons!")}
                  className="text-xs text-red-600 dark:text-red-400 hover:underline font-medium"
                >
                  Forgot Password?
                </button>
              </div>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400 dark:text-zinc-500">
                  <Lock className="w-5 h-5" />
                </span>
                <input
                  id="login-password"
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 bg-white/50 dark:bg-zinc-900/50 border border-slate-200 dark:border-zinc-800 rounded-2xl text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-red-500/30 focus:border-red-500 transition-all text-sm"
                />
              </div>
            </div>

            {/* Submit Button */}
            <button
              id="login-submit-btn"
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3.5 px-4 bg-red-600 hover:bg-red-700 text-white rounded-2xl font-semibold shadow-lg shadow-red-500/15 focus:outline-none focus:ring-2 focus:ring-red-500/20 active:scale-98 transition-all disabled:opacity-50 disabled:pointer-events-none"
            >
              {loading ? "Authenticating..." : "Login to Workspace"}
              {!loading && <ArrowRight className="w-5 h-5" />}
            </button>
          </form>

          {/* Create Account Link */}
          <div className="mt-6 pt-6 border-t border-slate-200/50 dark:border-zinc-800/50 text-center">
            <span className="text-sm text-slate-500 dark:text-zinc-400">
              New to the platform?{" "}
            </span>
            <button
              id="register-redirect-btn"
              onClick={onNavigateToRegister}
              className="text-sm font-semibold text-red-600 dark:text-red-400 hover:underline"
            >
              Create Account
            </button>
          </div>
        </div>

        {/* Quick-Demo Credential Hints Card */}
        <div className="mt-6 bg-slate-100/50 dark:bg-zinc-900/40 border border-slate-200/50 dark:border-zinc-800/40 p-4 rounded-2xl">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-zinc-400 mb-2">
            <Users className="w-4 h-4" />
            <span>QUICK ACCESS (DEMO HYPER-SHORTCUT)</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => handleQuickFill("hospital")}
              className="text-xs px-2.5 py-1 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/20 hover:border-red-200 transition-all"
            >
              🏥 Swedish (Hospital)
            </button>
            <button
              onClick={() => handleQuickFill("donor")}
              className="text-xs px-2.5 py-1 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/20 hover:border-red-200 transition-all"
            >
              🩸 Aakash (O+ Donor)
            </button>
            <button
              onClick={() => handleQuickFill("admin")}
              className="text-xs px-2.5 py-1 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/20 hover:border-red-200 transition-all"
            >
              🛡️ System Admin
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
