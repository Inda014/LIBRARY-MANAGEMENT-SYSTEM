/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Download, FileText, Printer, Check, ClipboardCopy, FileSpreadsheet, Building2, Ticket, QrCode } from "lucide-react";
import { apiService } from "../services/api";
import { BorrowRecord, FineStatus } from "../types";
import { BarcodeGenerator } from "./BarcodeQR";

export function ReportsView({ isDark }: { isDark: boolean }) {
  const [records, setRecords] = useState<BorrowRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedReceipt, setSelectedReceipt] = useState<BorrowRecord | null>(null);

  const fetchRecords = async () => {
    try {
      setLoading(true);
      const data = await apiService.getBorrowRecords();
      setRecords(data);
    } catch (err) {} finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecords();
  }, []);

  const handlePrintReceipt = (rec: BorrowRecord) => {
    setSelectedReceipt(rec);
  };

  const handleTriggerPrint = () => {
    window.print();
  };

  const downloadCSV = (type: "inventory" | "borrowers" | "history" | "overdue") => {
    const url = apiService.getExportUrl(type);
    window.open(url, "_blank");
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div>
        <h2 className={`text-xl font-bold ${isDark ? "text-white" : "text-slate-900"} tracking-tight`}>
          Management Reports & Slips Dispatch
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">Produce raw Excel/CSV spreadsheets and execute printable slip dispatches.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* CSV 1: Inventory Catalog */}
        <div className={`p-5 rounded-2xl border ${isDark ? "bg-slate-950/50 border-slate-800" : "bg-white border-slate-200"} shadow-sm text-center flex flex-col justify-between space-y-4`}>
          <div className="mx-auto p-3 bg-indigo-500/10 text-indigo-500 rounded-2xl w-fit">
            <FileSpreadsheet className="w-6 h-6" />
          </div>
          <div>
            <h3 className={`font-bold text-sm tracking-tight ${isDark ? "text-slate-100" : "text-slate-900"}`}>Asset Inventory</h3>
            <p className="text-xs text-slate-500 mt-1">Export complete catalog books, ISBN details, quantity and available stock ranges.</p>
          </div>
          <button
            onClick={() => downloadCSV("inventory")}
            className="w-full bg-indigo-50 hover:bg-indigo-100 text-indigo-600 dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-indigo-400 text-xs font-semibold py-2 rounded-lg transition"
          >
            Download CSV
          </button>
        </div>

        {/* CSV 2: Borrowers registry */}
        <div className={`p-5 rounded-2xl border ${isDark ? "bg-slate-950/50 border-slate-800" : "bg-white border-slate-200"} shadow-sm text-center flex flex-col justify-between space-y-4`}>
          <div className="mx-auto p-3 bg-emerald-500/10 text-emerald-555 text-emerald-500 rounded-2xl w-fit">
            <FileSpreadsheet className="w-6 h-6" />
          </div>
          <div>
            <h3 className={`font-bold text-sm tracking-tight ${isDark ? "text-slate-100" : "text-slate-900"}`}>Borrowers Directory</h3>
            <p className="text-xs text-slate-500 mt-1">Export student records, corresponding emails, departments, contact phone lines.</p>
          </div>
          <button
            onClick={() => downloadCSV("borrowers")}
            className="w-full bg-emerald-50 hover:bg-emerald-100 text-emerald-600 dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-emerald-400 text-xs font-semibold py-2 rounded-lg transition"
          >
            Download CSV
          </button>
        </div>

        {/* CSV 3: Borrow ledger */}
        <div className={`p-5 rounded-2xl border ${isDark ? "bg-slate-950/50 border-slate-800" : "bg-white border-slate-200"} shadow-sm text-center flex flex-col justify-between space-y-4`}>
          <div className="mx-auto p-3 bg-amber-500/10 text-amber-500 rounded-2xl w-fit">
            <FileSpreadsheet className="w-6 h-6" />
          </div>
          <div>
            <h3 className={`font-bold text-sm tracking-tight ${isDark ? "text-slate-100" : "text-slate-900"}`}>Lending Ledger</h3>
            <p className="text-xs text-slate-500 mt-1">Export full checkout-checkin history records, overdue dates, penalty statuses.</p>
          </div>
          <button
            onClick={() => downloadCSV("history")}
            className="w-full bg-amber-50 hover:bg-amber-100 text-amber-600 dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-amber-400 text-xs font-semibold py-2 rounded-lg transition"
          >
            Download CSV
          </button>
        </div>

        {/* CSV 4: Overdue Fines Report */}
        <div className={`p-5 rounded-2xl border ${isDark ? "bg-slate-950/50 border-slate-800" : "bg-white border-slate-200"} shadow-sm text-center flex flex-col justify-between space-y-4`}>
          <div className="mx-auto p-3 bg-rose-500/10 text-rose-500 rounded-2xl w-fit">
            <FileSpreadsheet className="w-6 h-6" />
          </div>
          <div>
            <h3 className={`font-bold text-sm tracking-tight ${isDark ? "text-slate-100" : "text-slate-900"}`}>Overdue Penalties</h3>
            <p className="text-xs text-slate-500 mt-1">Export listings of unremitted overdue fines categorized by late borrower students names.</p>
          </div>
          <button
            onClick={() => downloadCSV("overdue")}
            className="w-full bg-rose-55 hover:bg-rose-100 bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-rose-400 text-xs font-semibold py-2 rounded-lg transition"
          >
            Download CSV
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Loan select panel */}
        <div className={`p-5 rounded-2xl border ${isDark ? "bg-slate-950/40 border-slate-800" : "bg-white border-slate-200"} shadow-sm space-y-4`}>
          <h3 className={`font-bold text-sm tracking-tight ${isDark ? "text-slate-100" : "text-slate-900"}`}>Dispatched Loan Receivers</h3>
          <p className="text-xs text-slate-400">Select any transaction below to render and print a digital dispatch slip.</p>

          <div className="space-y-2.5 max-h-[350px] overflow-y-auto pr-1">
            {records.length === 0 ? (
              <p className="text-center py-10 text-xs text-slate-400 font-medium">No check-out records available.</p>
            ) : (
              records.map(rec => (
                <div
                  key={rec.id}
                  onClick={() => handlePrintReceipt(rec)}
                  className={`p-3 rounded-xl border cursor-pointer hover:border-indigo-400 flex items-center justify-between text-xs transition ${
                    selectedReceipt?.id === rec.id
                      ? "bg-indigo-50/40 border-indigo-500 dark:bg-indigo-950/15"
                      : isDark ? "bg-slate-900 border-slate-800" : "bg-slate-50 border-slate-200/70"
                  }`}
                >
                  <div>
                    <h4 className={`font-bold ${isDark ? "text-slate-200" : "text-slate-900"} truncate max-w-[200px]`}>{rec.bookTitle}</h4>
                    <p className="text-slate-444 text-slate-400 text-[10px] mt-0.5">
                      Borrower ID: <span className="font-mono font-bold text-slate-500">{rec.borrowerId}</span>
                    </p>
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] bg-slate-200/60 dark:bg-slate-800 px-2 py-0.5 rounded font-mono font-bold text-slate-500">{rec.id}</span>
                    <p className="text-[9px] text-slate-400 mt-1">Due {rec.dueDate}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Dynamic Printable Slip Rendering column */}
        <div id="receipt-print-wrapper" className={`p-5 rounded-2xl border flex flex-col justify-between ${isDark ? "bg-slate-950/40 border-slate-800" : "bg-slate-50 border-slate-200/80"} shadow-sm min-h-[400px]`}>
          {selectedReceipt ? (
            <div className="flex flex-col justify-between h-full space-y-6">
              {/* Slip layout body */}
              <div id="printable-receipt-card" className="bg-white border rounded-xl p-6 text-slate-950 shadow-md font-sans border-slate-200 relative">
                {/* Print Headers */}
                <div className="flex justify-between items-start border-b border-dashed border-slate-300 pb-4 mb-4">
                  <div className="flex items-center space-x-2">
                    <Building2 className="w-5 h-5 text-indigo-600" />
                    <div>
                      <h4 className="font-bold text-xs uppercase tracking-wide text-slate-900">METROPOLIS GENERAL LIBRARY</h4>
                      <p className="text-[8px] text-slate-500 leading-none">University Lane, Lagos, Nigeria</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[8px] font-mono font-bold bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded uppercase tracking-wider block w-fit ml-auto">Official Slip</span>
                    <p className="text-[8px] font-mono text-slate-500 mt-1">{new Date().toDateString()}</p>
                  </div>
                </div>

                {/* Slip statistics */}
                <div className="space-y-3 font-mono text-[10px] text-slate-600">
                  <div className="flex justify-between">
                    <span>TRANSACTION NO:</span>
                    <span className="font-bold text-slate-900">{selectedReceipt.id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>BORROWER STUDENT:</span>
                    <span className="font-bold text-slate-800 uppercase">{selectedReceipt.borrowerName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>STUDENT CARD ID:</span>
                    <span className="font-bold text-slate-800">{selectedReceipt.borrowerId}</span>
                  </div>
                  
                  <div className="border-t border-dashed border-slate-200 pt-2.5 mt-2.5">
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Asset borrowed:</span>
                    <p className="text-xs font-sans font-bold text-slate-900 leading-tight">{selectedReceipt.bookTitle}</p>
                    <p className="text-[8px] text-slate-500 mt-1">Book Identity Ref: {selectedReceipt.bookId}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-4 border-t border-dashed border-slate-200 pt-2.5 mt-2.5 text-[9px]">
                    <div>
                      <span className="text-slate-400 block font-bold">LEND DATE</span>
                      <span className="font-bold text-slate-900">{selectedReceipt.borrowDate}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block font-bold">RETURN CONDITION DUE</span>
                      <span className="font-bold text-red-500">{selectedReceipt.dueDate}</span>
                    </div>
                  </div>

                  {selectedReceipt.returnDate && (
                    <div className="flex justify-between border-t border-dashed border-slate-200 pt-2.5 mt-2.5">
                      <span>CHECK IN DATE:</span>
                      <span className="font-bold text-emerald-600">{selectedReceipt.returnDate}</span>
                    </div>
                  )}

                  {selectedReceipt.fineAmount > 0 && (
                    <div className="flex justify-between border-t border-dashed border-slate-200 pt-2.5 mt-2.5">
                      <span>OVERDUE PENALTIES:</span>
                      <span className="font-bold text-rose-500">₦{selectedReceipt.fineAmount} ({selectedReceipt.fineStatus})</span>
                    </div>
                  )}
                </div>

                {/* Print QR / barcode for simulated verification */}
                <div className="border-t border-dashed border-slate-300 pt-4 mt-4 flex justify-between items-center bg-slate-50 -mx-6 -mb-6 p-4 rounded-b-xl border-dashed">
                  <BarcodeGenerator value={selectedReceipt.id} />
                  <div className="text-right text-[8px] text-slate-400 max-w-[140px] leading-tight flex flex-col items-end">
                    <p className="font-semibold text-slate-500">Terms: Return default fines accrue at ₦100 per day past threshold date.</p>
                    <p className="mt-1 font-mono">{selectedReceipt.bookId.slice(0, 6)}-{selectedReceipt.id}</p>
                  </div>
                </div>
              </div>

              {/* Utility operations bar */}
              <div className="flex space-x-2">
                <button
                  onClick={handleTriggerPrint}
                  className="flex-1 bg-indigo-600 hover:bg-indigo-555 text-white bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold py-2.5 rounded-lg flex items-center justify-center space-x-1.5 shadow"
                >
                  <Printer className="w-4 h-4" />
                  <span>Execute Slip Print</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center p-8 space-y-3 py-16">
              <Ticket className="w-10 h-10 text-slate-300" />
              <p className="text-xs text-slate-400 font-medium">No check-out dispatch slip selected.</p>
              <p className="text-[11px] text-slate-400/80 leading-relaxed max-w-[200px]">Click on any left dispatched record to compile its official PDF-printable slip receipt.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
