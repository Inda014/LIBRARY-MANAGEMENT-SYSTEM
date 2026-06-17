/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { PlusCircle, Edit3, Trash2, Search, SlidersHorizontal, BookOpen, Star, AlertCircle, X, Image as ImageIcon, QrCode } from "lucide-react";
import { apiService } from "../services/api";
import { Book, Category, UserRole } from "../types";
import { BarcodeGenerator, QRCodeGenerator } from "./BarcodeQR";

export function BooksView({
  currentUser,
  isDark
}: {
  currentUser: { name: string; role: UserRole } | null;
  isDark: boolean;
}) {
  const [books, setBooks] = useState<Book[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);

  // Search & Filters state
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [availableOnly, setAvailableOnly] = useState(false);

  // Modal / Form state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Form Fields
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [isbn, setIsbn] = useState("");
  const [category, setCategory] = useState("");
  const [publisher, setPublisher] = useState("");
  const [publicationYear, setPublicationYear] = useState<number>(new Date().getFullYear());
  const [quantity, setQuantity] = useState<number>(1);
  const [description, setDescription] = useState("");
  const [coverUrl, setCoverUrl] = useState("");

  // Detailed Modal state
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState("");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  const loadBooks = async () => {
    try {
      setLoading(true);
      setApiError(null);
      const data = await apiService.getBooks({
        query: searchQuery,
        category: selectedCategory,
        availableOnly
      });
      setBooks(data);
    } catch (err: any) {
      setApiError(err.message || "Failed to load books catalog.");
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      const cats = await apiService.getCategories();
      setCategories(cats);
    } catch (err) {}
  };

  useEffect(() => {
    loadBooks();
    loadCategories();
  }, [searchQuery, selectedCategory, availableOnly]);

  const handleOpenForm = (book: Book | null = null) => {
    setFormError(null);
    if (book) {
      setEditingBook(book);
      setTitle(book.title);
      setAuthor(book.author);
      setIsbn(book.isbn);
      setCategory(book.category);
      setPublisher(book.publisher);
      setPublicationYear(book.publicationYear);
      setQuantity(book.quantity);
      setDescription(book.description);
      setCoverUrl(book.coverUrl);
    } else {
      setEditingBook(null);
      setTitle("");
      setAuthor("");
      setIsbn("");
      setCategory(categories[0]?.name || "");
      setPublisher("");
      setPublicationYear(new Date().getFullYear());
      setQuantity(1);
      setDescription("");
      setCoverUrl("");
    }
    setIsFormOpen(true);
  };

  const handleSaveBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    // Form inputs validations
    if (!title.trim() || !author.trim() || !isbn.trim() || !category) {
      setFormError("Please fill out all required fields marked with *");
      return;
    }

    if (quantity < 0) {
      setFormError("Total quantity cannot be a negative value");
      return;
    }

    const payload = {
      title: title.trim(),
      author: author.trim(),
      isbn: isbn.trim(),
      category,
      publisher: publisher.trim() || "Independent Publisher",
      publicationYear: Number(publicationYear),
      quantity: Number(quantity),
      availableStock: Number(quantity),
      description: description.trim() || "No detailed summary available.",
      coverUrl: coverUrl.trim() || "https://images.unsplash.com/photo-1543002588-bfa74002ed7e?auto=format&fit=crop&q=80&w=400"
    };

    try {
      if (editingBook) {
        await apiService.updateBook(editingBook.id, payload);
      } else {
        await apiService.addBook(payload);
      }
      setIsFormOpen(false);
      loadBooks();
    } catch (err: any) {
      setFormError(err.message || "Failed to save book parameters.");
    }
  };

  const handleDeleteBook = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to permanently delete "${name}" from the collection?`)) {
      return;
    }

    try {
      await apiService.deleteBook(id);
      loadBooks();
    } catch (err: any) {
      alert(err.message || "Failed to delete the Book");
    }
  };

  const handlePostReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBook) return;

    try {
      const updated = await apiService.addBookReview(selectedBook.id, reviewRating, reviewComment.trim());
      setSelectedBook(updated);
      setReviewComment("");
      // Update local book details inside array
      setBooks(prev => prev.map(b => (b.id === updated.id ? updated : b)));
    } catch (err: any) {
      alert(err.message || "Failed to record your book review.");
    }
  };

  // Pagination Calculations
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentBooks = books.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(books.length / itemsPerPage);

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Title / Action bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className={`text-xl font-bold ${isDark ? "text-white" : "text-slate-900"} tracking-tight`}>
            Book Directory
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">Explore standard ISBNs, edit inventory items, and scan metadata catalogs.</p>
        </div>
        
        {currentUser && (
          <button
            onClick={() => handleOpenForm(null)}
            className="flex items-center space-x-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-505 text-white bg-indigo-600 hover:bg-indigo-500 shadow-sm transition"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Add New Book</span>
          </button>
        )}
      </div>

      {/* Advanced Filter Hub */}
      <div className={`p-4 rounded-xl border ${isDark ? "bg-slate-950/40 border-slate-800" : "bg-white border-slate-200"} flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm`}>
        <div className="flex-1 relative">
          <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by Title, Author, ISBN, or Publisher..."
            value={searchQuery}
            onChange={e => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            className={`w-full pl-10 pr-4 py-2 text-xs border rounded-lg focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition ${isDark ? "bg-slate-900 border-slate-800 text-white placeholder-slate-500" : "bg-slate-50 border-slate-200 text-slate-800"}`}
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center space-x-2">
            <span className={`text-[11px] font-mono uppercase tracking-wide font-semibold text-slate-400`}>CATALOGS</span>
            <select
              value={selectedCategory}
              onChange={e => {
                setSelectedCategory(e.target.value);
                setCurrentPage(1);
              }}
              className={`p-2 border rounded-lg text-xs focus:outline-none focus:border-indigo-500 ${isDark ? "bg-slate-900 border-slate-800 text-slate-100" : "bg-white border-slate-200 text-slate-700"}`}
            >
              <option value="all">All Genres</option>
              {categories.map(cat => (
                <option key={cat.id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <label className="flex items-center space-x-2 text-xs font-semibold text-slate-500 select-none cursor-pointer">
            <input
              type="checkbox"
              checked={availableOnly}
              onChange={e => {
                setAvailableOnly(e.target.checked);
                setCurrentPage(1);
              }}
              className="rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 w-4 h-4"
            />
            <span>In Stock Only</span>
          </label>
        </div>
      </div>

      {apiError && (
        <div className="p-4 bg-rose-50 text-rose-700 font-medium text-xs rounded-lg border border-rose-200">
          {apiError}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className={`h-80 rounded-2xl border p-4 animate-pulse space-y-4 ${isDark ? "bg-slate-950/20 border-slate-800" : "bg-slate-100/50 border-slate-200/50"}`}>
              <div className="h-44 bg-slate-300 dark:bg-slate-800 rounded-xl w-full" />
              <div className="h-4 bg-slate-300 dark:bg-slate-800 rounded w-2/3" />
              <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-1/2" />
            </div>
          ))}
        </div>
      ) : books.length === 0 ? (
        <div className={`py-16 text-center border rounded-2xl border-dashed ${isDark ? "border-slate-800" : "border-slate-200 bg-slate-50/50"}`}>
          <BookOpen className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-500">No books catalogued yet</p>
          <p className="text-xs text-slate-400 mt-1">Try toggling filter criteria or registers!</p>
        </div>
      ) : (
        <>
          {/* Bento-style Cards layout */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {currentBooks.map(book => (
              <div
                key={book.id}
                className={`group rounded-2xl border ${isDark ? "bg-slate-950/50 border-slate-800/80 hover:bg-slate-900" : "bg-white border-slate-200/80 hover:scale-[1.01]"} p-4 flex flex-col justify-between transition-all duration-200 shadow-sm`}
              >
                {/* Book cover area */}
                <div className="relative mb-3.5 aspect-[3/4] rounded-xl overflow-hidden bg-slate-100 flex items-center justify-center border border-slate-100 dark:border-slate-800 cursor-pointer" onClick={() => setSelectedBook(book)}>
                  {book.coverUrl ? (
                    <img
                      src={book.coverUrl}
                      alt={book.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <ImageIcon className="w-8 h-8 text-slate-300" />
                  )}
                  {/* Category Float Tag */}
                  <span className="absolute top-2.5 left-2.5 bg-slate-900/85 backdrop-blur-md text-white text-[9px] font-mono uppercase tracking-widest px-2 py-0.5 rounded font-semibold">
                    {book.category}
                  </span>
                  
                  {/* Available stock overlay block */}
                  <span className={`absolute bottom-2.5 right-2 rounded text-[10px] font-mono tracking-wide px-2 py-0.5 font-bold uppercase ${
                    book.availableStock > 0 ? "bg-emerald-500 text-white" : "bg-rose-500 text-white animate-pulse"
                  }`}>
                    {book.availableStock > 0 ? `${book.availableStock} IN STOCK` : "OUT OF STOCK"}
                  </span>
                </div>

                {/* Info block */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono text-slate-400 font-semibold">{book.id}</span>
                    <div className="flex items-center text-amber-500 text-xs">
                      <Star className="w-3.5 h-3.5 fill-current mr-0.5" />
                      <span className="font-semibold font-mono">{book.rating || 5.0}</span>
                    </div>
                  </div>
                  
                  <h3 className={`font-bold text-sm leading-snug truncate cursor-pointer hover:text-indigo-500 transition ${isDark ? "text-slate-100" : "text-slate-900"}`} onClick={() => setSelectedBook(book)}>
                    {book.title}
                  </h3>
                  <p className="text-xs text-slate-400 font-medium truncate">By {book.author}</p>
                  <p className="text-[11px] font-mono text-slate-500 mt-1">ISBN: {book.isbn}</p>
                </div>

                {/* Operations overlay */}
                <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 mt-3.5 pt-3.5">
                  <button
                    onClick={() => setSelectedBook(book)}
                    className="text-xs text-indigo-500 font-semibold hover:underline"
                  >
                    Details & Reviews
                  </button>

                  <div className="flex space-x-1.5">
                    {currentUser && (
                      <button
                        onClick={() => handleOpenForm(book)}
                        className={`p-1.5 rounded-lg border hover:bg-indigo-50 text-indigo-600 transition ${isDark ? "border-slate-800 hover:bg-slate-800" : "border-slate-200"}`}
                        title="Edit Book Characteristics"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {currentUser?.role === UserRole.ADMIN && (
                      <button
                        onClick={() => handleDeleteBook(book.id, book.title)}
                        className="p-1.5 rounded-lg border border-red-200/50 hover:bg-rose-50 text-rose-500 dark:border-slate-800 dark:hover:bg-rose-950/20 transition"
                        title="Remove Book Copies"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Standard pagination bar */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-5 mt-4">
              <span className="text-xs text-slate-400 font-medium">
                Page <span className="text-slate-900 dark:text-slate-200 font-semibold">{currentPage}</span> of <span className="font-semibold text-slate-900 dark:text-slate-200">{totalPages}</span>
              </span>
              <div className="flex space-x-1">
                <button
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  className={`px-3 py-1 text-xs font-semibold rounded-lg border ${
                    currentPage === 1 ? "opacity-50 cursor-not-allowed border-slate-100 text-slate-300 dark:border-slate-800" : "border-slate-200 text-slate-600 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                  }`}
                >
                  Prev
                </button>
                <button
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  className={`px-3 py-1 text-xs font-semibold rounded-lg border ${
                    currentPage === totalPages ? "opacity-50 cursor-not-allowed border-slate-100 text-slate-300 dark:border-slate-800" : "border-slate-200 text-slate-600 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                  }`}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Book details detailed Modal view */}
      {selectedBook && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className={`border rounded-2xl shadow-2xl max-w-3xl w-full overflow-hidden flex flex-col md:flex-row animate-in fade-in zoom-in-95 duration-200 ${isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-100 text-slate-900"}`}>
            
            {/* Left Column: Cover & Codes */}
            <div className="md:w-2/5 p-6 bg-slate-50 dark:bg-slate-950 border-r border-slate-100 dark:border-slate-800 flex flex-col justify-between space-y-4">
              <div className="aspect-[3/4] rounded-xl overflow-hidden border bg-white flex items-center justify-center dark:border-slate-800">
                {selectedBook.coverUrl ? (
                  <img src={selectedBook.coverUrl} alt={selectedBook.title} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  <ImageIcon className="w-12 h-12 text-slate-300" />
                )}
              </div>
              
              {/* High precision Barcode drawing */}
              <div className="space-y-3.5">
                <div className="border-t border-slate-200 dark:border-slate-800 pt-3 flex flex-col items-center">
                  <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest mb-1.5">Asset Barcodes</span>
                  <BarcodeGenerator value={selectedBook.id} />
                </div>
                <div className="flex flex-col items-center">
                  <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest mb-1.5">QR Asset Signature</span>
                  <QRCodeGenerator value={`lms://books/view/${selectedBook.id}`} />
                </div>
              </div>
            </div>

            {/* Right Column: Descriptions & Review grids */}
            <div className="md:w-3/5 p-6 flex flex-col justify-between max-h-[85vh] overflow-y-auto">
              <div>
                <div className="flex justify-between items-start mb-2">
                  <span className="bg-indigo-100 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 text-[10px] font-mono font-bold tracking-widest uppercase px-2.5 py-0.5 rounded-full">
                    {selectedBook.category}
                  </span>
                  <button onClick={() => setSelectedBook(null)} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                
                <h3 className="text-xl font-bold tracking-tight mb-1">{selectedBook.title}</h3>
                <p className="text-xs text-slate-400 mb-4 font-semibold">Author: {selectedBook.author}</p>

                <div className="grid grid-cols-2 gap-4 text-xs font-semibold py-3 border-y border-slate-100 dark:border-slate-800/80 mb-4 bg-slate-50/50 dark:bg-slate-800/20 p-2.5 rounded-lg">
                  <div>
                    <span className="text-slate-400 text-[10px] uppercase font-mono block">ISBN Code</span>
                    <span className="font-mono">{selectedBook.isbn}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] uppercase font-mono block">Publisher</span>
                    <span>{selectedBook.publisher} ({selectedBook.publicationYear})</span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] uppercase font-mono block">Total Stock</span>
                    <span className="font-mono">{selectedBook.quantity} copies</span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] uppercase font-mono block">Available on shelf</span>
                    <span className="font-mono text-emerald-500">{selectedBook.availableStock} copies</span>
                  </div>
                </div>

                <div className="space-y-1.5 mb-6">
                  <h4 className="text-xs font-bold font-mono uppercase tracking-wider text-slate-500">Book Description</h4>
                  <p className="text-xs text-slate-500 leading-relaxed dark:text-slate-400">{selectedBook.description}</p>
                </div>

                {/* Star reviews section */}
                <div className="space-y-4">
                  <h4 className="text-xs font-bold font-mono uppercase tracking-wider text-slate-500">Readers Reviews & Scoring</h4>
                  
                  {/* List */}
                  <div className="space-y-2.5 max-h-40 overflow-y-auto pr-1">
                    {!selectedBook.reviews || selectedBook.reviews.length === 0 ? (
                      <p className="text-xs text-slate-400 font-medium italic">No reviews submitted yet. Be the first!</p>
                    ) : (
                      selectedBook.reviews.map((rev) => (
                        <div key={rev.id} className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800/50 text-xs">
                          <div className="flex justify-between font-semibold mb-1">
                            <span className="text-indigo-500">{rev.userName}</span>
                            <div className="flex items-center text-amber-500 font-mono text-[10px]">
                              <Star className="w-3 h-3 fill-current mr-0.5" />
                              <span>{rev.rating}/5</span>
                            </div>
                          </div>
                          <p className="text-slate-500 dark:text-slate-400 leading-relaxed">{rev.comment}</p>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Submission form */}
                  <form onSubmit={handlePostReview} className="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <label className="font-mono uppercase font-bold text-slate-400">YOUR RATING</label>
                      <select
                        value={reviewRating}
                        onChange={e => setReviewRating(Number(e.target.value))}
                        className={`p-1 border rounded focus:outline-none focus:border-indigo-500 ${isDark ? "bg-slate-800 border-slate-700" : "bg-white"}`}
                      >
                        <option value={5}>⭐⭐⭐⭐⭐ (5 - Exceptional)</option>
                        <option value={4}>⭐⭐⭐⭐ (4 - Very Good)</option>
                        <option value={3}>⭐⭐⭐ (3 - Average)</option>
                        <option value={2}>⭐⭐ (2 - Below Par)</option>
                        <option value={1}>⭐ (1 - Unsatisfying)</option>
                      </select>
                    </div>
                    <div className="flex space-x-2">
                      <input
                        type="text"
                        placeholder="Write a quick comment..."
                        value={reviewComment}
                        onChange={e => setReviewComment(e.target.value)}
                        className={`flex-1 text-xs p-2 border rounded-lg focus:outline-none focus:border-indigo-500 ${isDark ? "bg-slate-800 border-slate-700 text-white" : "bg-white border-slate-200"}`}
                        required
                      />
                      <button type="submit" className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs px-3 py-2 rounded-lg font-semibold whitespace-nowrap">
                        Post
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Book Add / Edit Modal Form */}
      {isFormOpen && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className={`border rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden animate-in fade-in zoom-in-95 duration-200 ${isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-100 text-slate-900"}`}>
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-950">
              <h3 className="font-bold text-sm tracking-wide uppercase font-mono">
                {editingBook ? "Edit Code Database Entry" : "Register New Book Volume"}
              </h3>
              <button onClick={() => setIsFormOpen(false)} className="text-slate-400 hover:text-slate-600">
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveBook} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
              {formError && (
                <div className="p-3 bg-rose-50 text-rose-700 font-semibold text-xs rounded-lg border border-rose-100 flex items-center space-x-1.5">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Title */}
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-mono tracking-wider text-slate-500 font-semibold block">Book Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Clean Code"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  className={`w-full p-2 text-xs border rounded-lg focus:outline-none focus:border-indigo-500 ${isDark ? "bg-slate-800 border-slate-700 text-white" : "bg-white border-slate-200"}`}
                />
              </div>

              {/* Author & ISBN side by side */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-mono tracking-wider text-slate-500 font-semibold block">Author *</label>
                  <input
                    type="text"
                    required
                    placeholder="Robert C. Martin"
                    value={author}
                    onChange={e => setAuthor(e.target.value)}
                    className={`w-full p-2 text-xs border rounded-lg focus:outline-none focus:border-indigo-500 ${isDark ? "bg-slate-800 border-slate-700 text-white" : "bg-white border-slate-200"}`}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-mono tracking-wider text-slate-500 font-semibold block">ISBN Unique Code *</label>
                  <input
                    type="text"
                    required
                    placeholder="978-0132350884"
                    value={isbn}
                    onChange={e => setIsbn(e.target.value)}
                    className={`w-full p-2 text-xs border rounded-lg focus:outline-none focus:border-indigo-500 ${isDark ? "bg-slate-800 border-slate-700 text-white" : "bg-white border-slate-200"}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Category classification */}
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-mono tracking-wider text-slate-500 font-semibold block">Category *</label>
                  <select
                    value={category}
                    onChange={e => setCategory(e.target.value)}
                    className={`w-full p-2 text-xs border rounded-lg focus:outline-none focus:border-indigo-500 ${isDark ? "bg-slate-800 border-slate-700 text-white" : "bg-white border-slate-200"}`}
                  >
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.name}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
                {/* Publisher */}
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-mono tracking-wider text-slate-500 font-semibold block">Publisher</label>
                  <input
                    type="text"
                    placeholder="Prentice Hall"
                    value={publisher}
                    onChange={e => setPublisher(e.target.value)}
                    className={`w-full p-2 text-xs border rounded-lg focus:outline-none focus:border-indigo-500 ${isDark ? "bg-slate-800 border-slate-700 text-white" : "bg-white border-slate-200"}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Publication year */}
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-mono tracking-wider text-slate-500 font-semibold block">Publication Year</label>
                  <input
                    type="number"
                    value={publicationYear}
                    onChange={e => setPublicationYear(Number(e.target.value))}
                    className={`w-full p-2 text-xs border rounded-lg focus:outline-none focus:border-indigo-500 ${isDark ? "bg-slate-800 border-slate-700 text-white" : "bg-white border-slate-200"}`}
                  />
                </div>
                {/* Quantity */}
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-mono tracking-wider text-slate-500 font-semibold block">Total Copies (Stock) *</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={quantity}
                    onChange={e => setQuantity(Number(e.target.value))}
                    className={`w-full p-2 text-xs border rounded-lg focus:outline-none focus:border-indigo-500 ${isDark ? "bg-slate-800 border-slate-700 text-white" : "bg-white border-slate-200"}`}
                  />
                </div>
              </div>

              {/* Cover coverUrl */}
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-mono tracking-wider text-slate-500 font-semibold block flex justify-between items-center">
                  <span>Cover Image URL (Dynamic Unsplash links allowed)</span>
                  {coverUrl && <span className="text-[9px] text-emerald-500 uppercase">Live Preview Active</span>}
                </label>
                <div className="flex space-x-2">
                  <input
                    type="url"
                    placeholder="https://images.unsplash.com/photo-..."
                    value={coverUrl}
                    onChange={e => setCoverUrl(e.target.value)}
                    className={`flex-1 p-2 text-xs border rounded-lg focus:outline-none focus:border-indigo-500 ${isDark ? "bg-slate-800 border-slate-700 text-white" : "bg-white border-slate-200"}`}
                  />
                </div>
              </div>

              {/* Description */}
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-mono tracking-wider text-slate-500 font-semibold block">Description</label>
                <textarea
                  rows={3}
                  placeholder="Insert book objective, targeted audience, summary etc..."
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  className={`w-full p-2 text-xs border rounded-lg focus:outline-none focus:border-indigo-500 ${isDark ? "bg-slate-800 border-slate-700 text-white transition" : "bg-white border-slate-200"}`}
                />
              </div>

              <div className="flex justify-end space-x-2.5 pt-4 border-t border-slate-100 dark:border-slate-805">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className={`px-4 py-2 text-xs font-semibold rounded-lg border ${isDark ? "border-slate-800 text-slate-300 hover:bg-slate-800" : "border-slate-200 bg-white hover:bg-slate-50 text-slate-700"} transition`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white transition shadow"
                >
                  {editingBook ? "Apply Changes" : "Create Register"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
