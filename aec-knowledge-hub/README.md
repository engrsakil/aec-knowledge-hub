# AEC Knowledge Hub

A digital library management system with an online catalogue, integrated e-reader, book borrowing, donation intake, contact forms, and an admin panel.

## Built With

| Layer | Technology |
|-------|-----------|
| **Backend** | [Node.js](https://nodejs.org/) with [Express](https://expressjs.com/) |
| **Frontend** | Vanilla JavaScript (SPA with hash-based routing) |
| **Styling** | [Tailwind CSS](https://tailwindcss.com/) (via CDN) |
| **Icons** | [Lucide](https://lucide.dev/) (via CDN) |
| **Data** | JSON file (`data/db.json`) |

## How It Works

The app is a Single-Page Application (SPA) with a RESTful backend:

```
Browser (index.html + app.js)  <-->  Express Server (server.js)  <-->  data/db.json
```

### Backend API (port 5000)

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/api/books` | List all books (search, filter by category) |
| GET | `/api/books/:id` | Get a single book |
| POST | `/api/books` | Add a new book |
| PUT | `/api/books/:id` | Update a book |
| DELETE | `/api/books/:id` | Delete a book |
| GET | `/api/books/:id/content` | Get book content for the e-reader |
| GET/POST | `/api/categories` | List/add categories |
| DELETE | `/api/categories/:name` | Delete a category |
| GET/POST | `/api/donations` | List/add book donations |
| GET/POST | `/api/borrow` | List/add borrow requests |
| GET/POST | `/api/contact` | List/add contact messages |
| GET | `/api/stats` | Get aggregate stats |

### Frontend Features

- **Hash-based routing** — pages like `#home`, `#books`, `#reader/1`, `#admin`
- **Book catalogue** — browse, search, filter by category/author, sort, paginate
- **E-reader** — paginated reading with adjustable font size, dark mode, progress bar, keyboard navigation
- **Admin panel** — manage books, categories, and view donations (password: `admin123`)
- **Dark mode** — persisted to localStorage
- **Donations & borrowing** — users can submit requests

## Getting Started

```bash
# Install dependencies
npm install

# Start the server
node server.js

# Open in browser
# http://localhost:5000
```

## Project Structure

```
aec-knowledge-hub/
├── index.html          -- SPA entry point
├── server.js           -- Express server + REST API
├── package.json        -- Node.js config
├── assets/
│   ├── Favicons/
│   ├── logos/
│   └── js/app.js       -- Frontend SPA logic
├── data/
│   └── db.json         -- JSON database (45 seed books)
└── public/
    └── donate-book.html
```
