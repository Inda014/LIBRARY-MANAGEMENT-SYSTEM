/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum UserRole {
  ADMIN = "ADMIN",
  LIBRARIAN = "LIBRARIAN"
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface Book {
  id: string; // BK-XXXX
  title: string;
  author: string;
  isbn: string;
  category: string;
  publisher: string;
  publicationYear: number;
  quantity: number;
  availableStock: number;
  description: string;
  coverUrl: string;
  rating?: number;
  reviews?: Array<{
    id: string;
    userName: string;
    rating: number;
    comment: string;
    createdAt: string;
  }>;
}

export interface Category {
  id: string;
  name: string;
  description: string;
}

export interface Borrower {
  id: string; // Student ID (Unique)
  name: string;
  department: string;
  email: string;
  phone: string;
  address: string;
}

export enum BorrowStatus {
  BORROWED = "BORROWED",
  RETURNED = "RETURNED",
  OVERDUE = "OVERDUE"
}

export enum FineStatus {
  PAID = "PAID",
  UNPAID = "UNPAID",
  NONE = "NONE"
}

export interface BorrowRecord {
  id: string; // BR-XXXX
  borrowerId: string; // Student ID
  borrowerName: string;
  bookId: string; // BK-XXXX
  bookTitle: string;
  borrowDate: string;
  dueDate: string;
  returnDate?: string;
  fineAmount: number; // ₦100 per day
  fineStatus: FineStatus;
  status: BorrowStatus;
}

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  action: string;
  details: string;
  timestamp: string;
}

export interface DashboardStats {
  totalBooks: number;
  availableBooks: number;
  borrowedBooks: number;
  overdueBooks: number;
  totalBorrowers: number;
  totalCategories: number;
}
