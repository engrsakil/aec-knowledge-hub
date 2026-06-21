/* ===== AEC Knowledge Hub - Complete SPA Frontend ===== */

// ----- State -----
const state = {
  page: 'home',
  books: [],
  categories: [],
  stats: {},
  donations: [],
  searchQuery: '',
  categoryFilter: '',
  authorFilter: '',
  sortBy: 'title-asc',
  currentPage: 1,
  perPage: 10,
  isAdmin: sessionStorage.getItem('isAdmin') === 'true',
  adminTab: 'books',
  darkMode: localStorage.getItem('darkMode') === 'true',
  selectedBook: null
};

// ----- DOM shortcuts -----
const $ = id => document.getElementById(id);
const app = $('app');
const toast = $('toast');
const modal = $('modal');
const modalContent = $('modalContent');
const loader = $('loader');

// ----- API -----
async function api(path, opts = {}) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json', ...opts.headers },
    ...opts
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || 'Request failed');
  }
  return res.json();
}

// ----- Toast -----
function showToast(msg, type) {
  const isSuccess = type !== 'error';
  toast.textContent = msg;
  toast.className =
    'fixed bottom-6 left-1/2 -translate-x-1/2 z-[100] px-5 py-3 rounded-xl shadow-lg text-sm font-semibold transition-all duration-300 max-w-md text-center ' +
    (isSuccess
      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800'
      : 'bg-red-50 text-red-800 border border-red-200 dark:bg-red-900/40 dark:text-red-300 dark:border-red-800');
  toast.classList.remove('hidden', 'opacity-0');
  toast.classList.add('opacity-100');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => {
    toast.classList.add('opacity-0');
    setTimeout(() => toast.classList.add('hidden'), 300);
  }, 3200);
}

function showLoader() { loader.classList.remove('hidden'); }
function hideLoader() { loader.classList.add('hidden'); }

// ----- Modal -----
function openModal(html) {
  modalContent.innerHTML = html;
  modal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  lucide.createIcons(modalContent);
  setTimeout(() => {
    if ($('borrowForm')) $('borrowForm').addEventListener('submit', handleBorrow);
  }, 50);
}

function closeModal() {
  modal.classList.add('hidden');
  document.body.style.overflow = '';
  state.selectedBook = null;
}

$('modalOverlay').addEventListener('click', closeModal);
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

// ----- Escaping -----
function esc(s) {
  if (typeof s !== 'string') return s;
  const d = document.createElement('div');
  d.textContent = s;
  return d.innerHTML;
}

// ----- Dark Mode -----
function toggleDark() {
  state.darkMode = !state.darkMode;
  localStorage.setItem('darkMode', state.darkMode);
  document.documentElement.classList.toggle('dark', state.darkMode);
}

// ----- Navigation -----
function navigate(hash) {
  const page = (hash || '#home').replace('#', '') || 'home';
  if (page.startsWith('book/')) {
    state.page = 'book-detail';
    state.selectedBook = parseInt(page.split('/')[1]);
  } else if (page.startsWith('reader/')) {
    state.page = 'reader';
    state.selectedBook = parseInt(page.split('/')[1]);
    readerPage = 1;
  } else {
    state.page = page;
  }
  renderPage();
  window.scrollTo(0, 0);
  $('mobileMenu')?.classList.add('hidden');
}

window.addEventListener('hashchange', () => navigate(window.location.hash));

function updateNav() {
  const current =
    state.page === 'book-detail' ? 'books' :
    ['admin', 'home', 'books', 'categories', 'contact'].includes(state.page) ? state.page : null;
  document.querySelectorAll('.nav-link').forEach(a => {
    const p = a.dataset.page;
    a.classList.toggle('bg-gray-100', p === current);
    a.classList.toggle('dark:bg-gray-800', p === current);
    a.classList.toggle('text-gray-900', p === current);
    a.classList.toggle('dark:text-white', p === current);
    if (p !== current) {
      a.classList.remove('bg-gray-100', 'dark:bg-gray-800', 'text-gray-900', 'dark:text-white');
    }
  });
}

// ----- Borrow handler -----
async function handleBorrow(e) {
  e.preventDefault();
  const data = {
    bookId: state.selectedBook?.id || state.selectedBook,
    bookName: state.selectedBook?.name || '',
    name: $('borrowName')?.value.trim(),
    email: $('borrowEmail')?.value.trim(),
    borrowDate: $('borrowDate')?.value || '',
    notes: $('borrowNotes')?.value.trim() || ''
  };
  if (!data.name || !data.email) { showToast('Please fill required fields', 'error'); return; }
  try {
    await api('/api/borrow', { method: 'POST', body: JSON.stringify(data) });
    showToast('Borrow request submitted!');
    closeModal();
  } catch (err) { showToast(err.message, 'error'); }
}

// ===== RENDER =====
async function renderPage() {
  try {
    showLoader();
    await Promise.all([
      fetch('/api/books').then(r => r.json()).then(d => state.books = d).catch(() => {}),
      fetch('/api/categories').then(r => r.json()).then(d => state.categories = d).catch(() => {}),
      fetch('/api/stats').then(r => r.json()).then(d => state.stats = d).catch(() => {}),
      state.isAdmin || state.page === 'admin'
        ? fetch('/api/donations').then(r => r.json()).then(d => state.donations = d).catch(() => {})
        : Promise.resolve()
    ]);
    document.documentElement.classList.remove('reader-dark');
    switch (state.page) {
      case 'home': renderHome(); break;
      case 'books': renderBooks(); break;
      case 'categories': renderCategories(); break;
      case 'admin': renderAdmin(); break;
      case 'contact': renderContact(); break;
      case 'reader':
        renderReader(state.selectedBook);
        break;
      case 'book-detail':
        const book = state.books.find(b => b.id === state.selectedBook);
        if (book) { state.selectedBook = book; renderBookDetail(book); }
        else navigate('#books');
        break;
      default: renderHome();
    }
    updateNav();
    lucide.createIcons();
  } catch (err) {
    app.innerHTML =
      '<div class="max-w-md mx-auto px-4 py-20 text-center"><i data-lucide="wifi-off" class="h-12 w-12 text-gray-300 dark:text-gray-600 mx-auto mb-4"></i><h2 class="text-xl font-bold text-gray-900 dark:text-white">Connection Error</h2><p class="text-sm text-gray-500 dark:text-gray-400 mt-2">Could not reach the server. Make sure the backend is running.</p><button onclick="location.reload()" class="mt-4 px-6 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 transition-colors">Retry</button></div>';
    lucide.createIcons();
  } finally {
    hideLoader();
  }
}

// ======================== HOME ========================
function renderHome() {
  const recent = state.books.slice(0, 5);
  app.innerHTML = `
    <section class="relative overflow-hidden bg-gradient-to-br from-primary-600 via-primary-700 to-indigo-900 dark:from-gray-900 dark:via-gray-900 dark:to-gray-950 text-white">
      <div class="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(255,255,255,0.12),transparent_50%)]"></div>
      <div class="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24 lg:py-28">
        <div class="text-center max-w-3xl mx-auto">
          <span class="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider mb-6 border border-white/10">
            <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>Digital Library Platform
          </span>
          <h1 class="text-4xl sm:text-5xl md:text-7xl font-black tracking-tight leading-tight">AEC Knowledge Hub</h1>
          <p class="mt-4 text-lg sm:text-xl text-white/70 font-light max-w-xl mx-auto">Discover. Learn. Grow. Your gateway to knowledge.</p>
          <div class="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            <a href="#books" class="inline-flex items-center gap-2 bg-white text-primary-700 font-bold px-7 py-3.5 rounded-xl shadow-xl hover:bg-gray-100 transition-colors text-sm">
              <i data-lucide="book-open" class="h-5 w-5"></i>Browse Catalogue
            </a>
            <a href="#contact" class="inline-flex items-center gap-2 bg-white/10 border border-white/20 font-semibold px-7 py-3.5 rounded-xl hover:bg-white/20 transition-colors text-sm backdrop-blur-sm">
              <i data-lucide="message-circle" class="h-5 w-5"></i>Contact Us
            </a>
          </div>
        </div>
      </div>
      <div class="absolute bottom-0 left-0 right-0 h-20 bg-gradient-to-t from-gray-50 dark:from-gray-950"></div>
    </section>

    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 relative z-10">
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 md:gap-6">
        ${statCard('Books', state.stats.totalBooks || 0, 'book-open', 'primary')}
        ${statCard('Categories', state.stats.totalCategories || 0, 'layers', 'emerald')}
        ${statCard('Donations', state.stats.totalDonations || 0, 'heart', 'rose')}
      </div>
    </section>

    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
      <div class="relative mb-8">
        <i data-lucide="search" class="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 h-5 w-5 pointer-events-none"></i>
        <input type="text" id="homeSearch" placeholder="Search books by title, author, or category..."
          class="w-full pl-12 pr-4 py-3.5 rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 shadow-lg focus:ring-2 focus:ring-primary-400 focus:border-transparent outline-none text-base">
      </div>
    </section>

    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
      <div class="flex items-center justify-between mb-6">
        <h2 class="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">Recently Added</h2>
        <a href="#books" class="text-sm font-semibold text-primary-600 dark:text-primary-400 hover:underline">View all &rarr;</a>
      </div>
      ${recent.length
        ? '<div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-5">' + recent.map(bookCard).join('') + '</div>'
        : '<p class="text-center py-12 text-gray-500 dark:text-gray-400">No books available yet.</p>'}
    </section>
  `;
  $('homeSearch')?.addEventListener('keydown', e => {
    if (e.key === 'Enter') { state.searchQuery = e.target.value; navigate('#books'); }
  });
}

function statCard(label, value, icon, color) {
  const cls = {
    primary: 'bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400',
    emerald: 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400',
    rose: 'bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400'
  }[color] || 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400';
  return `<div class="bg-white dark:bg-gray-800 rounded-2xl shadow-md border border-gray-100 dark:border-gray-700 p-5 flex items-center gap-4 transition hover:shadow-lg">
    <div class="w-12 h-12 rounded-xl ${cls} flex items-center justify-center shrink-0"><i data-lucide="${icon}" class="h-6 w-6"></i></div>
    <div><p class="text-2xl font-bold text-gray-900 dark:text-white">${value}</p><p class="text-xs text-gray-500 dark:text-gray-400">${label}</p></div>
  </div>`;
}

function bookCard(book) {
  const img = book.cover ? `<img src="${esc(book.cover)}" alt="${esc(book.name)}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" loading="lazy">` : `<i data-lucide="book-open" class="h-10 w-10 text-primary-300 dark:text-primary-600 group-hover:scale-110 transition-transform"></i>`;
  return `<div onclick="navigate('#book/${book.id}')" class="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden cursor-pointer transition-all hover:shadow-md hover:-translate-y-0.5 group">
    <div class="h-36 bg-gradient-to-br from-primary-50 to-indigo-50 dark:from-primary-900/30 dark:to-indigo-900/30 flex items-center justify-center overflow-hidden">${img}</div>
    <div class="p-4">
      <span class="inline-block px-2 py-0.5 rounded-md text-[10px] font-semibold bg-primary-100 dark:bg-primary-900/40 text-primary-700 dark:text-primary-300 mb-2 uppercase tracking-wider">${esc(book.category)}</span>
      <h3 class="font-semibold text-sm text-gray-900 dark:text-white line-clamp-2">${esc(book.name)}</h3>
      <p class="text-xs text-gray-500 dark:text-gray-400 mt-1">${esc(book.author)}</p>
    </div>
  </div>`;
}

// ======================== BOOKS ========================
function renderBooks() {
  let filtered = [...state.books];
  const q = state.searchQuery.toLowerCase();
  if (q) filtered = filtered.filter(b => b.name.toLowerCase().includes(q) || b.author.toLowerCase().includes(q) || b.category.toLowerCase().includes(q));
  if (state.categoryFilter) filtered = filtered.filter(b => b.category === state.categoryFilter);
  if (state.authorFilter) { const a = state.authorFilter.toLowerCase(); filtered = filtered.filter(b => b.author.toLowerCase().includes(a)); }
  switch (state.sortBy) {
    case 'title-asc': filtered.sort((a, b) => a.name.localeCompare(b.name)); break;
    case 'title-desc': filtered.sort((a, b) => b.name.localeCompare(a.name)); break;
    case 'author-asc': filtered.sort((a, b) => a.author.localeCompare(b.author)); break;
    case 'author-desc': filtered.sort((a, b) => b.author.localeCompare(b.author)); break;
  }
  const totalPages = Math.ceil(filtered.length / state.perPage) || 1;
  const pg = state.currentPage;
  const start = (pg - 1) * state.perPage;
  const paged = filtered.slice(start, start + state.perPage);

  app.innerHTML = `<div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
    <h1 class="text-3xl font-bold text-gray-900 dark:text-white mb-6">Browse Books</h1>
    <div class="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-4 sm:p-6 mb-8">
      <div class="flex flex-col sm:flex-row gap-3 mb-4">
        <div class="relative flex-1">
          <i data-lucide="search" class="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4 pointer-events-none"></i>
          <input type="text" id="bs" placeholder="Search books..." value="${esc(state.searchQuery)}"
            class="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-primary-500 outline-none text-sm">
        </div>
        <input type="text" id="ba" placeholder="Filter by author..." value="${esc(state.authorFilter)}"
          class="sm:w-56 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-primary-500 outline-none text-sm">
        <select id="ss" class="sm:w-44 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-primary-500 outline-none text-sm">
          <option value="title-asc"${state.sortBy==='title-asc'?' selected':''}>Title A-Z</option>
          <option value="title-desc"${state.sortBy==='title-desc'?' selected':''}>Title Z-A</option>
          <option value="author-asc"${state.sortBy==='author-asc'?' selected':''}>Author A-Z</option>
          <option value="author-desc"${state.sortBy==='author-desc'?' selected':''}>Author Z-A</option>
        </select>
      </div>
      <div class="flex flex-wrap gap-2 scrollbar-thin overflow-x-auto pb-1">
        <button class="fp px-4 py-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap ${!state.categoryFilter ? 'bg-primary-600 text-white shadow-sm' : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'}" data-cat="">All</button>
        ${state.categories.map(c => `<button class="fp px-4 py-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap ${state.categoryFilter===c ? 'bg-primary-600 text-white shadow-sm' : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'}" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}
      </div>
    </div>
    <p class="text-sm text-gray-500 dark:text-gray-400 mb-4">${paged.length} of ${filtered.length} books</p>
    ${paged.length
      ? `<div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">${paged.map(bookCard).join('')}</div>`
      : `<div class="text-center py-16"><i data-lucide="book-x" class="h-14 w-14 text-gray-300 dark:text-gray-600 mx-auto mb-4"></i><p class="text-gray-500 dark:text-gray-400">No books found</p></div>`}
    ${totalPages > 1 ? pagination(totalPages, pg) : ''}
  </div>`;

  bindBooksEvents();
}

function bindBooksEvents() {
  $('bs')?.addEventListener('input', e => { state.searchQuery = e.target.value; state.currentPage = 1; renderBooks(); });
  $('ba')?.addEventListener('input', e => { state.authorFilter = e.target.value; state.currentPage = 1; renderBooks(); });
  $('ss')?.addEventListener('change', e => { state.sortBy = e.target.value; renderBooks(); });
  document.querySelectorAll('.fp').forEach(b => b.addEventListener('click', () => {
    state.categoryFilter = b.dataset.cat; state.currentPage = 1; renderBooks();
  }));
  document.querySelectorAll('.pb').forEach(b => b.addEventListener('click', () => {
    state.currentPage = parseInt(b.dataset.pg); renderBooks(); window.scrollTo(0, 0);
  }));
}

function pagination(total, cur) {
  let html = '<div class="flex items-center justify-center gap-1.5 mt-8">';
  if (cur > 1) html += `<button class="pb px-3.5 py-2 rounded-xl text-sm font-medium bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors" data-pg="${cur-1}">&larr; Prev</button>`;
  for (let i = 1; i <= total; i++) {
    if (i === cur || i === 1 || i === total || Math.abs(i - cur) <= 2) {
      html += `<button class="pb px-3.5 py-2 rounded-xl text-sm font-medium transition-colors ${i===cur ? 'bg-primary-600 text-white shadow-sm' : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'}" data-pg="${i}">${i}</button>`;
    } else if (Math.abs(i - cur) === 3 || (i === cur - 3) || (i === cur + 3)) {
      html += '<span class="px-1 text-gray-400">...</span>';
    }
  }
  if (cur < total) html += `<button class="pb px-3.5 py-2 rounded-xl text-sm font-medium bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors" data-pg="${cur+1}">Next &rarr;</button>`;
  return html + '</div>';
}

// ======================== CATEGORIES ========================
function renderCategories() {
  const counts = {};
  state.books.forEach(b => { counts[b.category] = (counts[b.category] || 0) + 1; });
  state.categories.forEach(c => { if (!counts[c]) counts[c] = 0; });
  const iconMap = {
    Programming: 'code', Fiction: 'book-open', Science: 'flask-conical', History: 'scroll',
    Mathematics: 'sigma', Engineering: 'settings', Philosophy: 'brain', Biology: 'dna',
    Physics: 'atom', Art: 'palette'
  };
  app.innerHTML = `<div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
    <h1 class="text-3xl font-bold text-gray-900 dark:text-white mb-8">Categories</h1>
    <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
      ${state.categories.map(c => {
        const count = counts[c] || 0;
        const icon = iconMap[c] || 'folder';
        return `<div onclick="state.categoryFilter='${esc(c)}'; navigate('#books')" class="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-6 cursor-pointer transition-all hover:shadow-md hover:-translate-y-0.5 group">
          <div class="w-11 h-11 rounded-xl bg-primary-50 dark:bg-primary-900/30 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
            <i data-lucide="${icon}" class="h-5.5 w-5.5 text-primary-600 dark:text-primary-400"></i>
          </div>
          <h3 class="text-lg font-bold text-gray-900 dark:text-white">${esc(c)}</h3>
          <p class="text-sm text-gray-500 dark:text-gray-400">${count} book${count !== 1 ? 's' : ''}</p>
        </div>`;
      }).join('')}
    </div>
  </div>`;
}

// ======================== ADMIN ========================
function renderAdmin() {
  if (!state.isAdmin) {
    app.innerHTML = `<div class="max-w-xs mx-auto px-4 py-20">
      <div class="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 p-8 text-center">
        <i data-lucide="shield" class="h-10 w-10 text-primary-600 dark:text-primary-400 mx-auto mb-4"></i>
        <h2 class="text-xl font-bold text-gray-900 dark:text-white">Admin Access</h2>
        <p class="text-sm text-gray-500 dark:text-gray-400 mt-1 mb-5">Enter password to continue</p>
        <input type="password" id="ap" placeholder="Password" class="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-primary-500 outline-none text-sm mb-3">
        <button id="al" class="w-full bg-primary-600 hover:bg-primary-700 text-white font-semibold py-2.5 rounded-xl transition-colors text-sm">Login</button>
        <p class="text-xs text-gray-400 mt-3">Default: admin123</p>
      </div>
    </div>`;
    const login = () => {
      if ($('ap').value === 'admin123') { state.isAdmin = true; sessionStorage.setItem('isAdmin', 'true'); renderPage(); }
      else showToast('Incorrect password', 'error');
    };
    $('al')?.addEventListener('click', login);
    $('ap')?.addEventListener('keydown', e => { if (e.key === 'Enter') login(); });
    return;
  }
  const tabs = [
    { id: 'books', label: 'Books', icon: 'book-open' },
    { id: 'add', label: 'Add Book', icon: 'plus-circle' },
    { id: 'categories', label: 'Categories', icon: 'layers' },
    { id: 'donations', label: 'Donations', icon: 'heart' }
  ];
  app.innerHTML = `<div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
    <div class="flex items-center justify-between mb-6">
      <h1 class="text-3xl font-bold text-gray-900 dark:text-white">Admin Panel</h1>
      <button id="alo" class="px-4 py-2 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-xl transition-colors">Logout</button>
    </div>
    <div class="flex gap-2 mb-6 overflow-x-auto scrollbar-thin pb-1">
      ${tabs.map(t => `<button class="at px-4 py-2 rounded-xl text-sm font-semibold transition-all whitespace-nowrap ${state.adminTab===t.id ? 'bg-primary-600 text-white shadow-sm' : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'}" data-tab="${t.id}"><i data-lucide="${t.icon}" class="h-4 w-4 inline mr-1.5"></i>${t.label}</button>`).join('')}
    </div>
    <div id="ac">${adminTabContent()}</div>
  </div>`;
  document.querySelectorAll('.at').forEach(b => b.addEventListener('click', () => { state.adminTab = b.dataset.tab; renderAdmin(); }));
  $('alo')?.addEventListener('click', () => { state.isAdmin = false; sessionStorage.removeItem('isAdmin'); renderAdmin(); });
  bindAdminEvents();
}

function adminTabContent() {
  switch (state.adminTab) {
    case 'books':
      return `<div class="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
        <div class="overflow-x-auto"><table class="w-full text-sm">
          <thead class="bg-gray-50 dark:bg-gray-700/50"><tr>
            <th class="text-left px-5 py-3.5 font-semibold text-gray-900 dark:text-white">Title</th>
            <th class="text-left px-5 py-3.5 font-semibold text-gray-900 dark:text-white">Author</th>
            <th class="text-left px-5 py-3.5 font-semibold text-gray-900 dark:text-white hidden sm:table-cell">Category</th>
            <th class="text-left px-5 py-3.5 font-semibold text-gray-900 dark:text-white hidden md:table-cell">Copies</th>
            <th class="text-right px-5 py-3.5 font-semibold text-gray-900 dark:text-white">Actions</th>
          </tr></thead>
          <tbody>${state.books.map(b => `<tr class="border-t border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/30">
            <td class="px-5 py-3.5 font-medium text-gray-900 dark:text-white">${esc(b.name)}</td>
            <td class="px-5 py-3.5 text-gray-600 dark:text-gray-400">${esc(b.author)}</td>
            <td class="px-5 py-3.5 hidden sm:table-cell"><span class="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-primary-100 dark:bg-primary-900/40 text-primary-700 dark:text-primary-300 uppercase tracking-wider">${esc(b.category)}</span></td>
            <td class="px-5 py-3.5 text-gray-600 dark:text-gray-400 hidden md:table-cell">${b.copies || 1}</td>
            <td class="px-5 py-3.5 text-right">
              <button class="aeb px-2.5 py-1.5 text-xs font-semibold text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/30 rounded-lg transition-colors" data-id="${b.id}">Edit</button>
              <button class="adb px-2.5 py-1.5 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors ml-1" data-id="${b.id}">Delete</button>
            </td>
          </tr>`).join('')}</tbody>
        </table></div>
      </div>`;
    case 'add':
      return `<div class="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-6 max-w-xl">
        <h3 class="text-lg font-bold text-gray-900 dark:text-white mb-5">${$('abf')?.dataset.editId ? 'Update Book' : 'Add New Book'}</h3>
        <form id="abf" class="space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div><label class="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5 uppercase tracking-wider">Title *</label><input type="text" id="abt" required class="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-primary-500 outline-none text-sm"></div>
            <div><label class="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5 uppercase tracking-wider">Author *</label><input type="text" id="aba" required class="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-primary-500 outline-none text-sm"></div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div><label class="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5 uppercase tracking-wider">Category *</label>
              <select id="abc" required class="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-primary-500 outline-none text-sm">
                <option value="">Select</option>${state.categories.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}
              </select></div>
            <div><label class="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5 uppercase tracking-wider">Copies</label><input type="number" id="abcp" value="1" min="1" class="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-primary-500 outline-none text-sm"></div>
            <div><label class="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5 uppercase tracking-wider">Shelf</label><input type="text" id="absh" placeholder="A-12" class="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-primary-500 outline-none text-sm"></div>
          </div>
          <div class="flex gap-3">
            <button type="submit" class="bg-primary-600 hover:bg-primary-700 text-white font-semibold py-2.5 px-6 rounded-xl transition-colors text-sm">${$('abf')?.dataset.editId ? 'Update' : 'Add'} Book</button>
            ${$('abf')?.dataset.editId ? `<button type="button" id="cae" class="px-4 py-2.5 text-sm font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-xl transition-colors">Cancel</button>` : ''}
          </div>
        </form>
      </div>`;
    case 'categories':
      return `<div class="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-6 max-w-lg">
        <h3 class="text-lg font-bold text-gray-900 dark:text-white mb-5">Manage Categories</h3>
        <form id="acf" class="flex gap-2 mb-5">
          <input type="text" id="nc" placeholder="New category name" required class="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-primary-500 outline-none text-sm">
          <button type="submit" class="bg-primary-600 hover:bg-primary-700 text-white font-semibold px-5 py-2.5 rounded-xl transition-colors text-sm">Add</button>
        </form>
        <div class="space-y-1.5">${state.categories.map(c => {
          const cnt = state.books.filter(b => b.category === c).length;
          return `<div class="flex items-center justify-between px-4 py-3 bg-gray-50 dark:bg-gray-700/30 rounded-xl">
            <span class="font-medium text-gray-900 dark:text-white text-sm">${esc(c)} <span class="text-gray-400 dark:text-gray-500 font-normal">(${cnt})</span></span>
            <button class="dcb px-2.5 py-1.5 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors" data-cat="${esc(c)}">Delete</button>
          </div>`;
        }).join('')}</div>
      </div>`;
    case 'donations':
      return `<div class="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
        <div class="overflow-x-auto"><table class="w-full text-sm">
          <thead class="bg-gray-50 dark:bg-gray-700/50"><tr>
            <th class="text-left px-5 py-3.5 font-semibold text-gray-900 dark:text-white">Donor</th>
            <th class="text-left px-5 py-3.5 font-semibold text-gray-900 dark:text-white hidden sm:table-cell">Email</th>
            <th class="text-left px-5 py-3.5 font-semibold text-gray-900 dark:text-white hidden md:table-cell">City</th>
            <th class="text-left px-5 py-3.5 font-semibold text-gray-900 dark:text-white">Books</th>
            <th class="text-left px-5 py-3.5 font-semibold text-gray-900 dark:text-white hidden md:table-cell">Date</th>
          </tr></thead>
          <tbody>${state.donations.length === 0
            ? '<tr><td colspan="5" class="px-5 py-12 text-center text-gray-500 dark:text-gray-400">No donations yet</td></tr>'
            : state.donations.map(d => `<tr class="border-t border-gray-100 dark:border-gray-700">
              <td class="px-5 py-3.5 font-medium text-gray-900 dark:text-white">${esc(d.firstName)} ${esc(d.lastName)}</td>
              <td class="px-5 py-3.5 text-gray-600 dark:text-gray-400 hidden sm:table-cell">${esc(d.email)}</td>
              <td class="px-5 py-3.5 text-gray-600 dark:text-gray-400 hidden md:table-cell">${esc(d.city)}</td>
              <td class="px-5 py-3.5 text-gray-600 dark:text-gray-400">${d.booksCount || 1}</td>
              <td class="px-5 py-3.5 text-gray-600 dark:text-gray-400 hidden md:table-cell">${d.createdAt ? new Date(d.createdAt).toLocaleDateString() : '-'}</td>
            </tr>`).join('')}
          </tbody>
        </table></div>
      </div>`;
    default: return '';
  }
}

function bindAdminEvents() {
  document.querySelectorAll('.aeb').forEach(b => b.addEventListener('click', () => {
    const book = state.books.find(x => x.id === parseInt(b.dataset.id));
    if (!book) return;
    const form = document.getElementById('abf');
    if (form) form.dataset.editId = book.id;
    state.adminTab = 'add';
    renderAdmin();
    setTimeout(() => {
      if ($('abt')) $('abt').value = book.name;
      if ($('aba')) $('aba').value = book.author;
      if ($('abc')) $('abc').value = book.category;
      if ($('abcp')) $('abcp').value = book.copies || 1;
      if ($('absh')) $('absh').value = book.shelf || '';
    }, 50);
  }));
  document.querySelectorAll('.adb').forEach(b => b.addEventListener('click', async () => {
    if (!confirm('Delete this book?')) return;
    try { await api(`/api/books/${b.dataset.id}`, { method: 'DELETE' }); showToast('Book deleted'); renderPage(); }
    catch (e) { showToast(e.message, 'error'); }
  }));
  $('abf')?.addEventListener('submit', async e => {
    e.preventDefault();
    const data = {
      name: $('abt').value.trim(), author: $('aba').value.trim(),
      category: $('abc').value, copies: parseInt($('abcp').value, 10) || 1,
      shelf: $('absh').value.trim()
    };
    if (!data.name || !data.author || !data.category) { showToast('Fill required fields', 'error'); return; }
    try {
      const editId = e.target.dataset.editId;
      if (editId) { await api(`/api/books/${editId}`, { method: 'PUT', body: JSON.stringify(data) }); showToast('Book updated'); }
      else { await api('/api/books', { method: 'POST', body: JSON.stringify(data) }); showToast('Book added'); }
      renderPage();
    } catch (err) { showToast(err.message, 'error'); }
  });
  $('cae')?.addEventListener('click', () => { state.adminTab = 'books'; renderAdmin(); });
  $('acf')?.addEventListener('submit', async e => {
    e.preventDefault();
    const name = $('nc').value.trim();
    if (!name) return;
    try { await api('/api/categories', { method: 'POST', body: JSON.stringify({ name }) }); showToast('Category added'); renderPage(); }
    catch (err) { showToast(err.message, 'error'); }
  });
  document.querySelectorAll('.dcb').forEach(b => b.addEventListener('click', async () => {
    if (!confirm(`Delete category "${b.dataset.cat}"?`)) return;
    try { await api(`/api/categories/${encodeURIComponent(b.dataset.cat)}`, { method: 'DELETE' }); showToast('Category deleted'); renderPage(); }
    catch (err) { showToast(err.message, 'error'); }
  }));
}

// ======================== BOOK DETAIL (Modal) ========================
function renderBookDetail(book) {
  const qrUrl = `${window.location.origin}${window.location.pathname}#book/${book.id}`;
  const coverImg = book.cover ? `<img src="${esc(book.cover)}" alt="${esc(book.name)}" class="w-full h-48 sm:h-56 object-cover rounded-xl" loading="lazy">` : '<div class="w-full h-48 sm:h-56 bg-gradient-to-br from-primary-50 to-indigo-50 dark:from-primary-900/30 dark:to-indigo-900/30 rounded-xl flex items-center justify-center"><i data-lucide="book-open" class="h-12 w-12 text-primary-300 dark:text-primary-600"></i></div>';
  openModal(`<div class="p-6 sm:p-8">
    <div class="flex justify-between items-start mb-4">
      <div>
        <span class="px-2.5 py-1 rounded-md text-[10px] font-semibold bg-primary-100 dark:bg-primary-900/40 text-primary-700 dark:text-primary-300 uppercase tracking-wider">${esc(book.category)}</span>
        <h2 class="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mt-3">${esc(book.name)}</h2>
        <p class="text-base text-gray-500 dark:text-gray-400 mt-1">by ${esc(book.author)}</p>
      </div>
      <button onclick="closeModal()" class="w-8 h-8 rounded-xl bg-gray-100 dark:bg-gray-700 flex items-center justify-center hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors shrink-0"><i data-lucide="x" class="h-4 w-4 text-gray-500"></i></button>
    </div>
    ${coverImg}
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-5 my-6">
      <div class="space-y-3">
        <div class="grid grid-cols-2 gap-3">
          <div class="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-4"><p class="text-[10px] uppercase tracking-wider text-gray-500 dark:text-gray-400 font-semibold">Copies</p><p class="text-lg font-bold text-gray-900 dark:text-white mt-1">${book.copies || 1}</p></div>
          <div class="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-4"><p class="text-[10px] uppercase tracking-wider text-gray-500 dark:text-gray-400 font-semibold">Shelf</p><p class="text-lg font-bold text-gray-900 dark:text-white mt-1">${book.shelf || 'N/A'}</p></div>
        </div>
        <div class="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-4"><p class="text-[10px] uppercase tracking-wider text-gray-500 dark:text-gray-400 font-semibold">ISBN</p><p class="text-base font-bold text-gray-900 dark:text-white mt-1">${book.isbn || 'N/A'}</p></div>
        <button onclick="closeModal(); navigate('#reader/${book.id}')" class="w-full bg-primary-600 hover:bg-primary-700 text-white font-bold py-3 rounded-xl transition-colors text-sm flex items-center justify-center gap-2"><i data-lucide="book-open" class="h-4 w-4"></i>Read Online</button>
      </div>
      <div class="flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-700/50 rounded-xl p-5">
        <p class="text-[10px] uppercase tracking-wider text-gray-500 dark:text-gray-400 font-semibold mb-3">QR Code</p>
        <div id="qrcode"></div>
      </div>
    </div>
    <div class="border-t border-gray-100 dark:border-gray-700 pt-6">
      <h3 class="text-base font-bold text-gray-900 dark:text-white mb-4">Request to Borrow</h3>
      <form id="borrowForm" class="space-y-3">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input type="text" id="borrowName" placeholder="Your Name *" required class="px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-primary-500 outline-none text-sm">
          <input type="email" id="borrowEmail" placeholder="Email *" required class="px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-primary-500 outline-none text-sm">
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input type="date" id="borrowDate" class="px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-primary-500 outline-none text-sm">
          <input type="text" id="borrowNotes" placeholder="Notes (optional)" class="px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-primary-500 outline-none text-sm">
        </div>
        <button type="submit" class="bg-primary-600 hover:bg-primary-700 text-white font-semibold py-2.5 px-6 rounded-xl transition-colors text-sm">Submit Request</button>
      </form>
    </div>
  </div>`);
  setTimeout(() => {
    const qrEl = document.getElementById('qrcode');
    if (qrEl) {
      if (typeof QRCode !== 'undefined') {
        new QRCode(qrEl, { text: qrUrl, width: 120, height: 120, colorDark: '#4f46e5', colorLight: 'transparent' });
      } else {
        qrEl.innerHTML = `<p class="text-xs text-gray-400">${qrUrl}</p>`;
      }
    }
  }, 100);
}

// ======================== CONTACT ========================
function renderContact() {
  app.innerHTML = `<div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
    <h1 class="text-3xl font-bold text-gray-900 dark:text-white mb-2">Contact Us</h1>
    <p class="text-gray-500 dark:text-gray-400 mb-8">Have a question or suggestion? We'd love to hear from you.</p>
    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div class="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-6">
        <form id="cf" class="space-y-4">
          <div><label class="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5 uppercase tracking-wider">Name *</label><input type="text" id="cn" required class="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-primary-500 outline-none text-sm"></div>
          <div><label class="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5 uppercase tracking-wider">Email *</label><input type="email" id="ce" required class="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-primary-500 outline-none text-sm"></div>
          <div><label class="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5 uppercase tracking-wider">Subject</label><input type="text" id="cs" class="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-primary-500 outline-none text-sm"></div>
          <div><label class="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5 uppercase tracking-wider">Message *</label><textarea id="cm" rows="4" required class="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-primary-500 outline-none text-sm"></textarea></div>
          <button type="submit" class="bg-primary-600 hover:bg-primary-700 text-white font-semibold py-2.5 px-6 rounded-xl transition-colors text-sm"><i data-lucide="send" class="h-4 w-4 inline mr-1.5"></i>Send Message</button>
        </form>
      </div>
      <div class="space-y-4">
        <div class="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-6 space-y-4">
          <div class="flex items-center gap-3"><div class="w-10 h-10 rounded-xl bg-primary-50 dark:bg-primary-900/30 flex items-center justify-center"><i data-lucide="map-pin" class="h-5 w-5 text-primary-600 dark:text-primary-400"></i></div><div><p class="font-semibold text-sm text-gray-900 dark:text-white">Address</p><p class="text-xs text-gray-500 dark:text-gray-400">China West Normal University</p></div></div>
          <div class="flex items-center gap-3"><div class="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 flex items-center justify-center"><i data-lucide="mail" class="h-5 w-5 text-emerald-600 dark:text-emerald-400"></i></div><div><p class="font-semibold text-sm text-gray-900 dark:text-white">Email</p><p class="text-xs text-gray-500 dark:text-gray-400">sakileng22@gmail.com</p></div></div>
          <div class="flex items-center gap-3"><div class="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-900/30 flex items-center justify-center"><i data-lucide="phone" class="h-5 w-5 text-purple-600 dark:text-purple-400"></i></div><div><p class="font-semibold text-sm text-gray-900 dark:text-white">Phone</p><p class="text-xs text-gray-500 dark:text-gray-400">+8617390216797</p></div></div>
        </div>
        <div class="bg-gradient-to-br from-primary-600 to-primary-800 dark:from-primary-800 dark:to-primary-950 rounded-2xl p-6 text-white">
          <i data-lucide="clock" class="h-7 w-7 mb-3 opacity-80"></i>
          <h3 class="font-bold text-base mb-2">Library Hours</h3>
          <div class="space-y-1 text-sm opacity-85"><p>Mon - Fri: 8:00 AM - 8:00 PM</p><p>Saturday: 9:00 AM - 5:00 PM</p><p>Sunday: Closed</p></div>
        </div>
      </div>
    </div>
  </div>`;
  $('cf')?.addEventListener('submit', async e => {
    e.preventDefault();
    const data = { name: $('cn').value.trim(), email: $('ce').value.trim(), subject: $('cs').value.trim(), message: $('cm').value.trim() };
    if (!data.name || !data.email || !data.message) { showToast('Fill required fields', 'error'); return; }
    try { await api('/api/contact', { method: 'POST', body: JSON.stringify(data) }); showToast('Message sent!'); e.target.reset(); }
    catch (err) { showToast(err.message, 'error'); }
  });
}

// ======================== READER ========================
let readerFontSize = parseInt(localStorage.getItem('readerFontSize')) || 18;
let readerDarkMode = localStorage.getItem('readerDarkMode') === 'true';
let readerPage = 1;

function renderReader(bookId, page) {
  const book = state.books.find(b => b.id === bookId);
  if (!book || !book.content) { navigate('#books'); return; }
  const paragraphs = book.content.split('\n').filter(p => p.trim());
  const ppl = Math.max(1, Math.floor(4 * 18 / readerFontSize));
  const totalPages = Math.max(1, Math.ceil(paragraphs.length / ppl));
  if (page !== undefined) readerPage = Math.max(1, Math.min(page, totalPages));
  if (readerPage > totalPages) readerPage = totalPages;
  const start = (readerPage - 1) * ppl;
  const pageParagraphs = paragraphs.slice(start, start + ppl);
  const progress = Math.round((readerPage / totalPages) * 100);

  if (readerDarkMode) document.documentElement.classList.add('reader-dark');
  else document.documentElement.classList.remove('reader-dark');

  app.innerHTML = `<div class="reader-root ${readerDarkMode ? 'bg-gray-950 text-gray-200' : 'bg-gray-50 text-gray-900'} min-h-screen flex flex-col">
    <div class="reader-bar ${readerDarkMode ? 'bg-gray-900/90 border-gray-800' : 'bg-white/90 border-gray-200/60'} backdrop-blur-lg border-b z-50">
      <div class="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0 flex-1">
          <button onclick="navigate('#book/${bookId}')" class="w-9 h-9 rounded-xl flex items-center justify-center ${readerDarkMode ? 'hover:bg-gray-800 text-gray-400' : 'hover:bg-gray-100 text-gray-500'} transition-colors shrink-0" title="Back">
            <i data-lucide="arrow-left" class="h-5 w-5"></i>
          </button>
          <h1 class="text-sm font-semibold truncate ${readerDarkMode ? 'text-gray-200' : 'text-gray-800'}">${esc(book.name)}</h1>
        </div>
        <div class="flex items-center gap-1">
          <div class="flex items-center gap-0.5 mr-2 ${readerDarkMode ? 'bg-gray-800' : 'bg-gray-100'} rounded-xl px-1.5 py-1">
            <button id="rfsDn" class="w-7 h-7 rounded-lg flex items-center justify-center ${readerDarkMode ? 'hover:bg-gray-700 text-gray-400' : 'hover:bg-gray-200 text-gray-500'} transition-colors text-xs font-bold" title="Decrease font">A-</button>
            <span class="text-xs font-medium px-1 ${readerDarkMode ? 'text-gray-400' : 'text-gray-500'}">${readerFontSize}</span>
            <button id="rfsUp" class="w-7 h-7 rounded-lg flex items-center justify-center ${readerDarkMode ? 'hover:bg-gray-700 text-gray-400' : 'hover:bg-gray-200 text-gray-500'} transition-colors text-xs font-bold" title="Increase font">A+</button>
          </div>
          <button id="rdt" class="w-9 h-9 rounded-xl flex items-center justify-center ${readerDarkMode ? 'hover:bg-gray-800 text-amber-400' : 'hover:bg-gray-100 text-gray-500'} transition-colors" title="Toggle night mode">
            <i data-lucide="${readerDarkMode ? 'sun' : 'moon'}" class="h-5 w-5"></i>
          </button>
        </div>
      </div>
      <div class="h-0.5 ${readerDarkMode ? 'bg-gray-800' : 'bg-gray-200'}">
        <div class="h-full ${readerDarkMode ? 'bg-indigo-500' : 'bg-indigo-600'} transition-all duration-300" style="width:${progress}%"></div>
      </div>
    </div>
    <div class="flex-1 flex flex-col">
      <div class="flex-1 flex items-center justify-center max-w-3xl mx-auto w-full px-5 sm:px-8 py-8 sm:py-12">
        <div class="w-full animate-pageIn">
          <div style="font-size:${readerFontSize}px; line-height:1.9" class="reader-text ${readerDarkMode ? 'text-gray-300' : 'text-gray-700'}">
            ${pageParagraphs.map(p => `<p class="mb-6 first:mt-0">${esc(p)}</p>`).join('\n')}
          </div>
        </div>
      </div>
      <div class="reader-nav ${readerDarkMode ? 'bg-gray-900/90 border-gray-800' : 'bg-white/90 border-gray-200/60'} backdrop-blur-lg border-t px-4 py-3">
        <div class="max-w-3xl mx-auto flex items-center justify-between gap-4">
          <button id="rPrev" class="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${readerPage <= 1 ? 'opacity-30 pointer-events-none' : ''} ${readerDarkMode ? 'hover:bg-gray-800 text-gray-300' : 'hover:bg-gray-100 text-gray-700'}">
            <i data-lucide="chevron-left" class="h-4 w-4"></i> Prev
          </button>
          <span class="text-xs font-medium ${readerDarkMode ? 'text-gray-400' : 'text-gray-500'}">Page ${readerPage} of ${totalPages}</span>
          <button id="rNext" class="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${readerPage >= totalPages ? 'opacity-30 pointer-events-none' : ''} ${readerDarkMode ? 'hover:bg-gray-800 text-gray-300' : 'hover:bg-gray-100 text-gray-700'}">
            Next <i data-lucide="chevron-right" class="h-4 w-4"></i>
          </button>
        </div>
      </div>
    </div>
    <style>
      @keyframes pageIn { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
      .animate-pageIn { animation: pageIn 0.25s ease-out; }
      .reader-text p { text-indent: 2em; }
      .reader-text p:first-of-type { text-indent: 0; }
      .reader-root { transition: background-color 0.2s, color 0.2s; }
      .reader-bar, .reader-nav { transition: background-color 0.2s, border-color 0.2s; }
    </style>
  </div>`;
  lucide.createIcons();
  const goTo = (p) => { readerPage = p; renderReader(bookId); };
  $('rPrev')?.addEventListener('click', () => { if (readerPage > 1) goTo(readerPage - 1); });
  $('rNext')?.addEventListener('click', () => { if (readerPage < totalPages) goTo(readerPage + 1); });
  $('rfsUp')?.addEventListener('click', () => { readerFontSize = Math.min(32, readerFontSize + 2); localStorage.setItem('readerFontSize', readerFontSize); renderReader(bookId, 1); });
  $('rfsDn')?.addEventListener('click', () => { readerFontSize = Math.max(12, readerFontSize - 2); localStorage.setItem('readerFontSize', readerFontSize); renderReader(bookId, 1); });
  $('rdt')?.addEventListener('click', () => { readerDarkMode = !readerDarkMode; localStorage.setItem('readerDarkMode', readerDarkMode); renderReader(bookId, readerPage); });
  const keyHandler = (e) => {
    if (state.page !== 'reader') { document.removeEventListener('keydown', keyHandler); return; }
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === ' ') { e.preventDefault(); if (readerPage < totalPages) goTo(readerPage + 1); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); if (readerPage > 1) goTo(readerPage - 1); }
  };
  document.addEventListener('keydown', keyHandler);
}

// ======================== INIT ========================
function init() {
  if (state.darkMode) document.documentElement.classList.add('dark');
  navigate(window.location.hash || '#home');
  $('darkToggle')?.addEventListener('click', toggleDark);
  $('menuToggle')?.addEventListener('click', () => $('mobileMenu')?.classList.toggle('hidden'));
}

document.addEventListener('DOMContentLoaded', init);
