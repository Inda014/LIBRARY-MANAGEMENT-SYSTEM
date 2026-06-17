/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Book, Borrower, BorrowRecord, Category, DashboardStats, AuditLog, User } from "../types";

// Base API URL
const API_BASE = "/api";

// Local storage token key
const TOKEN_KEY = "lms_auth_token";

export const apiService = {
  // Token helper storage
  setToken: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  getToken: () => localStorage.getItem(TOKEN_KEY),
  clearToken: () => localStorage.removeItem(TOKEN_KEY),

  // Headers helper
  getHeaders: () => {
    const token = localStorage.getItem(TOKEN_KEY);
    return {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    };
  },

  // AUTH API
  async login(email: string, password: string): Promise<{ token: string; user: User }> {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || "Authentication failed");
    }
    const data = await res.json();
    this.setToken(data.token);
    return data;
  },

  async registerUser(userData: any): Promise<User> {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: "POST",
      headers: this.getHeaders(),
      body: JSON.stringify(userData)
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || "Failed to register user");
    }
    return res.json();
  },

  async getCurrentUser(): Promise<User> {
    const res = await fetch(`${API_BASE}/auth/me`, {
      method: "GET",
      headers: this.getHeaders()
    });
    if (!res.ok) {
      this.clearToken();
      throw new Error("Session expired or invalid");
    }
    return res.json();
  },

  async resetPassword(email: string, newPassword:  string): Promise<{ message: string }> {
    const res = await fetch(`${API_BASE}/auth/reset-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, newPassword })
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || "Failed to reset password");
    }
    return res.json();
  },

  // BOOKS MODULE
  async getBooks(filters?: { query?: string; category?: string; availableOnly?: boolean }): Promise<Book[]> {
    const params = new URLSearchParams();
    if (filters?.query) params.append("query", filters.query);
    if (filters?.category) params.append("category", filters.category);
    if (filters?.availableOnly) params.append("availableOnly", "true");

    const queryStr = params.toString() ? `?${params.toString()}` : "";
    const res = await fetch(`${API_BASE}/books${queryStr}`, {
      headers: this.getHeaders()
    });
    if (!res.ok) throw new Error("Failed to load books catalog");
    return res.json();
  },

  async getBook(id: string): Promise<Book> {
    const res = await fetch(`${API_BASE}/books/${id}`, {
      headers: this.getHeaders()
    });
    if (!res.ok) throw new Error("Failed to load book specifics");
    return res.json();
  },

  async addBook(book: Omit<Book, "id">): Promise<Book> {
    const res = await fetch(`${API_BASE}/books`, {
      method: "POST",
      headers: this.getHeaders(),
      body: JSON.stringify(book)
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || "Failed to register book");
    }
    return res.json();
  },

  async updateBook(id: string, book: Partial<Book>): Promise<Book> {
    const res = await fetch(`${API_BASE}/books/${id}`, {
      method: "PUT",
      headers: this.getHeaders(),
      body: JSON.stringify(book)
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || "Failed to update book specifics");
    }
    return res.json();
  },

  async deleteBook(id: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`${API_BASE}/books/${id}`, {
      method: "DELETE",
      headers: this.getHeaders()
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || "Failed to delete book");
    }
    return res.json();
  },

  async addBookReview(bookId: string, rating: number, comment: string): Promise<Book> {
    const res = await fetch(`${API_BASE}/books/${bookId}/reviews`, {
      method: "POST",
      headers: this.getHeaders(),
      body: JSON.stringify({ rating, comment })
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || "Failed to post review");
    }
    return res.json();
  },

  // CATEGORIES API
  async getCategories(): Promise<Category[]> {
    const res = await fetch(`${API_BASE}/categories`, {
      headers: this.getHeaders()
    });
    if (!res.ok) throw new Error("Failed to fetch book categories");
    return res.json();
  },

  async addCategory(cat: Omit<Category, "id">): Promise<Category> {
    const res = await fetch(`${API_BASE}/categories`, {
      method: "POST",
      headers: this.getHeaders(),
      body: JSON.stringify(cat)
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || "Failed to register category");
    }
    return res.json();
  },

  async updateCategory(id: string, cat: Partial<Category>): Promise<Category> {
    const res = await fetch(`${API_BASE}/categories/${id}`, {
      method: "PUT",
      headers: this.getHeaders(),
      body: JSON.stringify(cat)
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || "Failed to edit category");
    }
    return res.json();
  },

  async deleteCategory(id: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`${API_BASE}/categories/${id}`, {
      method: "DELETE",
      headers: this.getHeaders()
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || "Failed to delete category");
    }
    return res.json();
  },

  // BORROWERS API
  async getBorrowers(search?: string): Promise<Borrower[]> {
    const query = search ? `?search=${encodeURIComponent(search)}` : "";
    const res = await fetch(`${API_BASE}/borrowers${query}`, {
      headers: this.getHeaders()
    });
    if (!res.ok) throw new Error("Failed to load borrower directory");
    return res.json();
  },

  async addBorrower(borrower: Borrower): Promise<Borrower> {
    const res = await fetch(`${API_BASE}/borrowers`, {
      method: "POST",
      headers: this.getHeaders(),
      body: JSON.stringify(borrower)
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || "Failed to add borrower");
    }
    return res.json();
  },

  async updateBorrower(id: string, borrower: Partial<Borrower>): Promise<Borrower> {
    const res = await fetch(`${API_BASE}/borrowers/${id}`, {
      method: "PUT",
      headers: this.getHeaders(),
      body: JSON.stringify(borrower)
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || "Failed to edit borrower specifics");
    }
    return res.json();
  },

  async deleteBorrower(id: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`${API_BASE}/borrowers/${id}`, {
      method: "DELETE",
      headers: this.getHeaders()
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || "Failed to unlink borrower");
    }
    return res.json();
  },

  // BORROWING TRANSACTIONS
  async getBorrowRecords(): Promise<BorrowRecord[]> {
    const res = await fetch(`${API_BASE}/records`, {
      headers: this.getHeaders()
    });
    if (!res.ok) throw new Error("Failed to load loan histories");
    return res.json();
  },

  async borrowBook(borrowData: { borrowerId: string; bookId: string; borrowDate: string; dueDate: string }): Promise<BorrowRecord> {
    const res = await fetch(`${API_BASE}/records/borrow`, {
      method: "POST",
      headers: this.getHeaders(),
      body: JSON.stringify(borrowData)
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || "Borrow attempt rejected by engine");
    }
    return res.json();
  },

  async returnBook(returnDetails: { recordId: string; returnDate: string }): Promise<BorrowRecord> {
    const res = await fetch(`${API_BASE}/records/return`, {
      method: "POST",
      headers: this.getHeaders(),
      body: JSON.stringify(returnDetails)
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || "Return check-in rejected");
    }
    return res.json();
  },

  async payOverdueFine(recordId: string): Promise<BorrowRecord> {
    const res = await fetch(`${API_BASE}/records/${recordId}/pay-fine`, {
      method: "POST",
      headers: this.getHeaders()
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || "Fee status update failed");
    }
    return res.json();
  },

  // METRICS & AUDITING
  async getDashboardStats(): Promise<{
    stats: DashboardStats;
    booksByCategory: Array<{ name: string; value: number }>;
    monthlyBorrowing: Array<{ month: string; borrowed: number }>;
    mostBorrowedBooks: Array<{ id: string; title: string; borrows: number }>;
    recentActivity: Array<any>;
  }> {
    const res = await fetch(`${API_BASE}/dashboard/stats`, {
      headers: this.getHeaders()
    });
    if (!res.ok) throw new Error("Failed to calculate operation stats");
    return res.json();
  },

  async getAuditLogs(): Promise<AuditLog[]> {
    const res = await fetch(`${API_BASE}/logs`, {
      headers: this.getHeaders()
    });
    if (!res.ok) throw new Error("Failed to load audit timelines");
    return res.json();
  },

  // EXPORT CSV TRIGGERS
  getExportUrl: (type: "inventory" | "borrowers" | "history" | "overdue") => {
    const token = localStorage.getItem(TOKEN_KEY) || "";
    return `${API_BASE}/reports/export?type=${type}&authorization=${encodeURIComponent("Bearer " + token)}`;
  }
};
