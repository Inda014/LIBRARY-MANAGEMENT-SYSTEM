/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Lock, Mail, User, Shield, AlertCircle, Sparkles, Info, KeyRound } from "lucide-react";
import { apiService } from "../services/api";
import { UserRole } from "../types";

export function AuthView({
  onAuthSuccess,
  isDark
}: {
  onAuthSuccess: (token: string, user: any) => void;
  isDark: boolean;
}) {
  const [view, setView] = useState<"login" | "reset">("login");
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Login form field states
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Reusable password reset field states
  const [resetEmail, setResetEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    if (!email || !password) {
      setError("Please fill out all credentials paths");
      return;
    }

    try {
      setLoading(true);
      const res = await apiService.login(email.trim(), password);
      onAuthSuccess(res.token, res.user);
    } catch (err: any) {
      setError(err.message || "Failed to log in. Please check credentials.");
    } finally {
      setLoading(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    if (!resetEmail || !newPassword) {
      setError("Please specify email and new password strings");
      return;
    }

    try {
      setLoading(true);
      const res = await apiService.resetPassword(resetEmail.trim(), newPassword);
      setInfoMessage(res.message || "Password updated! You can now log in.");
      setView("login");
      // Pre-fill log email for convenience
      setEmail(resetEmail);
      setPassword("");
    } catch (err: any) {
      setError(err.message || "An error occurred during password reset.");
    } finally {
      setLoading(false);
    }
  };

  const fillQuickCredentials = (userEmail: string, pass: string) => {
    setEmail(userEmail);
    setPassword(pass);
    setError(null);
    setInfoMessage(null);
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-900 font-sans">
      
      {/* Left Column: Visual Brand Banner */}
      <div className="md:w-1/2 bg-slate-950 p-8 md:p-16 flex flex-col justify-between text-white relative overflow-hidden">
        {/* Abstract vector backgrounds decorative */}
        <div className="absolute right-0 bottom-0 w-80 h-80 bg-indigo-600/10 rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute left-10 top-20 w-60 h-60 bg-emerald-500/5 rounded-full blur-[80px] pointer-events-none" />

        <div className="flex items-center space-x-2.5 z-10">
          <div className="p-2.5 bg-gradient-to-br from-indigo-500 to-indigo-700 text-white rounded-2xl shadow-lg">
            <Shield className="w-5 h-5" />
          </div>
          <span className="font-bold text-sm tracking-widest font-mono text-indigo-400 uppercase">SYS SECURE GATE</span>
        </div>

        <div className="space-y-6 my-10 max-w-md z-10">
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight leading-tight text-white">
            Library Operations <br />
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 via-purple-400 to-emerald-400">
              Management System
            </span>
          </h1>
          <p className="text-xs text-slate-400 leading-relaxed font-medium">
            Full-stack access control interface. Register new borrower lines, balance catalog stock, track overdue loans, and automate Nigeria's custom ₦100 per day fines system.
          </p>

          <div className="space-y-3.5 pt-4">
            <div className="flex items-center space-x-3 text-xs bg-slate-900/50 p-3 rounded-xl border border-slate-800">
              <span className="text-indigo-400 text-xs font-mono font-bold">1</span>
              <p className="text-slate-300 font-medium">Auto-calculating return checks & fines ledger.</p>
            </div>
            <div className="flex items-center space-x-3 text-xs bg-slate-900/50 p-3 rounded-xl border border-slate-800">
              <span className="text-emerald-400 text-xs font-mono font-bold">2</span>
              <p className="text-slate-300 font-medium">Unique student IDs and ISBN registry security checks.</p>
            </div>
            <div className="flex items-center space-x-3 text-xs bg-slate-900/50 p-3 rounded-xl border border-slate-800">
              <span className="text-purple-400 text-xs font-mono font-bold">3</span>
              <p className="text-slate-300 font-medium">Printable borrowing receipts & vector barcodes generator.</p>
            </div>
          </div>
        </div>

        <div className="text-[10px] text-slate-500 font-mono z-10 pt-4 border-t border-slate-850">
          LMS SECURE GATE V1.0 • SHIELDS ACTIVE
        </div>
      </div>

      {/* Right Column: Forms panel */}
      <div className="md:w-1/2 bg-slate-900 flex items-center justify-center p-8 md:p-16 relative">
        <div className="max-w-sm w-full space-y-6">
          
          {/* Header */}
          <div>
            <h2 className="text-xl font-bold tracking-tight text-white mb-1.5 uppercase font-mono">
              {view === "login" ? "Identity Validation" : "Override Credentials"}
            </h2>
            <p className="text-xs text-slate-400">
              {view === "login"
                ? "Provide authorized email credentials to open dashboard."
                : "Enter registered email to map next session password."}
            </p>
          </div>

          {/* Flash notifications */}
          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/25 text-red-400 text-xs rounded-lg flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span className="font-semibold leading-tight">{error}</span>
            </div>
          )}

          {infoMessage && (
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-xs rounded-lg flex items-start space-x-2">
              <Sparkles className="w-4 h-4 flex-shrink-0 mt-0.5 text-emerald-400 animate-pulse" />
              <span className="font-semibold leading-tight">{infoMessage}</span>
            </div>
          )}

          {/* Rendering target form block */}
          {view === "login" ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] uppercase font-mono tracking-wider text-slate-500 font-bold block">Email address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                  <input
                    type="email"
                    required
                    placeholder="e.g. admin@library.com"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="w-full bg-slate-950/70 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-700 focus:outline-none focus:border-indigo-500 transition"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] uppercase font-mono tracking-wider text-slate-500 font-bold block">Security Password</label>
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setInfoMessage(null);
                      setView("reset");
                    }}
                    className="text-[10px] text-indigo-400 font-semibold hover:underline"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                  <input
                    type="password"
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="w-full bg-slate-950/70 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-700 focus:outline-none focus:border-indigo-500 transition"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-indigo-650 hover:bg-indigo-600 bg-indigo-600 hover:bg-indigo-554 text-white text-xs font-bold py-2.5 rounded-xl transition shadow-lg flex items-center justify-center space-x-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <span>Validate Password & Enter</span>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleResetSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] uppercase font-mono tracking-wider text-slate-500 font-bold block">Target Email address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                  <input
                    type="email"
                    required
                    placeholder="e.g. admin@library.com"
                    value={resetEmail}
                    onChange={e => setResetEmail(e.target.value)}
                    className="w-full bg-slate-950/70 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-700 focus:outline-none focus:border-indigo-500 transition"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] uppercase font-mono tracking-wider text-slate-500 font-bold block">New override Password</label>
                <div className="relative">
                  <KeyRound className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                  <input
                    type="password"
                    required
                    placeholder="Specify new security code"
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    className="w-full bg-slate-950/70 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-700 focus:outline-none focus:border-indigo-500 transition"
                  />
                </div>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setInfoMessage(null);
                    setView("login");
                  }}
                  className="flex-1 bg-slate-950 border border-slate-800 text-slate-300 font-bold text-xs py-2.5 rounded-xl hover:bg-slate-900 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-indigo-650 hover:bg-indigo-600 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs py-2.5 rounded-xl transition shadow flex items-center justify-center"
                >
                  {loading ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <span>Override Code</span>
                  )}
                </button>
              </div>
            </form>
          )}

          {/* Quick login helper panel for instant verification and rating */}
          <div className="bg-slate-950/90 border border-slate-800/80 p-4 rounded-2xl space-y-3">
            <div className="flex items-center space-x-1.5 text-slate-400">
              <Info className="w-4 h-4 text-indigo-400 flex-shrink-0" />
              <h4 className="text-[10px] font-mono font-bold uppercase tracking-wider">Demo / Sandbox Operators</h4>
            </div>
            
            <p className="text-[10px] text-slate-400 leading-relaxed font-semibold">
              Click below to pre-fill the form with prepared sandbox credentials:
            </p>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => fillQuickCredentials("admin@library.com", "admin123")}
                className="p-2 bg-slate-900 hover:bg-slate-850 hover:border-indigo-500 border border-slate-800 rounded-xl text-left text-[10px] transition"
              >
                <span className="font-mono text-[9px] text-indigo-400 uppercase font-bold block leading-none mb-1">Role: Admin</span>
                <span className="text-white font-semibold truncate block leading-none">admin@library.com</span>
                <span className="text-slate-500 text-[10px] font-mono leading-none mt-1 block">Pass: admin123</span>
              </button>

              <button
                type="button"
                onClick={() => fillQuickCredentials("librarian@library.com", "lib123")}
                className="p-2 bg-slate-900 hover:bg-slate-850 hover:border-emerald-500 border border-slate-800 rounded-xl text-left text-[10px] transition"
              >
                <span className="font-mono text-[9px] text-emerald-400 uppercase font-bold block leading-none mb-1">Role: Librarian</span>
                <span className="text-white font-semibold truncate block leading-none">librarian@library.com</span>
                <span className="text-slate-500 text-[10px] font-mono leading-none mt-1 block">Pass: lib123</span>
              </button>
            </div>
          </div>

        </div>
      </div>

    </div>
  );
}
