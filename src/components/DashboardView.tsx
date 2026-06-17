/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { BookOpen, CheckCircle, AlertTriangle, Users, FolderHeart, Calendar, RefreshCcw, ArrowRight } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar } from "recharts";
import { apiService } from "../services/api";
import { DashboardStats } from "../types";

export function DashboardView({
  onNavigate,
  isDark
}: {
  onNavigate: (page: string) => void;
  isDark: boolean;
}) {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [chartsData, setChartsData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await apiService.getDashboardStats();
      setStats(data.stats);
      setChartsData({
        categories: data.booksByCategory,
        monthly: data.monthlyBorrowing,
        mostBorrowed: data.mostBorrowedBooks,
        recent: data.recentActivity
      });
    } catch (err: any) {
      setError(err.message || "Failed to load dashboard statistics");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-4">
        <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-medium text-slate-500 font-mono">CALCULATING ANALYTICS...</p>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="p-8 text-center bg-rose-50 rounded-xl border border-rose-200">
        <p className="text-rose-700 font-semibold mb-2">Error loading dashboard stats</p>
        <p className="text-xs text-rose-500 mb-4">{error}</p>
        <button
          onClick={loadData}
          className="bg-rose-600 hover:bg-rose-700 text-white text-xs px-4 py-2 rounded-lg font-medium"
        >
          Retry
        </button>
      </div>
    );
  }

  // Color constants for charts
  const PIE_COLORS = ["#6366f1", "#10b981", "#f59e0b", "#ef4444", "#a855f7", "#ec4899", "#14b8a6", "#3b82f6"];

  const stockPieData = [
    { name: "Available Copies", value: stats.availableBooks },
    { name: "Checked Out", value: Math.max(0, stats.totalBooks - stats.availableBooks) }
  ];
  const STOCK_COLORS = ["#10b981", "#ef4444"];

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* Welcome Banner */}
      <div className={`p-6 rounded-2xl border ${isDark ? "bg-slate-900 border-slate-800" : "bg-gradient-to-r from-slate-50 to-slate-100 border-slate-200"} flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm`}>
        <div>
          <h2 className={`text-xl font-bold ${isDark ? "text-white" : "text-slate-900"} tracking-tight`}>
            Operations Intelligence Center
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Real-time catalog distribution, pending loans, and late fine calculation grids.
          </p>
        </div>
        <div className="flex space-x-2">
          <button
            onClick={loadData}
            className={`flex items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border ${isDark ? "border-slate-800 bg-slate-950 hover:bg-slate-800 text-slate-300" : "border-slate-200 bg-white hover:bg-slate-50 text-slate-600"} transition`}
          >
            <RefreshCcw className="w-3.5 h-3.5" />
            <span>Fetch Live</span>
          </button>
          <button
            onClick={() => onNavigate("borrow-return")}
            className="flex items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm transition"
          >
            <span>Lend Book</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        {/* Total Book Copies */}
        <div className={`p-5 rounded-2xl border ${isDark ? "bg-slate-950/60 border-slate-800" : "bg-white border-slate-200"} shadow-sm flex flex-col justify-between`}>
          <div className="flex items-center justify-between mb-4">
            <div className="p-2.5 bg-indigo-500/10 text-indigo-500 rounded-xl">
              <BookOpen className="w-5 h-5" />
            </div>
          </div>
          <div>
            <p className="text-[10px] uppercase font-mono tracking-wider text-slate-500 font-semibold">Total Stock</p>
            <p className={`text-2xl font-bold font-mono mt-1 ${isDark ? "text-white" : "text-slate-900"}`}>{stats.totalBooks}</p>
          </div>
        </div>

        {/* Available Stocks */}
        <div className={`p-5 rounded-2xl border ${isDark ? "bg-slate-950/60 border-slate-800" : "bg-white border-slate-200"} shadow-sm flex flex-col justify-between`}>
          <div className="flex items-center justify-between mb-4">
            <div className="p-2.5 bg-emerald-500/10 text-emerald-400 rounded-xl">
              <CheckCircle className="w-5 h-5" />
            </div>
          </div>
          <div>
            <p className="text-[10px] uppercase font-mono tracking-wider text-slate-500 font-semibold">Available</p>
            <p className={`text-2xl font-bold font-mono mt-1 ${isDark ? "text-emerald-500" : "text-emerald-600"}`}>{stats.availableBooks}</p>
          </div>
        </div>

        {/* Checked out books */}
        <div className={`p-5 rounded-2xl border ${isDark ? "bg-slate-950/60 border-slate-800" : "bg-white border-slate-200"} shadow-sm flex flex-col justify-between`}>
          <div className="flex items-center justify-between mb-4">
            <div className="p-2.5 bg-indigo-500/10 text-indigo-400 rounded-xl">
              <Calendar className="w-5 h-5" />
            </div>
          </div>
          <div>
            <p className="text-[10px] uppercase font-mono tracking-wider text-slate-500 font-semibold">Checked Out</p>
            <p className={`text-2xl font-bold font-mono mt-1 ${isDark ? "text-indigo-400" : "text-indigo-600"}`}>{stats.borrowedBooks}</p>
          </div>
        </div>

        {/* Overdue alert books */}
        <div className={`p-5 rounded-2xl border ${isDark ? "bg-slate-950/60 border-slate-800" : "bg-white border-slate-200"} shadow-sm flex flex-col justify-between`}>
          <div className="flex items-center justify-between mb-4">
            <div className="p-2.5 bg-red-500/10 text-red-500 rounded-xl">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div>
            <p className="text-[10px] uppercase font-mono tracking-wider text-slate-500 font-semibold">Overdue Copies</p>
            <p className={`text-2xl font-bold font-mono mt-1 ${isDark ? "text-red-500" : "text-red-600"}`}>{stats.overdueBooks}</p>
          </div>
        </div>

        {/* Borrowers Total count */}
        <div className={`p-5 rounded-2xl border ${isDark ? "bg-slate-950/60 border-slate-800" : "bg-white border-slate-200"} shadow-sm flex flex-col justify-between`}>
          <div className="flex items-center justify-between mb-4">
            <div className="p-2.5 bg-amber-500/10 text-amber-500 rounded-xl">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div>
            <p className="text-[10px] uppercase font-mono tracking-wider text-slate-500 font-semibold">Borrowers</p>
            <p className={`text-2xl font-bold font-mono mt-1 ${isDark ? "text-white" : "text-slate-900"}`}>{stats.totalBorrowers}</p>
          </div>
        </div>

        {/* Categories count */}
        <div className={`p-5 rounded-2xl border ${isDark ? "bg-slate-950/60 border-slate-800" : "bg-white border-slate-200"} shadow-sm flex flex-col justify-between`}>
          <div className="flex items-center justify-between mb-4">
            <div className="p-2.5 bg-purple-500/10 text-purple-400 rounded-xl">
              <FolderHeart className="w-5 h-5" />
            </div>
          </div>
          <div>
            <p className="text-[10px] uppercase font-mono tracking-wider text-slate-500 font-semibold">Class Categories</p>
            <p className={`text-2xl font-bold font-mono mt-1 ${isDark ? "text-white" : "text-slate-900"}`}>{stats.totalCategories}</p>
          </div>
        </div>
      </div>

      {/* Recharts Analytics Grids */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart 1: Monthly Borrow trend (Area chart) */}
        <div className={`p-5 rounded-2xl border lg:col-span-2 ${isDark ? "bg-slate-950/40 border-slate-800" : "bg-white border-slate-200"} shadow-sm`}>
          <h3 className={`text-xs font-bold uppercase tracking-wider font-mono text-slate-500 mb-4`}>Monthly Borrowing Progress</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartsData.monthly} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="borrowGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="month" tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDark ? "#0f172a" : "#ffffff",
                    borderColor: isDark ? "#1e293b" : "#e2e8f0",
                    borderRadius: "8px",
                    color: isDark ? "#f1f5f9" : "#0f172a",
                    fontSize: "12px"
                  }}
                />
                <Area type="monotone" dataKey="borrowed" stroke="#6366f1" strokeWidth={2} fillOpacity={1} fill="url(#borrowGrad)" name="Books Issued" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Inventory ratio (Pie charts) */}
        <div className={`p-5 rounded-2xl border ${isDark ? "bg-slate-950/40 border-slate-800" : "bg-white border-slate-200"} shadow-sm flex flex-col justify-between`}>
          <h3 className={`text-xs font-bold uppercase tracking-wider font-mono text-slate-500 mb-2`}>Total Stock Distribution</h3>
          <div className="h-48 flex items-center justify-center relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stockPieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={75}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {stockPieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={STOCK_COLORS[index % STOCK_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute text-center">
              <p className={`text-xl font-bold font-mono ${isDark ? "text-white" : "text-slate-900"}`}>{stats.totalBooks}</p>
              <p className="text-[9px] text-slate-400 uppercase font-mono tracking-widest leading-none">Copies</p>
            </div>
          </div>
          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between text-xs font-medium">
              <span className="flex items-center space-x-2 text-slate-500">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 block" />
                <span>Available books</span>
              </span>
              <span className={`font-mono ${isDark ? "text-white" : "text-slate-900"}`}>{stats.availableBooks} items ({Math.round(stats.availableBooks / (stats.totalBooks || 1) * 100)}%)</span>
            </div>
            <div className="flex items-center justify-between text-xs font-medium">
              <span className="flex items-center space-x-2 text-slate-500">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500 block" />
                <span>Issued (loaned)</span>
              </span>
              <span className={`font-mono ${isDark ? "text-white" : "text-slate-900"}`}>{stats.borrowedBooks} items ({Math.round(stats.borrowedBooks / (stats.totalBooks || 1) * 100)}%)</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 3: Books by Category Counts */}
        <div className={`p-5 rounded-2xl border ${isDark ? "bg-slate-950/40 border-slate-800" : "bg-white border-slate-200"} shadow-sm`}>
          <h3 className={`text-xs font-bold uppercase tracking-wider font-mono text-slate-500 mb-4`}>Copies Classified By Category</h3>
          <div className="h-56">
            {chartsData.categories.length === 0 ? (
              <div className="h-full flex items-center justify-center text-slate-400 text-xs">No classification logs found.</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartsData.categories.slice(0, 6)} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 9, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? "#0f172a" : "#ffffff",
                      borderColor: isDark ? "#1e293b" : "#e2e8f0",
                      borderRadius: "8px",
                      color: isDark ? "#f1f5f9" : "#0f172a",
                      fontSize: "12px"
                    }}
                  />
                  <Bar dataKey="value" fill="#6366f1" radius={[4, 4, 0, 0]} name="Volume Size">
                    {chartsData.categories.map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Action Panel: Recent Issued Copies */}
        <div className={`p-5 rounded-2xl border ${isDark ? "bg-slate-950/40 border-slate-800" : "bg-white border-slate-200"} shadow-sm`}>
          <div className="flex items-center justify-between mb-4">
            <h3 className={`text-xs font-bold uppercase tracking-wider font-mono text-slate-500`}>Real-time Activity Feed</h3>
            <button
              onClick={() => onNavigate("borrow-return")}
              className="text-xs text-indigo-500 font-semibold hover:underline flex items-center space-x-1"
            >
              <span>Audit Board</span>
              <ArrowRight className="w-3" />
            </button>
          </div>

          <div className="space-y-3.5 max-h-56 overflow-y-auto pr-1">
            {chartsData.recent.length === 0 ? (
              <div className="text-center py-10 text-xs font-medium text-slate-400">No active leases on file.</div>
            ) : (
              chartsData.recent.map((rec: any, idx: number) => (
                <div key={rec.id || idx} className={`p-3 rounded-xl border ${isDark ? "bg-slate-900 border-slate-800" : "bg-slate-50 border-slate-200/60"} flex justify-between items-center text-xs`}>
                  <div className="space-y-0.5">
                    <p className={`font-semibold ${isDark ? "text-slate-100" : "text-slate-900"} max-w-[200px] truncate`}>{rec.bookTitle}</p>
                    <p className="text-slate-400 text-[10px]">
                      Borrower: <span className="font-semibold text-slate-500">{rec.borrowerName}</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <span className={`px-2 py-0.5 rounded text-[9px] font-mono tracking-wider uppercase font-semibold ${
                      rec.status === "RETURNED" ? "bg-emerald-500/10 text-emerald-400" :
                      rec.status === "OVERDUE" ? "bg-rose-500/10 text-rose-500" : "bg-indigo-500/10 text-indigo-400"
                    }`}>
                      {rec.status}
                    </span>
                    <p className="text-[9px] text-slate-400 font-mono mt-1">Issued: {rec.borrowDate}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
