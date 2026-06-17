/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import fs from "fs";
import path from "path";
import crypto from "crypto";
import { User, Book, Category, Borrower, BorrowRecord, AuditLog, UserRole, FineStatus, BorrowStatus } from "../src/types";

// Setup directory paths
const DATA_DIR = path.join(process.cwd(), "data");

const paths = {
  users: path.join(DATA_DIR, "users.json"),
  books: path.join(DATA_DIR, "books.json"),
  categories: path.join(DATA_DIR, "categories.json"),
  borrowers: path.join(DATA_DIR, "borrowers.json"),
  records: path.join(DATA_DIR, "records.json"),
  auditLogs: path.join(DATA_DIR, "auditLogs.json")
};

// Simple secure password hashing function using Node's crypto
export function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password).digest("hex");
}

// Ensure the directory exists
function ensureStorage() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  // Initialize empty tables or populate defaults
  if (!fs.existsSync(paths.users)) {
    const adminPass = hashPassword("admin123");
    const librarianPass = hashPassword("lib123");
    
    fs.writeFileSync(
      paths.users,
      JSON.stringify(
        [
          {
            id: "USR-0001",
            name: "LMS Admin",
            email: "admin@library.com",
            role: UserRole.ADMIN,
            passwordHash: adminPass,
            createdAt: new Date().toISOString()
          },
          {
            id: "USR-0002",
            name: "Jane Librarian",
            email: "librarian@library.com",
            role: UserRole.LIBRARIAN,
            passwordHash: librarianPass,
            createdAt: new Date().toISOString()
          }
        ],
        null,
        2
      )
    );
  }

  if (!fs.existsSync(paths.categories)) {
    const defaultCategories: Category[] = [
      { id: "CAT-1", name: "Technology", description: "Information systems, engineering, software development" },
      { id: "CAT-2", name: "Science", description: "Physics, biology, chemistry and astronomy studies" },
      { id: "CAT-3", name: "Business", description: "Finance, economics, management, and leadership books" },
      { id: "CAT-4", name: "Education", description: "Pedagogy, instructional design, and teaching guides" },
      { id: "CAT-5", name: "Literature", description: "Classical, contemporary drama, essays, poetry and fiction" },
      { id: "CAT-6", name: "Programming", description: "Source code design, clean architecture, web engineering" },
      { id: "CAT-7", name: "History", description: "Global historic events, ancient civilizations, biography journals" },
      { id: "CAT-8", name: "Mathematics", description: "Calculus, algebra, discrete mathematics and computing physics" }
    ];
    fs.writeFileSync(paths.categories, JSON.stringify(defaultCategories, null, 2));
  }

  if (!fs.existsSync(paths.books)) {
    const sampleBooks: Book[] = [
      {
        id: "BK-1001",
        title: "Clean Architecture: A Craftsman's Guide",
        author: "Robert C. Martin",
        isbn: "978-0134494166",
        category: "Programming",
        publisher: "Prentice Hall",
        publicationYear: 2017,
        quantity: 5,
        availableStock: 5,
        description: "By applying universal rules of software architecture, you can dramatically improve developer productivity.",
        coverUrl: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&q=80&w=400"
      },
      {
        id: "BK-1002",
        title: "Introduction to Algorithms, 4th Edition",
        author: "Thomas H. Cormen",
        isbn: "978-0262046305",
        category: "Mathematics",
        publisher: "MIT Press",
        publicationYear: 2022,
        quantity: 3,
        availableStock: 2,
        description: "A comprehensive update to the leading algorithms text, featuring new chapters and exercises.",
        coverUrl: "https://images.unsplash.com/photo-1532012197267-da84d127e765?auto=format&fit=crop&q=80&w=400"
      },
      {
        id: "BK-1003",
        title: "The Lean Startup",
        author: "Eric Ries",
        isbn: "978-0307887894",
        category: "Business",
        publisher: "Crown Business",
        publicationYear: 2011,
        quantity: 10,
        availableStock: 10,
        description: "How today's entrepreneurs use continuous innovation to create radically successful businesses.",
        coverUrl: "https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&q=80&w=400"
      }
    ];
    fs.writeFileSync(paths.books, JSON.stringify(sampleBooks, null, 2));
  }

  if (!fs.existsSync(paths.borrowers)) {
    const sampleBorrowers: Borrower[] = [
      {
        id: "STU-5001",
        name: "Abubakar Alabi",
        department: "Computer Science",
        email: "alabi@university.edu",
        phone: "+2348012345678",
        address: "12 University Road, Akoka, Lagos"
      },
      {
        id: "STU-5002",
        name: "Aisha Gbadamosi",
        department: "Mechanical Engineering",
        email: "aisha.g@university.edu",
        phone: "+2349098765432",
        address: "7 Faculty Way, Yaba, Lagos"
      }
    ];
    fs.writeFileSync(paths.borrowers, JSON.stringify(sampleBorrowers, null, 2));
  }

  if (!fs.existsSync(paths.records)) {
    // Generate an illustrative overdue borrow record
    const overdueRecord: BorrowRecord = {
      id: "BR-2001",
      borrowerId: "STU-5001",
      borrowerName: "Abubakar Alabi",
      bookId: "BK-1002",
      bookTitle: "Introduction to Algorithms, 4th Edition",
      borrowDate: new Date(Date.now() - 15 * 24 * 3600 * 1000).toISOString().split("T")[0], // 15 days ago
      dueDate: new Date(Date.now() - 5 * 24 * 3600 * 1000).toISOString().split("T")[0], // 5 days ago (Overdue!)
      fineAmount: 500, // 5 days * ₦100
      fineStatus: FineStatus.UNPAID,
      status: BorrowStatus.OVERDUE
    };
    fs.writeFileSync(paths.records, JSON.stringify([overdueRecord], null, 2));
  }

  if (!fs.existsSync(paths.auditLogs)) {
    const initialLogs: AuditLog[] = [
      {
        id: "LOG-0001",
        userId: "USR-0001",
        userName: "LMS Admin",
        action: "INIT_DATABASE",
        details: "Storage initialized with sample datasets",
        timestamp: new Date().toISOString()
      }
    ];
    fs.writeFileSync(paths.auditLogs, JSON.stringify(initialLogs, null, 2));
  }
}

// Generic file-reading utility
function readData<T>(filePath: string): T[] {
  ensureStorage();
  try {
    const content = fs.readFileSync(filePath, "utf-8");
    return JSON.parse(content) as T[];
  } catch (err) {
    console.error(`Error reading data from ${filePath}:`, err);
    return [];
  }
}

// Generic file-writing utility
function writeData<T>(filePath: string, data: T[]): boolean {
  ensureStorage();
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
    return true;
  } catch (err) {
    console.error(`Error writing data to ${filePath}:`, err);
    return false;
  }
}

// Exportable Database API
export const db = {
  // USERS
  getUsers: () => readData<User & { passwordHash: string }>(paths.users),
  saveUsers: (users: Array<User & { passwordHash: string }>) => writeData(paths.users, users),

  // BOOKS
  getBooks: () => readData<Book>(paths.books),
  saveBooks: (books: Book[]) => writeData(paths.books, books),

  // CATEGORIES
  getCategories: () => readData<Category>(paths.categories),
  saveCategories: (categories: Category[]) => writeData(paths.categories, categories),

  // BORROWERS
  getBorrowers: () => readData<Borrower>(paths.borrowers),
  saveBorrowers: (borrowers: Borrower[]) => writeData(paths.borrowers, borrowers),

  // BORROW RECORDS
  getRecords: () => {
    const list = readData<BorrowRecord>(paths.records);
    // Recalculate fines on retrieval for outstanding overdue items!
    let changed = false;
    const nowStr = new Date().toISOString().split("T")[0];
    const today = new Date(nowStr).getTime();

    const updatedList = list.map(rec => {
      if (rec.status !== BorrowStatus.RETURNED) {
        const dueDate = new Date(rec.dueDate).getTime();
        if (today > dueDate) {
          const daysLate = Math.floor((today - dueDate) / (24 * 3600 * 1000));
          const currentStatus = BorrowStatus.OVERDUE;
          const currentFine = daysLate * 100;
          if (rec.fineAmount !== currentFine || rec.status !== currentStatus) {
            rec.fineAmount = currentFine;
            rec.fineStatus = FineStatus.UNPAID;
            rec.status = currentStatus;
            changed = true;
          }
        }
      }
      return rec;
    });

    if (changed) {
      writeData(paths.records, updatedList);
    }
    return updatedList;
  },
  saveRecords: (records: BorrowRecord[]) => writeData(paths.records, records),

  // AUDIT LOGS
  getAuditLogs: () => readData<AuditLog>(paths.auditLogs),
  saveAuditLogs: (logs: AuditLog[]) => writeData(paths.auditLogs, logs),

  // Add Log Handler helper
  addLog: (userId: string, userName: string, action: string, details: string) => {
    const logs = readData<AuditLog>(paths.auditLogs);
    const newLog: AuditLog = {
      id: `LOG-${Date.now().toString().slice(-6)}`,
      userId,
      userName,
      action,
      details,
      timestamp: new Date().toISOString()
    };
    logs.unshift(newLog); // Prepend for fast feed
    writeData(paths.auditLogs, logs.slice(0, 500)); // Cap logs at 500 records
  }
};
