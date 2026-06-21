const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;
const DB_PATH = path.join(__dirname, 'data', 'db.json');

app.use(express.json());
app.use(express.static(__dirname));

function readDB() {
  return JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'));
}

function writeDB(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
}

function nextId(items) {
  return items.length ? Math.max(...items.map(i => i.id)) + 1 : 1;
}

// ----- Books -----

app.get('/api/books', (req, res) => {
  const db = readDB();
  let books = db.books;
  const { search, category } = req.query;
  if (search) {
    const s = search.toLowerCase();
    books = books.filter(b =>
      b.name.toLowerCase().includes(s) ||
      b.author.toLowerCase().includes(s) ||
      b.category.toLowerCase().includes(s)
    );
  }
  if (category) {
    books = books.filter(b => b.category === category);
  }
  books.sort((a, b) => new Date(b.addedAt) - new Date(a.addedAt));
  res.json(books);
});

app.get('/api/books/:id', (req, res) => {
  const db = readDB();
  const id = parseInt(req.params.id, 10);
  const book = db.books.find(b => b.id === id);
  if (!book) return res.status(404).json({ error: 'Book not found' });
  res.json(book);
});

app.post('/api/books', (req, res) => {
  const db = readDB();
  const { name, author, category, copies, shelf } = req.body;
  if (!name || !author || !category) {
    return res.status(400).json({ error: 'name, author, and category are required' });
  }
  const book = {
    id: nextId(db.books), name, author, category,
    copies: copies || 1,
    shelf: shelf || '',
    isbn: req.body.isbn || '',
    addedAt: new Date().toISOString()
  };
  db.books.push(book);
  writeDB(db);
  res.status(201).json(book);
});

app.put('/api/books/:id', (req, res) => {
  const db = readDB();
  const id = parseInt(req.params.id, 10);
  const idx = db.books.findIndex(b => b.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Book not found' });
  const { name, author, category, copies, shelf, isbn } = req.body;
  if (name !== undefined) db.books[idx].name = name;
  if (author !== undefined) db.books[idx].author = author;
  if (category !== undefined) db.books[idx].category = category;
  if (copies !== undefined) db.books[idx].copies = copies;
  if (shelf !== undefined) db.books[idx].shelf = shelf;
  if (isbn !== undefined) db.books[idx].isbn = isbn;
  writeDB(db);
  res.json(db.books[idx]);
});

app.delete('/api/books/:id', (req, res) => {
  const db = readDB();
  const id = parseInt(req.params.id, 10);
  const idx = db.books.findIndex(b => b.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Book not found' });
  const deleted = db.books.splice(idx, 1)[0];
  writeDB(db);
  res.json(deleted);
});

// ----- Categories -----

app.get('/api/categories', (req, res) => {
  const db = readDB();
  res.json(db.categories);
});

app.post('/api/categories', (req, res) => {
  const db = readDB();
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'Category name is required' });
  if (db.categories.includes(name)) return res.status(409).json({ error: 'Category already exists' });
  db.categories.push(name);
  writeDB(db);
  res.status(201).json({ name });
});

app.delete('/api/categories/:name', (req, res) => {
  const db = readDB();
  const name = decodeURIComponent(req.params.name);
  const idx = db.categories.indexOf(name);
  if (idx === -1) return res.status(404).json({ error: 'Category not found' });
  db.categories.splice(idx, 1);
  writeDB(db);
  res.json({ name, deleted: true });
});

// ----- Donations -----

app.get('/api/donations', (req, res) => {
  const db = readDB();
  res.json(db.donations);
});

app.post('/api/donations', (req, res) => {
  const db = readDB();
  const { firstName, lastName, email, contact, address, city, booksCount, bookDetails } = req.body;
  if (!firstName || !lastName || !email || !contact || !address || !city) {
    return res.status(400).json({ error: 'All required fields must be filled' });
  }
  const donation = {
    id: nextId(db.donations),
    firstName, lastName, email, contact, address, city,
    booksCount: booksCount || 1,
    bookDetails: bookDetails || '',
    createdAt: new Date().toISOString()
  };
  db.donations.push(donation);
  writeDB(db);
  res.status(201).json(donation);
});

// ----- Borrows -----

app.get('/api/borrows', (req, res) => {
  const db = readDB();
  res.json(db.borrows);
});

app.post('/api/borrow', (req, res) => {
  const db = readDB();
  const { bookId, bookName, name, email, borrowDate, notes } = req.body;
  if (!bookId || !name || !email) {
    return res.status(400).json({ error: 'bookId, name, and email are required' });
  }
  const borrow = {
    id: nextId(db.borrows),
    bookId, bookName, name, email,
    borrowDate: borrowDate || '',
    notes: notes || '',
    createdAt: new Date().toISOString()
  };
  db.borrows.push(borrow);
  writeDB(db);
  res.status(201).json(borrow);
});

// ----- Contacts -----

app.get('/api/contacts', (req, res) => {
  const db = readDB();
  res.json(db.contacts);
});

app.post('/api/contact', (req, res) => {
  const db = readDB();
  const { name, email, subject, message } = req.body;
  if (!name || !email || !message) {
    return res.status(400).json({ error: 'name, email, and message are required' });
  }
  const contact = {
    id: nextId(db.contacts),
    name, email,
    subject: subject || '',
    message,
    createdAt: new Date().toISOString()
  };
  db.contacts.push(contact);
  writeDB(db);
  res.status(201).json(contact);
});

// ----- Book Content (e-reader) -----

app.get('/api/books/:id/content', (req, res) => {
  const db = readDB();
  const id = parseInt(req.params.id, 10);
  const book = db.books.find(b => b.id === id);
  if (!book) return res.status(404).json({ error: 'Book not found' });
  res.json({ id: book.id, name: book.name, author: book.author, content: book.content || 'No content available for this book.' });
});

// ----- Stats -----

app.get('/api/stats', (req, res) => {
  const db = readDB();
  res.json({
    totalBooks: db.books.length,
    totalCategories: db.categories.length,
    totalDonations: db.donations.length
  });
});

app.listen(PORT, () => {
  console.log(`AEC Knowledge Hub server running at http://localhost:${PORT}`);
});
