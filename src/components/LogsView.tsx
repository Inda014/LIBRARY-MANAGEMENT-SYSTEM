/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { ShieldCheck, Calendar, Search, RefreshCw, Layers } from "lucide-react";
import { apiService } from "../services/api";
import { AuditLog } from "../types";

export function LogsView({ isDark }: { isDark: boolean }) {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const fetchLogs = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await apiService.getAuditLogs();
      setLogs(data);
    } catch (err: any) {
      setError(err.message || "Failed to load audit timelines.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const filteredLogs = logs.filter(
    l =>
      l.action.toLowerCase().includes(query.toLowerCase()) ||
      l.userName.toLowerCase().includes(query.toLowerCase()) ||
      l.details.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className={`text-xl font-bold ${isDark ? "text-white" : "text-slate-900"} tracking-tight`}>
            Operations Audits & Security Timber
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">Chronological system events, metadata adjustments, and loan registries audits.</p>
        </div>

        <button
          onClick={fetchLogs}
          className={`flex items-center space-x-1 px-3 py-1.5 text-xs font-semibold rounded-lg border hover:bg-slate-50 dark:hover:bg-slate-800 transition ${isDark ? "border-slate-800 text-slate-300" : "border-slate-200 bg-white"}`}
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Timber</span>
        </button>
      </div>

      {/* Advanced search logs */}
      <div className={`p-4 rounded-xl border ${isDark ? "bg-slate-950/40 border-slate-800" : "bg-white border-slate-200"} flex items-center shadow-sm`}>
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search audit timeline by Action (e.g. LOGIN), Operator, or specific details..."
            value={query}
            onChange={e => setQuery(e.target.value)}
            className={`w-full pl-10 pr-4 py-2 text-xs border rounded-lg focus:outline-none focus:border-indigo-505 focus:border-indigo-500 ${isDark ? "bg-slate-900 border-slate-800 text-white placeholder-slate-500" : "bg-slate-50 border-slate-200 text-slate-800"}`}
          />
        </div>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 text-rose-700 text-xs font-semibold rounded border border-rose-100">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-4 animate-pulse">
          {[...Array(3)].map((_, i) => (
            <div key={i} className={`h-12 rounded-xl ${isDark ? "bg-slate-900" : "bg-slate-100"}`} />
          ))}
        </div>
      ) : filteredLogs.length === 0 ? (
        <div className="py-12 text-center text-slate-400 text-xs font-medium">
          No audits found matching criteria.
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredLogs.map(log => (
            <div
              key={log.id}
              className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs shadow-sm ${
                isDark ? "bg-slate-950/50 border-slate-800" : "bg-white border-slate-200/80"
              }`}
            >
              <div className="flex items-start space-x-3">
                <div className="p-2.5 bg-indigo-500/10 text-indigo-500 rounded-xl mt-0.5">
                  <ShieldCheck className="w-4 h-4 text-indigo-500 flex-shrink-0" />
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="font-mono font-bold bg-slate-100 dark:bg-slate-900 px-2 py-0.5 rounded text-[10px] text-slate-600 dark:text-slate-400">
                      {log.action}
                    </span>
                    <span className={`font-semibold ${isDark ? "text-slate-200" : "text-slate-800"}`}>{log.userName}</span>
                  </div>
                  <p className="text-slate-500 dark:text-slate-400 mt-1.5 leading-snug font-medium">{log.details}</p>
                </div>
              </div>

              <div className="sm:text-right flex-shrink-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-800/60 pt-2 sm:pt-0">
                <span className="text-[10px] font-mono text-slate-400">{log.id}</span>
                <p className="text-[10px] text-slate-400 mt-1 flex items-center sm:justify-end space-x-1">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  <span>{new Date(log.timestamp).toLocaleString()}</span>
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
