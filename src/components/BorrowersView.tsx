/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { UserPlus, Search, Edit2, Trash2, Mail, Phone, MapPin, UserCheck, AlertCircle, BookCheck } from "lucide-react";
import { apiService } from "../services/api";
import { Borrower, UserRole } from "../types";

export function BorrowersView({
  currentUser,
  isDark
}: {
  currentUser: { role: UserRole } | null;
  isDark: boolean;
}) {
  const [borrowers, setBorrowers] = useState<Borrower[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  // Modal / Form state
  const [isOpen, setIsOpen] = useState(false);
  const [editingBorrower, setEditingBorrower] = useState<Borrower | null>(null);
  const [formErr, setFormErr] = useState<string | null>(null);

  // Form Fields
  const [studentId, setStudentId] = useState("");
  const [name, setName] = useState("");
  const [department, setDepartment] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");

  const fetchBorrowers = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await apiService.getBorrowers(searchQuery);
      setBorrowers(data);
    } catch (err: any) {
      setError(err.message || "Failed to load borrowers timeline.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBorrowers();
  }, [searchQuery]);

  const handleOpenForm = (borrower: Borrower | null = null) => {
    setFormErr(null);
    if (borrower) {
      setEditingBorrower(borrower);
      setStudentId(borrower.id);
      setName(borrower.name);
      setDepartment(borrower.department);
      setEmail(borrower.email);
      setPhone(borrower.phone);
      setAddress(borrower.address);
    } else {
      setEditingBorrower(null);
      setStudentId("");
      setName("");
      setDepartment("");
      setEmail("");
      setPhone("");
      setAddress("");
    }
    setIsOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormErr(null);

    // Dynamic checks
    if (!studentId.trim() || !name.trim() || !department || !email.trim() || !phone.trim()) {
      setFormErr("Please complete all required fields (*)");
      return;
    }

    // Email validation
    const emailReg = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailReg.test(email.toLowerCase().trim())) {
      setFormErr("Please enter a valid academic/personal email address");
      return;
    }

    // Phone validation
    if (phone.trim().length < 8) {
      setFormErr("Phone numbers must be at least 8 digits in length");
      return;
    }

    const payload: Borrower = {
      id: studentId.toUpperCase().trim(),
      name: name.trim(),
      department: department.trim(),
      email: email.toLowerCase().trim(),
      phone: phone.trim(),
      address: address.trim() || "No address listed"
    };

    try {
      if (editingBorrower) {
        await apiService.updateBorrower(editingBorrower.id, payload);
      } else {
        await apiService.addBorrower(payload);
      }
      setIsOpen(false);
      fetchBorrowers();
    } catch (err: any) {
      setFormErr(err.message || "Failed to commit borrower specifications.");
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete "${name}" from the borrower directory?`)) return;

    try {
      await apiService.deleteBorrower(id);
      fetchBorrowers();
    } catch (err: any) {
      alert(err.message || "Failed to remove borrower profile");
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className={`text-xl font-bold ${isDark ? "text-white" : "text-slate-900"} tracking-tight`}>
            Borrowers Directory
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 font-medium">Verify unique Student IDs, departments, emails, and address lines.</p>
        </div>

        {currentUser && (
          <button
            onClick={() => handleOpenForm(null)}
            className="flex items-center space-x-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm transition"
          >
            <UserPlus className="w-4 h-4" />
            <span>Register Borrower</span>
          </button>
        )}
      </div>

      {/* Advanced search container */}
      <div className={`p-4 rounded-xl border ${isDark ? "bg-slate-950/40 border-slate-800" : "bg-white border-slate-200"} flex items-center shadow-sm`}>
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search borrower by Student Name, ID, Department, or Email..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className={`w-full pl-10 pr-4 py-2 text-xs border rounded-lg focus:outline-none focus:border-indigo-500 ${isDark ? "bg-slate-900 border-slate-800 text-white placeholder-slate-500" : "bg-slate-50 border-slate-200 text-slate-800"}`}
          />
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 text-rose-700 font-semibold text-xs rounded-lg border border-rose-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(3)].map((_, i) => (
            <div key={i} className={`h-40 rounded-xl animate-pulse ${isDark ? "bg-slate-900" : "bg-slate-100"}`} />
          ))}
        </div>
      ) : borrowers.length === 0 ? (
        <div className={`py-16 text-center border rounded-2xl border-dashed ${isDark ? "border-slate-800" : "border-slate-200 bg-slate-50/50"}`}>
          <BookCheck className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-500">No active borrower records matching filters</p>
          <p className="text-xs text-slate-400 mt-1">Check Student ID string or register a new profile.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {borrowers.map(b => (
            <div
              key={b.id}
              className={`p-5 rounded-2xl border ${isDark ? "bg-slate-950/50 border-slate-800 hover:bg-slate-900" : "bg-white border-slate-200/80 hover:bg-slate-50/50"} flex flex-col justify-between transition-all duration-200 shadow-sm`}
            >
              <div className="space-y-3.5">
                <div className="flex items-center space-x-3">
                  <div className="p-3 bg-indigo-500/10 text-indigo-500 rounded-2xl">
                    <UserCheck className="w-5 h-5 flex-shrink-0" />
                  </div>
                  <div>
                    <h3 className={`font-bold text-sm leading-snug tracking-tight ${isDark ? "text-slate-100" : "text-slate-900"}`}>{b.name}</h3>
                    <span className="text-[9px] font-mono font-bold text-slate-400 border border-slate-200/50 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-1.5 py-0.5 rounded uppercase">{b.id}</span>
                  </div>
                </div>

                <div className="space-y-1.5 border-t border-slate-100 dark:border-slate-800/85 pt-3.5 text-xs text-slate-500 font-medium">
                  <p className="flex items-center space-x-2">
                    <span className="text-[10px] font-semibold text-slate-400 font-mono uppercase w-14">Dept:</span>
                    <span className={`text-slate-600 dark:text-slate-300`}>{b.department}</span>
                  </p>
                  <p className="flex items-center space-x-2">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    <span className="truncate">{b.email}</span>
                  </p>
                  <p className="flex items-center space-x-2">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    <span>{b.phone}</span>
                  </p>
                  <p className="flex items-start space-x-2">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0 mt-0.5" />
                    <span className="truncate leading-tight">{b.address}</span>
                  </p>
                </div>
              </div>

              {currentUser && (
                <div className="flex justify-end space-x-2.5 border-t border-slate-100 dark:border-slate-800/80 pt-3.5 mt-3.5">
                  <button
                    onClick={() => handleOpenForm(b)}
                    className="text-[11px] font-semibold text-indigo-500 hover:underline flex items-center space-x-1"
                  >
                    <Edit2 className="w-3" />
                    <span>Update</span>
                  </button>

                  {currentUser.role === UserRole.ADMIN && (
                    <button
                      onClick={() => handleDelete(b.id, b.name)}
                      className="text-[11px] font-semibold text-rose-500 hover:underline flex items-center space-x-1"
                    >
                      <Trash2 className="w-3" />
                      <span>Unlink</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Borrower Registration Modal Dialog */}
      {isOpen && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className={`border rounded-2xl shadow-2xl max-w-md w-full overflow-hidden animate-in fade-in zoom-in-95 duration-200 ${isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-100 text-slate-900"}`}>
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-950">
              <h3 className="font-bold text-sm tracking-wide uppercase font-mono">
                {editingBorrower ? "Update Borrower Profile" : "Register Student Directory"}
              </h3>
              <button onClick={() => setIsOpen(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-4">
              {formErr && (
                <div className="p-3 bg-rose-50 text-rose-700 font-semibold text-xs rounded-lg border border-rose-100 flex items-center space-x-1.5 animate-bounce">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{formErr}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Student ID */}
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-mono tracking-wider text-slate-500 font-semibold block">Student ID / Unique *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. STU-5020"
                    value={studentId}
                    disabled={!!editingBorrower}
                    onChange={e => setStudentId(e.target.value)}
                    className={`w-full p-2 text-xs border rounded-lg focus:outline-none focus:border-indigo-500 disabled:opacity-50 ${isDark ? "bg-slate-800 border-slate-700 text-white" : "bg-white border-slate-200"}`}
                  />
                </div>
                {/* Full Name */}
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-mono tracking-wider text-slate-500 font-semibold block">Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="Abubakar Aminu"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    className={`w-full p-2 text-xs border rounded-lg focus:outline-none focus:border-indigo-500 ${isDark ? "bg-slate-800 border-slate-700 text-white" : "bg-white border-slate-200"}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Department */}
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-mono tracking-wider text-slate-500 font-semibold block">Department *</label>
                  <input
                    type="text"
                    required
                    placeholder="Computer Science"
                    value={department}
                    onChange={e => setDepartment(e.target.value)}
                    className={`w-full p-2 text-xs border rounded-lg focus:outline-none focus:border-indigo-500 ${isDark ? "bg-slate-800 border-slate-700 text-white" : "bg-white border-slate-200"}`}
                  />
                </div>
                {/* Phone */}
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-mono tracking-wider text-slate-500 font-semibold block">Phone Number *</label>
                  <input
                    type="text"
                    required
                    placeholder="+2348012345678"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    className={`w-full p-2 text-xs border rounded-lg focus:outline-none focus:border-indigo-500 ${isDark ? "bg-slate-800 border-slate-700 text-white" : "bg-white border-slate-200"}`}
                  />
                </div>
              </div>

              {/* Email */}
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-mono tracking-wider text-slate-500 font-semibold block">Email Address *</label>
                <input
                  type="email"
                  required
                  placeholder="student@university.edu"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className={`w-full p-2 text-xs border rounded-lg focus:outline-none focus:border-indigo-500 ${isDark ? "bg-slate-800 border-slate-700 text-white" : "bg-white border-slate-200"}`}
                />
              </div>

              {/* Address */}
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-mono tracking-wider text-slate-500 font-semibold block">Residence Address</label>
                <textarea
                  rows={2}
                  placeholder="Insert address lines..."
                  value={address}
                  onChange={e => setAddress(e.target.value)}
                  className={`w-full p-2 text-xs border rounded-lg focus:outline-none focus:border-indigo-500 ${isDark ? "bg-slate-800 border-slate-700 text-white" : "bg-white border-slate-200"}`}
                />
              </div>

              <div className="flex justify-end space-x-2.5 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className={`px-4 py-1.5 text-xs font-semibold rounded-lg border ${isDark ? "border-slate-800 text-slate-300 hover:bg-slate-800" : "border-slate-200 bg-white hover:bg-slate-50 text-slate-700"}`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white shadow"
                >
                  {editingBorrower ? "Commit Updates" : "Register Borrower"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
