/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import {
  LayoutDashboard,
  BookOpen,
  Tags,
  Users,
  Shuffle,
  FileBarChart,
  History,
  LogOut,
  Sun,
  Moon,
  Menu,
  X,
  User,
  ShieldAlert,
  Loader,
  HelpCircle,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

// API & types references
import { apiService } from "./services/api";
import { UserRole } from "./types";

// Import modular pages
import { AuthView } from "./components/AuthView";
import { DashboardView } from "./components/DashboardView";
import { BooksView } from "./components/BooksView";
import { CategoriesView } from "./components/CategoriesView";
import { BorrowersView } from "./components/BorrowersView";
import { BorrowReturnView } from "./components/BorrowReturnView";
import { ReportsView } from "./components/ReportsView";
import { LogsView } from "./components/LogsView";

export default function App() {
  const [token, setToken] = useState<string | null>(apiService.getToken());
  const [currentUser, setCurrentUser] = useState<any | null>(null);
  const [currentTab, setCurrentTab] = useState<string>("dashboard");

  // Global responsive states
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [globalLoading, setGlobalLoading] = useState(true);

  const restoreSession = async () => {
    if (!token) {
      setGlobalLoading(false);
      return;
    }

    try {
      setGlobalLoading(true);
      const user = await apiService.getCurrentUser();
      setCurrentUser(user);
    } catch (err) {
      console.warn("Session restore failed, logging out:", err);
      handleLogout();
    } finally {
      setGlobalLoading(false);
    }
  };

  useEffect(() => {
    restoreSession();
  }, [token]);

  const handleAuthSuccess = (newToken: string, user: any) => {
    setToken(newToken);
    setCurrentUser(user);
    setCurrentTab("dashboard");
  };

  const handleLogout = () => {
    apiService.clearToken();
    setToken(null);
    setCurrentUser(null);
  };

  const toggleTheme = () => {
    setIsDark(!isDark);
  };

  if (globalLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center space-y-4">
        <Loader className="w-8 h-8 text-indigo-500 animate-spin" />
        <p className="text-xs font-mono font-bold tracking-widest text-slate-500">RESTING OPERATOR SESSION...</p>
      </div>
    );
  }

  // Require login if not authenticated
  if (!token || !currentUser) {
    return <AuthView onAuthSuccess={handleAuthSuccess} isDark={isDark} />;
  }

  // Sidebar item mapping
  const navItems = [
    { id: "dashboard", label: "Overview Intelligence", icon: LayoutDashboard },
    { id: "books", label: "Book Catalogues", icon: BookOpen },
    { id: "categories", label: "Categorization Genres", icon: Tags },
    { id: "borrowers", label: "Students Registry", icon: Users },
    { id: "borrow-return", label: "Circulation Desks", icon: Shuffle },
    { id: "reports", label: "Reports & Slips", icon: FileBarChart },
    { id: "logs", label: "Audits timeline", icon: History },
  ];

  return (
    <div className={`min-h-screen flex ${isDark ? "bg-slate-950 text-slate-100" : "bg-slate-50 text-slate-900"} font-sans transition-colors duration-200`}>
      
      {/* 1. SIDEBAR COLUMN */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-40 w-64 border-r transition-transform -translate-x-full md:translate-x-0 bg-slate-900 border-slate-800 text-slate-300 ${
          sidebarOpen ? "translate-x-0" : ""
        }`}
      >
        <div className="h-full flex flex-col justify-between p-5 space-y-8">
          
          <div className="space-y-6">
            {/* Logo branding */}
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <div className="p-2.5 bg-indigo-600 text-white rounded-xl shadow-md">
                  <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 25, ease: "linear" }}>
                    <Shuffle className="w-4 h-4" />
                  </motion.div>
                </div>
                <div>
                  <h3 className="font-extrabold text-[12px] tracking-widest font-mono uppercase bg-clip-text text-transparent bg-gradient-to-r from-indigo-500 to-indigo-400">METROPOLIS</h3>
                  <span className="text-[10px] text-slate-400 font-mono tracking-widest font-bold">LMS SUITE v1.0</span>
                </div>
              </div>
              
              {/* Close button on panels tablet/phone */}
              <button
                onClick={() => setSidebarOpen(false)}
                className="p-1 rounded-lg md:hidden hover:bg-slate-800 text-slate-450"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Navigation links list */}
            <nav className="space-y-1.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = currentTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setCurrentTab(item.id);
                      setSidebarOpen(false);
                    }}
                    className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold tracking-wide transition-all ${
                      isActive
                        ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/10"
                        : "text-slate-400 hover:bg-slate-800 hover:text-white"
                    }`}
                  >
                    <Icon className="w-4 h-4 flex-shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Connected User Profile block */}
          <div className="p-4 rounded-2xl border bg-slate-950/60 border-slate-800 space-y-3">
            <div className="flex items-center space-x-2.5 text-xs">
              <div className="w-7 h-7 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
                <User className="w-4 h-4" />
              </div>
              <div className="truncate max-w-[140px]">
                <p className="font-semibold text-slate-200">{currentUser.name}</p>
                <span className="text-[9px] font-mono bg-slate-800 text-slate-400 px-1 rounded font-bold uppercase tracking-wider">{currentUser.role}</span>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="w-full bg-rose-950/20 hover:bg-rose-950/40 text-rose-400 text-[11px] font-bold py-2 rounded-xl border border-transparent transition flex items-center justify-center space-x-2"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Unclasp Session</span>
            </button>
          </div>

        </div>
      </aside>

      {/* 2. MAIN COLUMN CONTENT */}
      <div className="flex-1 flex flex-col md:pl-64 min-h-screen">
        
        {/* Dynamic header navbar bar */}
        <header className={`sticky top-0 z-30 h-16 border-b flex items-center justify-between px-6 backdrop-blur-md ${
          isDark ? "bg-slate-950/75 border-slate-900 text-white" : "bg-white/80 border-slate-100 text-slate-800"
        }`}>
          {/* Quick Menu trigger (on mobile) */}
          <div className="flex items-center space-x-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="p-1.5 rounded-lg md:hidden hover:bg-slate-100 dark:hover:bg-slate-900 text-slate-500"
            >
              <Menu className="w-5 h-5" />
            </button>
            
            <h1 className="text-sm font-bold uppercase tracking-wider font-mono text-slate-400">
              {currentTab === "dashboard" && "Overview Intelligence"}
              {currentTab === "books" && "Books catalogued directory"}
              {currentTab === "categories" && "Subject genres classifier"}
              {currentTab === "borrowers" && "Student lists directory"}
              {currentTab === "borrow-return" && "Circulation lend checkins"}
              {currentTab === "reports" && "File spreadsheets download"}
              {currentTab === "logs" && "Chronological system timeline"}
            </h1>
          </div>

          <div className="flex items-center space-x-3.5">
            {/* Theme switcher */}
            <button
              onClick={toggleTheme}
              className={`p-2 rounded-xl transition border text-slate-400 hover:text-indigo-500 ${isDark ? "bg-slate-900 border-slate-800" : "bg-slate-50 border-slate-200"}`}
              title="Toggle application look"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Quick user details marker */}
            <span className="hidden sm:inline-block font-mono text-[10px] text-slate-400 border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 px-2 py-1 rounded">
              LMS OPERATOR CODE: {currentUser.id}
            </span>
          </div>
        </header>

        {/* Modular view rendering area */}
        <main className="flex-1 p-6 md:p-8 space-y-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentTab}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.15 }}
              className="min-h-[75vh]"
            >
              {currentTab === "dashboard" && <DashboardView onNavigate={(tab) => setCurrentTab(tab)} isDark={isDark} />}
              {currentTab === "books" && <BooksView currentUser={currentUser} isDark={isDark} />}
              {currentTab === "categories" && <CategoriesView currentUser={currentUser} isDark={isDark} />}
              {currentTab === "borrowers" && <BorrowersView currentUser={currentUser} isDark={isDark} />}
              {currentTab === "borrow-return" && <BorrowReturnView isDark={isDark} />}
              {currentTab === "reports" && <ReportsView isDark={isDark} />}
              {currentTab === "logs" && <LogsView isDark={isDark} />}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Global branding details footer */}
        <footer className={`py-5 px-8 text-center text-[10px] font-mono border-t ${
          isDark ? "bg-slate-950/20 border-slate-900 text-slate-500" : "bg-slate-50 border-slate-100 text-slate-400"
        }`}>
          © 2026 METROPOLIS LMS SUITE. ALL SYSTEMS STABILIZED • DATA STORAGE PERSISTENT
        </footer>

      </div>
    </div>
  );
}
