/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Plus, Edit2, Trash2, Tag, AlertCircle } from "lucide-react";
import { apiService } from "../services/api";
import { Category, UserRole } from "../types";

export function CategoriesView({
  currentUser,
  isDark
}: {
  currentUser: { role: UserRole } | null;
  isDark: boolean;
}) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Form State
  const [isOpen, setIsOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [formErr, setFormErr] = useState<string | null>(null);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await apiService.getCategories();
      setCategories(data);
    } catch (err: any) {
      setError(err.message || "Failed to load categories catalog");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleOpenForm = (cat: Category | null = null) => {
    setFormErr(null);
    if (cat) {
      setEditingCat(cat);
      setName(cat.name);
      setDescription(cat.description);
    } else {
      setEditingCat(null);
      setName("");
      setDescription("");
    }
    setIsOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormErr(null);

    if (!name.trim()) {
      setFormErr("Category Name is required");
      return;
    }

    try {
      if (editingCat) {
        await apiService.updateCategory(editingCat.id, { name: name.trim(), description: description.trim() });
      } else {
        await apiService.addCategory({ name: name.trim(), description: description.trim() });
      }
      setIsOpen(false);
      fetchCategories();
    } catch (err: any) {
      setFormErr(err.message || "Failed to save category specifications");
    }
  };

  const handleDelete = async (id: string, catName: string) => {
    if (!window.confirm(`Are you sure you want to delete the "${catName}" category?`)) return;

    try {
      await apiService.deleteCategory(id);
      fetchCategories();
    } catch (err: any) {
      alert(err.message || "Failed to delete category");
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className={`text-xl font-bold ${isDark ? "text-white" : "text-slate-900"} tracking-tight`}>
            Subject Classification Genres
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">Control classification categories map, description layouts, and catalogs.</p>
        </div>

        {currentUser && (
          <button
            onClick={() => handleOpenForm(null)}
            className="flex items-center space-x-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            <span>Add Classification</span>
          </button>
        )}
      </div>

      {error && (
        <div className="p-4 bg-rose-50 text-rose-700 font-semibold text-xs rounded-lg border border-rose-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[...Array(3)].map((_, i) => (
            <div key={i} className={`h-36 rounded-xl animate-pulse p-4 ${isDark ? "bg-slate-900 border border-slate-800" : "bg-slate-100"}`} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map(cat => (
            <div
              key={cat.id}
              className={`p-5 rounded-2xl border ${isDark ? "bg-slate-950/50 border-slate-800 hover:bg-slate-900" : "bg-white border-slate-200/80 hover:bg-slate-50/50"} flex flex-col justify-between transition-all duration-200 shadow-sm`}
            >
              <div>
                <div className="flex items-center space-x-2.5 mb-3">
                  <div className="p-2.5 bg-indigo-500/10 text-indigo-500 rounded-xl">
                    <Tag className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className={`font-bold text-sm tracking-tight ${isDark ? "text-slate-100" : "text-slate-900"}`}>{cat.name}</h3>
                    <span className="text-[10px] font-mono font-bold text-slate-400">{cat.id}</span>
                  </div>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed max-h-20 overflow-y-auto mb-4">{cat.description || "No classification guidelines set for this category."}</p>
              </div>

              {currentUser && (
                <div className="flex justify-end space-x-2 border-t border-slate-100 dark:border-slate-800/80 pt-3">
                  <button
                    onClick={() => handleOpenForm(cat)}
                    className="text-[11px] font-semibold text-indigo-500 hover:underline flex items-center space-x-1"
                  >
                    <Edit2 className="w-3" />
                    <span>Edit</span>
                  </button>

                  {currentUser.role === UserRole.ADMIN && (
                    <button
                      onClick={() => handleDelete(cat.id, cat.name)}
                      className="text-[11px] font-semibold text-rose-500 hover:underline flex items-center space-x-1"
                    >
                      <Trash2 className="w-3" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Category Creation Form Modal */}
      {isOpen && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className={`border rounded-2xl shadow-2xl max-w-sm w-full overflow-hidden animate-in fade-in zoom-in-95 duration-200 ${isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-100 text-slate-900"}`}>
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-950">
              <h3 className="font-bold text-sm tracking-wide uppercase font-mono">
                {editingCat ? "Modify Classification Specifications" : "Create Book Genre Index"}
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

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-mono tracking-wider text-slate-500 font-semibold block">Category Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Artificial Intelligence"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className={`w-full p-2 text-xs border rounded-lg focus:outline-none focus:border-indigo-500 ${isDark ? "bg-slate-800 border-slate-700 text-white" : "bg-white border-slate-200"}`}
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-mono tracking-wider text-slate-500 font-semibold block">Description</label>
                <textarea
                  rows={3}
                  placeholder="Detail categorization directives..."
                  value={description}
                  onChange={e => setDescription(e.target.value)}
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
                  {editingCat ? "Commit Updates" : "Create Classification"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
