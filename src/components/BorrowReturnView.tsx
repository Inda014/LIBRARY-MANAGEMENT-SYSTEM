/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Receipt, Calendar, ArrowLeftRight, CheckCircle, Search, AlertCircle, RefreshCw, QrCode, DollarSign } from "lucide-react";
import { apiService } from "../services/api";
import { Book, Borrower, BorrowRecord, BorrowStatus, FineStatus } from "../types";
import { BarcodeScannerModal } from "./BarcodeQR";

export function BorrowReturnView({ isDark }: { isDark: boolean }) {
  const [records, setRecords] = useState<BorrowRecord[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [borrowers, setBorrowers] = useState<Borrower[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Search filter
  const [filterQuery, setFilterQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");

  // Transaction Forms State
  const [activeForm, setActiveForm] = useState<"borrow" | "return" | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Borrow Form payload
  const [borrowStudentId, setBorrowStudentId] = useState("");
  const [borrowBookId, setBorrowBookId] = useState("");
  const [borrowDate, setBorrowDate] = useState(new Date().toISOString().split("T")[0]);
  const [borrowDueDate, setBorrowDueDate] = useState(() => {
    const defaultDue = new Date();
    defaultDue.setDate(defaultDue.getDate() + 14); // 2 weeks default duration
    return defaultDue.toISOString().split("T")[0];
  });

  // Return Form payload
  const [returnRecordId, setReturnRecordId] = useState("");
  const [returnDate, setReturnDate] = useState(new Date().toISOString().split("T")[0]);

  // Optical Code Scanner State
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [scannerFieldTarget, setScannerFieldTarget] = useState<"student" | "book" | "returnRec" | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [recs, bks, bws] = await Promise.all([
        apiService.getBorrowRecords(),
        apiService.getBooks({ availableOnly: false }),
        apiService.getBorrowers()
      ]);
      setRecords(recs);
      setBooks(bks);
      setBorrowers(bws);
    } catch (err: any) {
      setError(err.message || "Failed to load circulation ledger.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenScanner = (target: "student" | "book" | "returnRec") => {
    setScannerFieldTarget(target);
    setIsScannerOpen(true);
  };

  const handleScanComplete = (code: string) => {
    setIsScannerOpen(false);
    if (scannerFieldTarget === "student") {
      setBorrowStudentId(code);
    } else if (scannerFieldTarget === "book") {
      setBorrowBookId(code);
    } else if (scannerFieldTarget === "returnRec") {
      setReturnRecordId(code);
    }
    setScannerFieldTarget(null);
  };

  const handleBorrowSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);

    if (!borrowStudentId.trim() || !borrowBookId.trim() || !borrowDate || !borrowDueDate) {
      setActionError("All borrow transactions components are required");
      return;
    }

    try {
      await apiService.borrowBook({
        borrowerId: borrowStudentId.trim().toUpperCase(),
        bookId: borrowBookId.trim().toUpperCase(),
        borrowDate,
        dueDate: borrowDueDate
      });
      setActiveForm(null);
      setBorrowStudentId("");
      setBorrowBookId("");
      loadData();
    } catch (err: any) {
      setActionError(err.message || "Lending system declined this borrow entry.");
    }
  };

  const handleReturnSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);

    if (!returnRecordId.trim() || !returnDate) {
      setActionError("Please determine the active loan Record ID first");
      return;
    }

    try {
      await apiService.returnBook({
        recordId: returnRecordId.trim().toUpperCase(),
        returnDate
      });
      setActiveForm(null);
      setReturnRecordId("");
      loadData();
    } catch (err: any) {
      setActionError(err.message || "Failed to commit return entry.");
    }
  };

  const handlePayFine = async (recordId: string) => {
    if (!window.confirm("Confirm the borrower has paid the late return fee in full?")) return;

    try {
      await apiService.payOverdueFine(recordId);
      loadData();
    } catch (err: any) {
      alert(err.message || "Transaction update failed");
    }
  };

  // Filter records
  const filteredRecords = records.filter(rec => {
    const matchQuery =
      rec.borrowerName.toLowerCase().includes(filterQuery.toLowerCase()) ||
      rec.borrowerId.toLowerCase().includes(filterQuery.toLowerCase()) ||
      rec.bookTitle.toLowerCase().includes(filterQuery.toLowerCase()) ||
      rec.id.toLowerCase().includes(filterQuery.toLowerCase());

    const matchStatus =
      filterStatus === "all" ||
      (filterStatus === "borrowed" && rec.status === BorrowStatus.BORROWED) ||
      (filterStatus === "returned" && rec.status === BorrowStatus.RETURNED) ||
      (filterStatus === "overdue" && rec.status === BorrowStatus.OVERDUE);

    return matchQuery && matchStatus;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className={`text-xl font-bold ${isDark ? "text-white" : "text-slate-900"} tracking-tight`}>
            Circulation Registry & Loans
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">Control dynamic bookshelf check-outs, return ledger auditing, and penalty fine remittances.</p>
        </div>

        {/* Action Toggle buttons */}
        <div className="flex space-x-2">
          <button
            onClick={() => {
              setActionError(null);
              setActiveForm(activeForm === "borrow" ? null : "borrow");
            }}
            className={`flex items-center space-x-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border shadow-sm transition ${
              activeForm === "borrow"
                ? "bg-slate-900 border-slate-900 text-white dark:bg-white dark:border-white dark:text-slate-950"
                : "bg-indigo-600 border-indigo-600 text-white hover:bg-indigo-500"
            }`}
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span>Borrow Book</span>
          </button>
          <button
            onClick={() => {
              setActionError(null);
              setActiveForm(activeForm === "return" ? null : "return");
            }}
            className={`flex items-center space-x-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border shadow-sm transition ${
              activeForm === "return"
                ? "bg-slate-900 border-slate-900 text-white dark:bg-white dark:border-white dark:text-slate-950"
                : "bg-emerald-600 border-emerald-600 text-white hover:bg-emerald-500"
            }`}
          >
            <CheckCircle className="w-3.5 h-3.5" />
            <span>Return Book</span>
          </button>
        </div>
      </div>

      {/* Transaction Entry Form Accordions */}
      {activeForm && (
        <div className={`p-5 rounded-2xl border ${activeForm === "borrow" ? "border-indigo-500/20 bg-indigo-505/5 bg-indigo-500/5" : "border-emerald-500/20 bg-emerald-500/5"} animate-in slide-in-from-top-4 duration-300`}>
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-xs uppercase font-mono tracking-wider text-slate-500 flex items-center space-x-1.5">
              <span>{activeForm === "borrow" ? "Check-Out Lending Form" : "Book Return Check-In"}</span>
            </h3>
            <button
              onClick={() => setActiveForm(null)}
              className="text-xs text-slate-400 hover:text-slate-600 font-semibold"
            >
              Close [✕]
            </button>
          </div>

          {actionError && (
            <div className="mb-4 p-3 bg-rose-50 text-rose-700 text-xs font-semibold rounded-lg border border-rose-100 flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 animate-bounce" />
              <span>{actionError}</span>
            </div>
          )}

          {activeForm === "borrow" ? (
            <form onSubmit={handleBorrowSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
              {/* Student ID input with simulated scanning block */}
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-mono tracking-wider text-slate-500 font-semibold block flex justify-between">
                  <span>Student ID *</span>
                  <button type="button" className="text-[9px] text-indigo-500 hover:underline flex items-center space-x-0.5" onClick={() => handleOpenScanner("student")}>
                    <QrCode className="w-2.5 h-2.5" />
                    <span>Scan ID</span>
                  </button>
                </label>
                <input
                  type="text"
                  required
                  placeholder="STU-5001"
                  value={borrowStudentId}
                  onChange={e => setBorrowStudentId(e.target.value.toUpperCase())}
                  className={`w-full p-2.5 text-xs border rounded-lg focus:outline-none focus:border-indigo-500 font-mono ${isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-200"}`}
                />
              </div>

              {/* Book ID input with scanning trigger block */}
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-mono tracking-wider text-slate-500 font-semibold block flex justify-between">
                  <span>Book ID *</span>
                  <button type="button" className="text-[9px] text-indigo-500 hover:underline flex items-center space-x-0.5" onClick={() => handleOpenScanner("book")}>
                    <QrCode className="w-2.5 h-2.5" />
                    <span>Scan Book</span>
                  </button>
                </label>
                <input
                  type="text"
                  required
                  placeholder="BK-1001"
                  value={borrowBookId}
                  onChange={e => setBorrowBookId(e.target.value.toUpperCase())}
                  className={`w-full p-2.5 text-xs border rounded-lg focus:outline-none focus:border-indigo-500 font-mono ${isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-200"}`}
                />
              </div>

              {/* Dates side by side */}
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-mono tracking-wider text-slate-500 font-semibold block">Lend Date *</label>
                <input
                  type="date"
                  required
                  value={borrowDate}
                  onChange={e => setBorrowDate(e.target.value)}
                  className={`w-full p-2.5 text-xs border rounded-lg focus:outline-none focus:border-indigo-500 font-mono ${isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-200"}`}
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-mono tracking-wider text-slate-500 font-semibold block">Due Date *</label>
                <input
                  type="date"
                  required
                  value={borrowDueDate}
                  onChange={e => setBorrowDueDate(e.target.value)}
                  className={`w-full p-2.5 text-xs border rounded-lg focus:outline-none focus:border-indigo-500 font-mono ${isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-200"}`}
                />
              </div>

              <div className="md:col-span-4 flex justify-end space-x-1.5 mt-2">
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs px-5 py-2.5 rounded-lg font-semibold shadow"
                >
                  Confirm Checkout
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleReturnSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
              {/* Record ID selection list */}
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-mono tracking-wider text-slate-500 font-semibold block flex justify-between">
                  <span>Borrow Record ID / Scan *</span>
                  <button type="button" className="text-[9px] text-emerald-500 hover:underline flex items-center space-x-0.5" onClick={() => handleOpenScanner("returnRec")}>
                    <QrCode className="w-2.5 h-2.5" />
                    <span>Scan barcode</span>
                  </button>
                </label>
                <input
                  type="text"
                  required
                  placeholder="BR-2001"
                  value={returnRecordId}
                  onChange={e => setReturnRecordId(e.target.value.toUpperCase())}
                  className={`w-full p-2.5 text-xs border rounded-lg focus:outline-none focus:border-emerald-500 font-mono ${isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-200"}`}
                />
              </div>

              {/* Checkin date */}
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-mono tracking-wider text-slate-500 font-semibold block">Return Date *</label>
                <div className="flex space-x-2">
                  <input
                    type="date"
                    required
                    value={returnDate}
                    onChange={e => setReturnDate(e.target.value)}
                    className={`flex-1 p-2.5 text-xs border rounded-lg focus:outline-none focus:border-emerald-500 font-mono ${isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-200"}`}
                  />
                  <button
                    type="submit"
                    className="bg-emerald-600 hover:bg-emerald-555 text-white bg-emerald-600 hover:bg-emerald-500 text-xs px-5 py-2.5 rounded-lg font-semibold shadow whitespace-nowrap"
                  >
                    Check In Asset
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Leads tracking Ledger Table */}
      <div className={`p-5 rounded-2xl border ${isDark ? "bg-slate-950/40 border-slate-800" : "bg-white border-slate-200"} shadow-sm space-y-4`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h3 className={`font-bold text-sm leading-snug tracking-tight ${isDark ? "text-slate-100" : "text-slate-900"}`}>Circulation Ledger history</h3>
          
          <div className="flex flex-wrap items-center gap-3">
            {/* Quick search */}
            <div className="relative">
              <Search className="absolute left-3 top-2 w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Filter by student, book, ID..."
                value={filterQuery}
                onChange={e => setFilterQuery(e.target.value)}
                className={`pl-8 pr-3 py-1.5 text-xs border rounded-lg focus:outline-none ${isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-slate-50 border-slate-200"}`}
              />
            </div>

            {/* Quick Status select */}
            <select
              value={filterStatus}
              onChange={e => setFilterStatus(e.target.value)}
              className={`p-1.5 border rounded-lg text-xs focus:outline-none ${isDark ? "bg-slate-900 border-slate-800 text-slate-100" : "bg-white border-slate-200 text-slate-700"}`}
            >
              <option value="all">All statuses</option>
              <option value="borrowed">Issued</option>
              <option value="returned">Checks in</option>
              <option value="overdue">Overdue Alerts</option>
            </select>
          </div>
        </div>

        {error && (
          <div className="p-3 bg-rose-50 text-rose-700 text-xs font-semibold rounded-lg border border-rose-250">
            {error}
          </div>
        )}

        {loading ? (
          <div className="space-y-3 py-10 animate-pulse">
            {[...Array(3)].map((_, i) => (
              <div key={i} className={`h-10 rounded-lg ${isDark ? "bg-slate-900" : "bg-slate-100"}`} />
            ))}
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="py-12 text-center text-slate-400 text-xs font-medium">
            No active borrow or returned entries logged.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800/80 text-slate-400 uppercase font-mono tracking-wider font-semibold text-[10px]">
                  <th className="py-3 px-4">Loan ID</th>
                  <th className="py-3 px-4">Borrower</th>
                  <th className="py-3 px-4">Book Title</th>
                  <th className="py-3 px-4">Checkout Date</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 px-4">Returned</th>
                  <th className="py-3 px-4 text-right">Fines</th>
                  <th className="py-3 px-3 text-center">Status</th>
                  <th className="py-3 px-4 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                {filteredRecords.map(rec => (
                  <tr key={rec.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/30">
                    <td className="py-3 px-4 font-mono font-bold text-slate-500">{rec.id}</td>
                    <td className="py-3 px-4">
                      <div>
                        <p className={`font-semibold ${isDark ? "text-slate-200" : "text-slate-800"}`}>{rec.borrowerName}</p>
                        <p className="text-[10px] text-slate-400 font-mono uppercase">{rec.borrowerId}</p>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-medium max-w-[180px] truncate" title={rec.bookTitle}>{rec.bookTitle}</td>
                    <td className="py-3 px-4 font-mono text-slate-500">{rec.borrowDate}</td>
                    <td className="py-3 px-4 font-mono text-slate-500">{rec.dueDate}</td>
                    <td className="py-3 px-4 font-mono text-slate-500">{rec.returnDate || <span className="text-slate-300">-</span>}</td>
                    <td className="py-3 px-4 text-right">
                      {rec.fineAmount > 0 ? (
                        <div>
                          <p className={`font-bold font-mono text-red-500`}>₦{rec.fineAmount}</p>
                          <span className={`text-[8px] px-1 rounded font-mono ${rec.fineStatus === FineStatus.PAID ? "bg-emerald-500/10 text-emerald-400" : "bg-red-500/10 text-red-500"}`}>{rec.fineStatus}</span>
                        </div>
                      ) : (
                        <span className="text-slate-300">-</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span className={`px-2 py-0.5 rounded text-[9px] font-mono tracking-wider font-semibold uppercase ${
                        rec.status === BorrowStatus.RETURNED ? "bg-emerald-500/10 text-emerald-400" :
                        rec.status === BorrowStatus.OVERDUE ? "bg-red-500/10 text-rose-500 animate-pulse" : "bg-indigo-500/10 text-indigo-400"
                      }`}>
                        {rec.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      {rec.status !== BorrowStatus.RETURNED ? (
                        <button
                          onClick={() => {
                            setReturnRecordId(rec.id);
                            setReturnDate(new Date().toISOString().split("T")[0]);
                            setActiveForm("return");
                          }}
                          className="bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-semibold px-2.5 py-1 rounded-md shadow-sm"
                        >
                          Check In
                        </button>
                      ) : rec.fineAmount > 0 && rec.fineStatus === FineStatus.UNPAID ? (
                        <button
                          onClick={() => handlePayFine(rec.id)}
                          className="bg-amber-500 hover:bg-amber-400 text-slate-950 text-[10px] font-bold px-2.5 py-1 rounded-md shadow-sm flex items-center space-x-0.5"
                        >
                          <DollarSign className="w-3 h-3" />
                          <span>Remit</span>
                        </button>
                      ) : (
                        <span className="text-slate-400 text-xs italic">Cleared</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Simulated Barcode optical scan Modal overlay */}
      {isScannerOpen && (
        <BarcodeScannerModal
          onScan={handleScanComplete}
          onClose={() => {
            setIsScannerOpen(false);
            setScannerFieldTarget(null);
          }}
        />
      )}
    </div>
  );
}
