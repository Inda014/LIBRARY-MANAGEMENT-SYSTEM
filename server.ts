/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express, { Request, Response, NextFunction } from "express";
import path from "path";
import crypto from "crypto";
import { createServer as createViteServer } from "vite";
import { db, hashPassword } from "./server/db";
import { UserRole, BorrowStatus, FineStatus, Book, Borrower, BorrowRecord, Category } from "./src/types";

// Secret key for token signature
const TOKEN_SECRET = process.env.JWT_SECRET || "lms_hyper_secret_2026_key";

// Helper to sign static stateful session tokens (SHA256 authenticated)
function signToken(userId: string, email: string, role: string): string {
  const payload = JSON.stringify({ userId, email, role, exp: Date.now() + 24 * 3600 * 1000 });
  const base64Payload = Buffer.from(payload).toString("base64");
  const signature = crypto.createHmac("sha256", TOKEN_SECRET).update(base64Payload).digest("hex");
  return `${base64Payload}.${signature}`;
}

// Helper to verify signed session tokens
function verifyToken(token: string): { userId: string; email: string; role: UserRole } | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [base64Payload, signature] = parts;
    const expectedSignature = crypto.createHmac("sha256", TOKEN_SECRET).update(base64Payload).digest("hex");
    if (signature !== expectedSignature) return null;

    const payload = JSON.parse(Buffer.from(base64Payload, "base64").toString("utf-8"));
    if (payload.exp < Date.now()) {
      return null; // Expired
    }
    return { userId: payload.userId, email: payload.email, role: payload.role as UserRole };
  } catch (err) {
    return null;
  }
}

// Extended Express Request mapping
interface AuthenticatedRequest extends Request {
  user?: {
    userId: string;
    email: string;
    role: UserRole;
  };
}

// Auth Middleware
function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Access Denied: Missing authentication token" });
  }

  const token = authHeader.split(" ")[1];
  const decoded = verifyToken(token);
  if (!decoded) {
    return res.status(401).json({ error: "Access Denied: Invalid or expired token" });
  }

  req.user = decoded;
  next();
}

// Admin authorization Middleware
function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.user || req.user.role !== UserRole.ADMIN) {
    return res.status(403).json({ error: "Access Denied: Requires Administrator privileges" });
  }
  next();
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Support file body up to 50mb for covers
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // API - AUTHENTICATION
  app.post("/api/auth/login", (req: Request, res: Response) => {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const users = db.getUsers();
    const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (!user) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const hashed = hashPassword(password);
    if (user.passwordHash !== hashed) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    // Sign Token
    const token = signToken(user.id, user.email, user.role);
    db.addLog(user.id, user.name, "LOGIN", "User logged in successfully");

    return res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt
      }
    });
  });

  app.post("/api/auth/register", requireAuth, requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password || !role) {
      return res.status(400).json({ error: "All fields are required" });
    }

    const users = db.getUsers();
    if (users.find(u => u.email.toLowerCase() === email.toLowerCase())) {
      return res.status(400).json({ error: "User already exists with this email" });
    }

    const newUser = {
      id: `USR-${Date.now().toString().slice(-4)}`,
      name,
      email: email.toLowerCase(),
      role: role as UserRole,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    db.saveUsers(users);

    db.addLog(req.user!.userId, req.user!.email, "USER_REGISTER", `Registered new user ${name} with role ${role}`);

    return res.status(201).json({
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
      createdAt: newUser.createdAt
    });
  });

  // Verify currently logged in user profile
  app.get("/api/auth/me", requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const users = db.getUsers();
    const user = users.find(u => u.id === req.user!.userId);
    if (!user) {
      return res.status(404).json({ error: "User session not found" });
    }

    return res.json({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt
    });
  });

  // RESET PASSWORD - Custom direct endpoint for easy testing
  app.post("/api/auth/reset-password", (req: Request, res: Response) => {
    const { email, newPassword } = req.body;
    if (!email || !newPassword) {
      return res.status(400).json({ error: "Email and new password are required" });
    }

    const users = db.getUsers();
    const userIndex = users.findIndex(u => u.email.toLowerCase() === email.toLowerCase());
    if (userIndex === -1) {
      return res.status(404).json({ error: "User with this email does not exist" });
    }

    users[userIndex].passwordHash = hashPassword(newPassword);
    db.saveUsers(users);

    db.addLog(users[userIndex].id, users[userIndex].name, "PASSWORD_RESET", "Password was updated");

    return res.json({ message: "Password updated successfully" });
  });

  // API - BOOKS MODULE
  app.get("/api/books", (req: Request, res: Response) => {
    const books = db.getBooks();
    const { query, category, availableOnly } = req.query;

    let filtered = [...books];

    if (query) {
      const q = String(query).toLowerCase();
      filtered = filtered.filter(
        b =>
          b.title.toLowerCase().includes(q) ||
          b.author.toLowerCase().includes(q) ||
          b.isbn.includes(q) ||
          b.publisher.toLowerCase().includes(q)
      );
    }

    if (category && category !== "all") {
      filtered = filtered.filter(b => b.category.toLowerCase() === String(category).toLowerCase());
    }

    if (availableOnly === "true") {
      filtered = filtered.filter(b => b.availableStock > 0);
    }

    return res.json(filtered);
  });

  app.get("/api/books/:id", (req: Request, res: Response) => {
    const books = db.getBooks();
    const book = books.find(b => b.id === req.params.id);
    if (!book) {
      return res.status(404).json({ error: "Book not found" });
    }
    return res.json(book);
  });

  // Add Book
  app.post("/api/books", requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const { title, author, isbn, category, publisher, publicationYear, quantity, description, coverUrl } = req.body;

    if (!title || !author || !isbn || !category || !quantity) {
      return res.status(400).json({ error: "Title, Author, ISBN, Category and Quantity are required" });
    }

    const books = db.getBooks();
    if (books.some(b => b.isbn === isbn)) {
      return res.status(400).json({ error: "A book with this ISBN already exists in the system" });
    }

    const newBook: Book = {
      id: `BK-${1000 + books.length + 1}`,
      title,
      author,
      isbn,
      category,
      publisher: publisher || "Unknown Publisher",
      publicationYear: parseInt(publicationYear) || new Date().getFullYear(),
      quantity: Math.max(0, parseInt(quantity)),
      availableStock: Math.max(0, parseInt(quantity)),
      description: description || "No description provided",
      coverUrl: coverUrl || "https://images.unsplash.com/photo-1543002588-bfa74002ed7e?auto=format&fit=crop&q=80&w=400",
      rating: 5,
      reviews: []
    };

    books.push(newBook);
    db.saveBooks(books);

    db.addLog(req.user!.userId, req.user!.email, "BOOK_ADD", `Added book "${title}" [ISBN: ${isbn}]`);

    return res.status(201).json(newBook);
  });

  // Edit Book
  app.put("/api/books/:id", requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const { title, author, isbn, category, publisher, publicationYear, quantity, description, coverUrl } = req.body;
    const books = db.getBooks();
    const index = books.findIndex(b => b.id === req.params.id);

    if (index === -1) {
      return res.status(404).json({ error: "Book not found" });
    }

    // ISBN uniqueness check
    if (books.some((b, idx) => b.isbn === isbn && idx !== index)) {
      return res.status(400).json({ error: "Another book is already registered with this ISBN" });
    }

    const oldBook = books[index];
    const newQty = Math.max(0, parseInt(quantity));
    // Calculate new available stock automatically
    const borrowedCount = oldBook.quantity - oldBook.availableStock;
    const newAvailable = Math.max(0, newQty - borrowedCount);

    const updatedBook: Book = {
      ...oldBook,
      title: title || oldBook.title,
      author: author || oldBook.author,
      isbn: isbn || oldBook.isbn,
      category: category || oldBook.category,
      publisher: publisher || oldBook.publisher,
      publicationYear: parseInt(publicationYear) || oldBook.publicationYear,
      quantity: newQty,
      availableStock: newAvailable,
      description: description || oldBook.description,
      coverUrl: coverUrl || oldBook.coverUrl
    };

    books[index] = updatedBook;
    db.saveBooks(books);

    db.addLog(req.user!.userId, req.user!.email, "BOOK_UPDATE", `Updated book "${updatedBook.title}" [ID: ${updatedBook.id}]`);

    return res.json(updatedBook);
  });

  // Delete Book (Admin only!)
  app.delete("/api/books/:id", requireAuth, requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const books = db.getBooks();
    const book = books.find(b => b.id === req.params.id);
    if (!book) {
      return res.status(404).json({ error: "Book not found" });
    }

    // Verify if book has active copies borrowed out
    if (book.availableStock < book.quantity) {
      return res.status(400).json({ error: "Cannot delete book: visual copies are still checked out by borrowers!" });
    }

    const filtered = books.filter(b => b.id !== req.params.id);
    db.saveBooks(filtered);

    db.addLog(req.user!.userId, req.user!.email, "BOOK_DELETE", `Deleted book "${book.title}" [ID: ${book.id}]`);

    return res.json({ success: true, message: `Successfully deleted book "${book.title}"` });
  });

  // Add Book Review Route
  app.post("/api/books/:id/reviews", requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const { rating, comment } = req.body;
    if (!rating) return res.status(400).json({ error: "Rating is required" });

    const books = db.getBooks();
    const index = books.findIndex(b => b.id === req.params.id);
    if (index === -1) return res.status(404).json({ error: "Book not found" });

    const book = books[index];
    if (!book.reviews) book.reviews = [];

    const newReview = {
      id: `REV-${Date.now().toString().slice(-4)}`,
      userName: req.user!.email.split("@")[0].toUpperCase(),
      rating: parseInt(rating),
      comment: comment || "",
      createdAt: new Date().toISOString()
    };

    book.reviews.push(newReview);

    // Recalculate average rating
    const sum = book.reviews.reduce((acc, rev) => acc + rev.rating, 0);
    book.rating = Math.round((sum / book.reviews.length) * 10) / 10;

    books[index] = book;
    db.saveBooks(books);

    db.addLog(req.user!.userId, req.user!.email, "BOOK_REVIEW", `Reviewed book "${book.title}" with score ${rating}`);

    return res.json(book);
  });

  // API - CATEGORIES
  app.get("/api/categories", (req: Request, res: Response) => {
    return res.json(db.getCategories());
  });

  app.post("/api/categories", requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const { name, description } = req.body;
    if (!name) return res.status(400).json({ error: "Category name is required" });

    const categories = db.getCategories();
    if (categories.some(c => c.name.toLowerCase() === name.toLowerCase())) {
      return res.status(400).json({ error: "Category name is already registered" });
    }

    const newCategory: Category = {
      id: `CAT-${categories.length + 1}`,
      name,
      description: description || ""
    };

    categories.push(newCategory);
    db.saveCategories(categories);

    db.addLog(req.user!.userId, req.user!.email, "CATEGORY_ADD", `Added category "${name}"`);

    return res.status(201).json(newCategory);
  });

  app.put("/api/categories/:id", requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const { name, description } = req.body;
    const categories = db.getCategories();
    const index = categories.findIndex(c => c.id === req.params.id);
    if (index === -1) return res.status(404).json({ error: "Category not found" });

    categories[index] = {
      ...categories[index],
      name: name || categories[index].name,
      description: description ?? categories[index].description
    };

    db.saveCategories(categories);
    db.addLog(req.user!.userId, req.user!.email, "CATEGORY_UPDATE", `Updated category "${categories[index].name}"`);

    return res.json(categories[index]);
  });

  app.delete("/api/categories/:id", requireAuth, requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const categories = db.getCategories();
    const cat = categories.find(c => c.id === req.params.id);
    if (!cat) return res.status(404).json({ error: "Category not found" });

    // Validate that no books currently rely on this category
    const books = db.getBooks();
    if (books.some(b => b.category.toLowerCase() === cat.name.toLowerCase())) {
      return res.status(400).json({ error: "Cannot delete category: existing books are catalogued under this name!" });
    }

    const filtered = categories.filter(c => c.id !== req.params.id);
    db.saveCategories(filtered);

    db.addLog(req.user!.userId, req.user!.email, "CATEGORY_DELETE", `Deleted category "${cat.name}"`);

    return res.json({ success: true, message: "Category deleted" });
  });

  // API - BORROWERS
  app.get("/api/borrowers", (req: Request, res: Response) => {
    const borrowers = db.getBorrowers();
    const { search } = req.query;

    if (search) {
      const q = String(search).toLowerCase();
      const filtered = borrowers.filter(
        b =>
          b.name.toLowerCase().includes(q) ||
          b.id.toLowerCase().includes(q) ||
          b.department.toLowerCase().includes(q) ||
          b.email.toLowerCase().includes(q)
      );
      return res.json(filtered);
    }

    return res.json(borrowers);
  });

  app.post("/api/borrowers", requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const { id, name, department, email, phone, address } = req.body;
    if (!id || !name || !department || !email || !phone) {
      return res.status(400).json({ error: "Student ID, Full Name, Department, Email and Phone are required" });
    }

    const borrowers = db.getBorrowers();
    if (borrowers.some(b => b.id.toLowerCase() === id.toLowerCase())) {
      return res.status(400).json({ error: "A borrower with this Student ID already exists" });
    }

    const newBorrower: Borrower = {
      id: id.toUpperCase().trim(),
      name,
      department,
      email,
      phone,
      address: address || "No address provided"
    };

    borrowers.push(newBorrower);
    db.saveBorrowers(borrowers);

    db.addLog(req.user!.userId, req.user!.email, "BORROWER_ADD", `Registered borrower "${name}" [ID: ${id}]`);

    return res.status(201).json(newBorrower);
  });

  app.put("/api/borrowers/:id", requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const { name, department, email, phone, address } = req.body;
    const borrowers = db.getBorrowers();
    const index = borrowers.findIndex(b => b.id.toLowerCase() === req.params.id.toLowerCase());

    if (index === -1) return res.status(404).json({ error: "Borrower not found" });

    const oldBorrower = borrowers[index];
    const updatedBorrower: Borrower = {
      ...oldBorrower,
      name: name || oldBorrower.name,
      department: department || oldBorrower.department,
      email: email || oldBorrower.email,
      phone: phone || oldBorrower.phone,
      address: address || oldBorrower.address
    };

    borrowers[index] = updatedBorrower;
    db.saveBorrowers(borrowers);

    db.addLog(req.user!.userId, req.user!.email, "BORROWER_UPDATE", `Updated borrower "${updatedBorrower.name}"`);

    return res.json(updatedBorrower);
  });

  app.delete("/api/borrowers/:id", requireAuth, requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const borrowers = db.getBorrowers();
    const bExists = borrowers.some(b => b.id.toLowerCase() === req.params.id.toLowerCase());
    if (!bExists) return res.status(404).json({ error: "Borrower not found" });

    // Check if borrower has unreturned loans
    const records = db.getRecords();
    const activeLoans = records.some(r => r.borrowerId.toLowerCase() === req.params.id.toLowerCase() && r.status !== BorrowStatus.RETURNED);
    if (activeLoans) {
      return res.status(400).json({ error: "Cannot delete borrower: Unreturned books are pending checkout history!" });
    }

    const filtered = borrowers.filter(b => b.id.toLowerCase() !== req.params.id.toLowerCase());
    db.saveBorrowers(filtered);

    db.addLog(req.user!.userId, req.user!.email, "BORROWER_DELETE", `Deleted borrower profile ID [${req.params.id}]`);

    return res.json({ success: true, message: `Deleted borrower ID ${req.params.id}` });
  });

  // API - BORROWING TRANSACTIONS
  app.get("/api/records", requireAuth, (req: Request, res: Response) => {
    return res.json(db.getRecords());
  });

  // Check out book (Borrow)
  app.post("/api/records/borrow", requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const { borrowerId, bookId, borrowDate, dueDate } = req.body;

    if (!borrowerId || !bookId || !borrowDate || !dueDate) {
      return res.status(400).json({ error: "Borrower ID, Book ID, Borrow Date and Due Date are required" });
    }

    // Verify Borrower
    const borrowers = db.getBorrowers();
    const borrower = borrowers.find(b => b.id.toLowerCase() === borrowerId.toLowerCase());
    if (!borrower) {
      return res.status(404).json({ error: `Borrower with ID "${borrowerId}" not found in the system` });
    }

    // Verify Book
    const books = db.getBooks();
    const bookIndex = books.findIndex(b => b.id === bookId);
    if (bookIndex === -1) {
      return res.status(404).json({ error: `Book with ID "${bookId}" not found` });
    }

    const book = books[bookIndex];
    if (book.availableStock <= 0) {
      return res.status(400).json({ error: `Book "${book.title}" is currently out of stock` });
    }

    // Prevent duplicate borrowing of the exact same book before returning
    const records = db.getRecords();
    const activeBorrow = records.find(
      r =>
        r.borrowerId.toLowerCase() === borrowerId.toLowerCase() &&
        r.bookId === bookId &&
        r.status !== BorrowStatus.RETURNED
    );

    if (activeBorrow) {
      return res.status(400).json({ error: `This borrower has already checked out a copy of "${book.title}" and has not yet returned it` });
    }

    // Decrease book stock
    book.availableStock -= 1;
    books[bookIndex] = book;
    db.saveBooks(books);

    // Save record
    const newRecord: BorrowRecord = {
      id: `BR-${2000 + records.length + 1}`,
      borrowerId: borrower.id,
      borrowerName: borrower.name,
      bookId: book.id,
      bookTitle: book.title,
      borrowDate,
      dueDate,
      fineAmount: 0,
      fineStatus: FineStatus.NONE,
      status: BorrowStatus.BORROWED
    };

    records.push(newRecord);
    db.saveRecords(records);

    db.addLog(
      req.user!.userId,
      req.user!.email,
      "BORROW_BOOK",
      `Student "${borrower.name}" borrow successful: "${book.title}"`
    );

    return res.status(201).json(newRecord);
  });

  // Return book
  app.post("/api/records/return", requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const { recordId, returnDate } = req.body;
    if (!recordId || !returnDate) {
      return res.status(400).json({ error: "Record ID and Return Date are required" });
    }

    const records = db.getRecords();
    const recIndex = records.findIndex(r => r.id === recordId);
    if (recIndex === -1) {
      return res.status(404).json({ error: "Borrowing record not found" });
    }

    const record = records[recIndex];
    if (record.status === BorrowStatus.RETURNED) {
      return res.status(400).json({ error: "This book copy was already checked in and returned" });
    }

    // Increase book stock
    const books = db.getBooks();
    const bookIndex = books.findIndex(b => b.id === record.bookId);
    if (bookIndex !== -1) {
      books[bookIndex].availableStock = Math.min(books[bookIndex].quantity, books[bookIndex].availableStock + 1);
      db.saveBooks(books);
    }

    // Fine calculations (₦100 per overdue day)
    const due = new Date(record.dueDate).getTime();
    const returned = new Date(returnDate).getTime();
    let calculatedFine = 0;
    
    if (returned > due) {
      const daysOverdue = Math.floor((returned - due) / (24 * 3600 * 1000));
      calculatedFine = daysOverdue * 100;
    }

    record.returnDate = returnDate;
    record.fineAmount = calculatedFine;
    record.fineStatus = calculatedFine > 0 ? FineStatus.UNPAID : FineStatus.NONE;
    record.status = BorrowStatus.RETURNED;

    records[recIndex] = record;
    db.saveRecords(records);

    db.addLog(
      req.user!.userId,
      req.user!.email,
      "RETURN_BOOK",
      `Book Returned: "${record.bookTitle}" by "${record.borrowerName}". Fine: ₦${calculatedFine}`
    );

    return res.json(record);
  });

  // Pay Overdue Fine
  app.post("/api/records/:id/pay-fine", requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const records = db.getRecords();
    const index = records.findIndex(r => r.id === req.params.id);

    if (index === -1) {
      return res.status(404).json({ error: "Borrowing record not found" });
    }

    const record = records[index];
    if (record.fineAmount <= 0) {
      return res.status(400).json({ error: "This record has no penalty fees" });
    }

    record.fineStatus = FineStatus.PAID;
    records[index] = record;
    db.saveRecords(records);

    db.addLog(
      req.user!.userId,
      req.user!.email,
      "PAY_FINE",
      `Fine of ₦${record.fineAmount} marked PAID on record ${record.id} for borrower "${record.borrowerName}"`
    );

    return res.json(record);
  });

  // API - DASHBOARD ANALYTICS & CHARTS
  app.get("/api/dashboard/stats", requireAuth, (req: Request, res: Response) => {
    const books = db.getBooks();
    const borrowers = db.getBorrowers();
    const categories = db.getCategories();
    const records = db.getRecords();

    // Core stats
    const totalBooks = books.reduce((sum, b) => sum + b.quantity, 0);
    const availableBooks = books.reduce((sum, b) => sum + b.availableStock, 0);
    const borrowedBooks = totalBooks - availableBooks;
    
    // Calculate actual overdue books
    const nowStr = new Date().toISOString().split("T")[0];
    const today = new Date(nowStr).getTime();
    
    const overdueBooks = records.filter(
      r => r.status === BorrowStatus.OVERDUE || 
      (r.status === BorrowStatus.BORROWED && new Date(r.dueDate).getTime() < today)
    ).length;

    const totalBorrowers = borrowers.length;
    const totalCategories = categories.length;

    // Charts: Books by Category Counts
    const booksByCategory = categories.map(cat => {
      const catBooks = books.filter(b => b.category.toLowerCase() === cat.name.toLowerCase());
      const count = catBooks.reduce((sum, b) => sum + b.quantity, 0);
      return { name: cat.name, value: count };
    });

    // Charts: Borrow Activity by Month
    // Parse records to list counts by month string e.g. "Jan", "Feb" etc.
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const monthlyBorrowMap: { [key: string]: number } = {};
    
    // Prepopulate past 6 months
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const mLabel = monthNames[d.getMonth()] + " " + String(d.getFullYear()).slice(-2);
      monthlyBorrowMap[mLabel] = 0;
    }

    records.forEach(r => {
      try {
        const bDate = new Date(r.borrowDate);
        const mLabel = monthNames[bDate.getMonth()] + " " + String(bDate.getFullYear()).slice(-2);
        if (mLabel in monthlyBorrowMap) {
          monthlyBorrowMap[mLabel] += 1;
        }
      } catch (e) {}
    });

    const monthlyBorrowing = Object.keys(monthlyBorrowMap).map(key => ({
      month: key,
      borrowed: monthlyBorrowMap[key]
    }));

    // Charts: Most Borrowed Books
    const bookBorrowCount: { [key: string]: { title: string; count: number } } = {};
    records.forEach(r => {
      if (!bookBorrowCount[r.bookId]) {
        bookBorrowCount[r.bookId] = { title: r.bookTitle, count: 0 };
      }
      bookBorrowCount[r.bookId].count += 1;
    });

    const mostBorrowedBooks = Object.keys(bookBorrowCount)
      .map(bId => ({
        id: bId,
        title: bookBorrowCount[bId].title,
        borrows: bookBorrowCount[bId].count
      }))
      .sort((a, b) => b.borrows - a.borrows)
      .slice(0, 5);

    // Recent activity logs list
    const recentActivity = records
      .slice()
      .reverse()
      .slice(0, 6)
      .map(rec => ({
        id: rec.id,
        borrowerName: rec.borrowerName,
        bookTitle: rec.bookTitle,
        borrowDate: rec.borrowDate,
        dueDate: rec.dueDate,
        status: rec.status,
        fineAmount: rec.fineAmount
      }));

    return res.json({
      stats: {
        totalBooks,
        availableBooks,
        borrowedBooks,
        overdueBooks,
        totalBorrowers,
        totalCategories
      },
      booksByCategory,
      monthlyBorrowing,
      mostBorrowedBooks,
      recentActivity
    });
  });

  // API - AUDIT LOGS
  app.get("/api/logs", requireAuth, (req: Request, res: Response) => {
    return res.json(db.getAuditLogs());
  });

  // API - CSV EXPORT REPORT DATA
  app.get("/api/reports/export", requireAuth, (req: Request, res: Response) => {
    const { type } = req.query;
    
    if (type === "inventory") {
      const books = db.getBooks();
      let csv = "Book ID,Title,Author,ISBN,Category,Publisher,Year,Total Quantity,Available Stock\n";
      books.forEach(b => {
        csv += `"${b.id}","${b.title.replace(/"/g, '""')}","${b.author.replace(/"/g, '""')}","${b.isbn}","${b.category}","${b.publisher.replace(/"/g, '""')}",${b.publicationYear},${b.quantity},${b.availableStock}\n`;
      });
      res.setHeader("Content-Type", "text/csv");
      res.setHeader("Content-Disposition", "attachment; filename=inventory_report.csv");
      return res.send(csv);
    } 
    
    if (type === "borrowers") {
      const borrowers = db.getBorrowers();
      let csv = "Student ID,Name,Department,Email,Phone,Address\n";
      borrowers.forEach(b => {
        csv += `"${b.id}","${b.name.replace(/"/g, '""')}","${b.department}","${b.email}","${b.phone}","${b.address.replace(/"/g, '""')}"\n`;
      });
      res.setHeader("Content-Type", "text/csv");
      res.setHeader("Content-Disposition", "attachment; filename=borrowers_report.csv");
      return res.send(csv);
    } 
    
    if (type === "history") {
      const records = db.getRecords();
      let csv = "Borrow ID,Borrower ID,Borrower Name,Book ID,Book Title,Borrow Date,Due Date,Return Date,Fine Amt (NGN),Fine Status,Status\n";
      records.forEach(r => {
        csv += `"${r.id}","${r.borrowerId}","${r.borrowerName.replace(/"/g, '""')}","${r.bookId}","${r.bookTitle.replace(/"/g, '""')}","${r.borrowDate}","${r.dueDate}","${r.returnDate || "N/A"}",${r.fineAmount},"${r.fineStatus}","${r.status}"\n`;
      });
      res.setHeader("Content-Type", "text/csv");
      res.setHeader("Content-Disposition", "attachment; filename=borrowing_history_report.csv");
      return res.send(csv);
    }

    if (type === "overdue") {
      const records = db.getRecords().filter(r => r.status === BorrowStatus.OVERDUE || (r.status === BorrowStatus.BORROWED && new Date(r.dueDate).getTime() < Date.now()));
      let csv = "Borrow ID,Borrower ID,Borrower Name,Book Title,Borrow Date,Due Date,Days Overdue,Calculated Fine (NGN)\n";
      records.forEach(r => {
        const d = Math.floor((Date.now() - new Date(r.dueDate).getTime()) / (24 * 3600 * 1000));
        csv += `"${r.id}","${r.borrowerId}","${r.borrowerName.replace(/"/g, '""')}","${r.bookTitle.replace(/"/g, '""')}","${r.borrowDate}","${r.dueDate}",${Math.max(0, d)},${r.fineAmount}\n`;
      });
      res.setHeader("Content-Type", "text/csv");
      res.setHeader("Content-Disposition", "attachment; filename=overdue_fines_report.csv");
      return res.send(csv);
    }

    return res.status(400).json({ error: "Invalid report type requested" });
  });

  // Vite middleware for development vs static asset delivery in production
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server fully operative on http://localhost:${PORT}`);
  });
}

startServer();
