/* ============================================================
   TLETUTOR - app.js
   ระบบจำลอง Backend ทั้งหมดด้วย LocalStorage (Mock Backend)
   แบ่งโครงสร้างไฟล์เป็น 6 ส่วนหลัก:
   1. CONFIG & STORAGE HELPERS  - ค่าคงที่ + ฟังก์ชันอ่าน/เขียน LocalStorage
   2. SEED DATA                 - ข้อมูลตั้งต้นเมื่อเปิดเว็บครั้งแรก
   3. AUTH (Login/Register)     - ระบบสมาชิก + แอดมิน
   4. NAVIGATION / RENDER       - ฟังก์ชันสลับหน้าและวาด UI ฝั่งนักเรียน
   5. CART & ORDER FLOW         - ตะกร้าสินค้า, ยืนยันคำสั่งซื้อ, ห้องเรียน
   6. ADMIN DASHBOARD           - CRUD คอร์ส/ข่าว/ตั้งค่า/ออเดอร์/สมาชิก
============================================================= */

/* ===================== 1. CONFIG & STORAGE HELPERS ===================== */

const DB_KEYS = {
  USERS: 'tlt_users',
  COURSES: 'tlt_courses',
  NEWS: 'tlt_news',
  ORDERS: 'tlt_orders',
  SETTINGS: 'tlt_settings',
  SESSION: 'tlt_session' // { role: 'student'|'admin', email: '...' }
};

const ADMIN_CREDENTIALS = {
  username: '1234@admin.ac.th',
  password: 'admin2255'
};

// สถานะของออเดอร์: รอตรวจสอบสลิป -> แอดมินอนุมัติ/ปฏิเสธ
const ORDER_STATUS = {
  PENDING: 'รอตรวจสอบ',
  APPROVED: 'อนุมัติแล้ว',
  REJECTED: 'ถูกปฏิเสธ'
};

// อ่านข้อมูลจาก LocalStorage (คืนค่า default ถ้ายังไม่มี)
function dbGet(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    console.error('dbGet error', key, e);
    return fallback;
  }
}

// เขียนข้อมูลลง LocalStorage
function dbSet(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function genId(prefix) {
  return prefix + '-' + Date.now().toString(36).toUpperCase() + Math.floor(Math.random() * 900 + 100);
}

function formatMoney(n) {
  return '฿' + Number(n).toLocaleString('th-TH');
}

function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString('th-TH', { day: '2-digit', month: 'short', year: 'numeric' });
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str ?? '';
  return div.innerHTML;
}

function showToast(message, type = 'success') {
  const id = 'toast-' + Date.now();
  const icon = type === 'success' ? 'bi-check-circle-fill' : (type === 'danger' ? 'bi-x-circle-fill' : 'bi-info-circle-fill');
  const bg = type === 'success' ? 'text-bg-success' : (type === 'danger' ? 'text-bg-danger' : 'text-bg-secondary');
  const html = `
    <div id="${id}" class="toast align-items-center ${bg} border-0" role="alert">
      <div class="d-flex">
        <div class="toast-body"><i class="bi ${icon} me-2"></i>${escapeHtml(message)}</div>
        <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
      </div>
    </div>`;
  document.getElementById('toastContainer').insertAdjacentHTML('beforeend', html);
  const toastEl = document.getElementById(id);
  const toast = new bootstrap.Toast(toastEl, { delay: 3000 });
  toast.show();
  toastEl.addEventListener('hidden.bs.toast', () => toastEl.remove());
}

/* ===================== 2. SEED DATA ===================== */
// ใส่ข้อมูลตั้งต้นไว้ในระบบ ถ้ายังไม่มีข้อมูลใดๆ ใน LocalStorage (รันครั้งแรกที่เปิดเว็บ)

function seedDatabase() {
  if (!localStorage.getItem(DB_KEYS.COURSES)) {
    const courses = [
      {
        id: genId('CRS'),
        name: 'พิชิตคณิตศาสตร์ ม.ปลาย ฉบับเข้าใจง่าย',
        price: 990,
        desc: 'ปูพื้นฐานถึงเทคนิคลัด ครบทุกบทที่ออกสอบ พร้อมโจทย์แนวข้อสอบจริง',
        image: 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=600&q=80',
        video: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
        download: 'https://example.com/files/math-notes.pdf'
      },
      {
        id: genId('CRS'),
        name: 'ภาษาอังกฤษเพื่อการสื่อสาร A1-B1',
        price: 690,
        desc: 'เรียนรู้แกรมมาร์และคำศัพท์ที่ใช้ได้จริงในชีวิตประจำวันและที่ทำงาน',
        image: 'https://images.unsplash.com/photo-1546410531-bb4caa6b424d?w=600&q=80',
        video: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
        download: 'https://example.com/files/english-workbook.pdf'
      },
      {
        id: genId('CRS'),
        name: 'เริ่มต้นเขียนโปรแกรม Python สำหรับมือใหม่',
        price: 1290,
        desc: 'ตั้งแต่ปูพื้นฐานตัวแปร ลูป ฟังก์ชัน ไปจนถึงโปรเจกต์จริงขนาดเล็ก',
        image: 'https://images.unsplash.com/photo-1526379095098-d400fd0bf935?w=600&q=80',
        video: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
        download: 'https://example.com/files/python-slides.pdf'
      },
      {
        id: genId('CRS'),
        name: 'เคมีพื้นฐาน ม.4 เน้นตะลุยโจทย์',
        price: 890,
        desc: 'สรุปเนื้อหาเคมีแบบเข้าใจง่าย พร้อมเทคนิคจำสูตรและตะลุยโจทย์',
        image: 'https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?w=600&q=80',
        video: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
        download: 'https://example.com/files/chem-summary.pdf'
      }
    ];
    dbSet(DB_KEYS.COURSES, courses);
  }

  if (!localStorage.getItem(DB_KEYS.NEWS)) {
    const news = [
      {
        id: genId('NEWS'),
        title: 'เปิดตัวคอร์สใหม่! เคมีพื้นฐาน ม.4 ตะลุยโจทย์เข้มข้น',
        content: 'Tletutor เปิดคอร์สใหม่สำหรับน้องๆ ม.4 ที่ต้องการปูพื้นฐานเคมีให้แน่น พร้อมเทคนิคทำโจทย์เร็วและแม่นยำ สมัครได้แล้ววันนี้ในราคาเปิดตัวพิเศษ',
        image: 'https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?w=700&q=80',
        date: new Date().toISOString()
      },
      {
        id: genId('NEWS'),
        title: 'โปรโมชั่นต้อนรับเปิดเทอม ลดสูงสุด 30%',
        content: 'ช่วงเปิดเทอมนี้ Tletutor จัดโปรโมชั่นพิเศษลดราคาคอร์สเรียนสูงสุด 30% เฉพาะสมาชิกใหม่ที่สมัครภายในเดือนนี้เท่านั้น',
        image: 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=700&q=80',
        date: new Date(Date.now() - 86400000 * 3).toISOString()
      },
      {
        id: genId('NEWS'),
        title: 'อัปเดตระบบห้องเรียนออนไลน์ใหม่ ใช้งานง่ายกว่าเดิม',
        content: 'ทีมพัฒนา Tletutor ได้ปรับปรุงระบบห้องเรียนออนไลน์ให้โหลดเร็วขึ้น ดาวน์โหลดเอกสารประกอบการเรียนได้สะดวกขึ้นบนทุกอุปกรณ์',
        image: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=700&q=80',
        date: new Date(Date.now() - 86400000 * 7).toISOString()
      }
    ];
    dbSet(DB_KEYS.NEWS, news);
  }

  if (!localStorage.getItem(DB_KEYS.SETTINGS)) {
    dbSet(DB_KEYS.SETTINGS, {
      qrCode: 'https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=Tletutor-Payment-Demo-QR'
    });
  }

  if (!localStorage.getItem(DB_KEYS.USERS)) {
    dbSet(DB_KEYS.USERS, []); // สมาชิกทั่วไป (ไม่รวมแอดมินซึ่ง hardcode ไว้)
  }

  if (!localStorage.getItem(DB_KEYS.ORDERS)) {
    dbSet(DB_KEYS.ORDERS, []);
  }
}

/* ===================== STATE (ตัวแปรสถานะระหว่างใช้งาน) ===================== */
let CART = []; // เก็บ courseId ของคอร์สในตะกร้า (เฉพาะ session ปัจจุบัน ต่อผู้ใช้)
let CART_SLIP = null; // เก็บรูปสลิปการโอนเงิน (base64 data URL) ก่อนกดยืนยันคำสั่งซื้อ
let currentPage = 'home';

/* ===================== 3. AUTH (LOGIN / REGISTER) ===================== */

function getSession() {
  return dbGet(DB_KEYS.SESSION, null);
}

function setSession(session) {
  dbSet(DB_KEYS.SESSION, session);
}

function clearSession() {
  localStorage.removeItem(DB_KEYS.SESSION);
}

function getCurrentUser() {
  const session = getSession();
  if (!session || session.role !== 'student') return null;
  const users = dbGet(DB_KEYS.USERS, []);
  return users.find(u => u.email === session.email) || null;
}

function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById('loginEmail').value.trim().toLowerCase();
  const password = document.getElementById('loginPassword').value;
  const users = dbGet(DB_KEYS.USERS, []);
  const user = users.find(u => u.email.toLowerCase() === email && u.password === password);

  if (!user) {
    const errBox = document.getElementById('loginError');
    errBox.textContent = 'อีเมลหรือรหัสผ่านไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง';
    errBox.classList.remove('d-none');
    return;
  }
  document.getElementById('loginError').classList.add('d-none');
  setSession({ role: 'student', email: user.email });
  loadCartFromStorage();
  showToast(`ยินดีต้อนรับกลับมา ${user.fullname}!`);
  renderNavbar();
  goToPage('home');
  document.getElementById('loginForm').reset();
}

function handleRegister(e) {
  e.preventDefault();
  const fullname = document.getElementById('regFullname').value.trim();
  const email = document.getElementById('regEmail').value.trim().toLowerCase();
  const address = document.getElementById('regAddress').value.trim();
  const password = document.getElementById('regPassword').value;
  const users = dbGet(DB_KEYS.USERS, []);

  const errBox = document.getElementById('registerError');

  if (email === ADMIN_CREDENTIALS.username.toLowerCase()) {
    errBox.textContent = 'อีเมลนี้สงวนไว้สำหรับผู้ดูแลระบบ ไม่สามารถใช้สมัครสมาชิกได้';
    errBox.classList.remove('d-none');
    return;
  }
  if (users.some(u => u.email.toLowerCase() === email)) {
    errBox.textContent = 'อีเมลนี้มีผู้ใช้งานแล้ว กรุณาใช้อีเมลอื่น หรือเข้าสู่ระบบ';
    errBox.classList.remove('d-none');
    return;
  }
  if (password.length < 6) {
    errBox.textContent = 'รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร';
    errBox.classList.remove('d-none');
    return;
  }
  errBox.classList.add('d-none');

  const newUser = {
    id: genId('USR'),
    fullname, email, address, password,
    myCourses: [], // courseId ที่ซื้อแล้ว
    createdAt: new Date().toISOString()
  };
  users.push(newUser);
  dbSet(DB_KEYS.USERS, users);

  setSession({ role: 'student', email: newUser.email });
  CART = [];
  showToast('สมัครสมาชิกสำเร็จ! ยินดีต้อนรับสู่ Tletutor');
  renderNavbar();
  goToPage('home');
  document.getElementById('registerForm').reset();
}

function handleAdminLogin(e) {
  e.preventDefault();
  const username = document.getElementById('adminUsername').value.trim();
  const password = document.getElementById('adminPassword').value;
  const errBox = document.getElementById('adminLoginError');

  if (username === ADMIN_CREDENTIALS.username && password === ADMIN_CREDENTIALS.password) {
    errBox.classList.add('d-none');
    setSession({ role: 'admin', email: username });
    document.getElementById('adminLoginForm').reset();
    enterAdminDashboard();
  } else {
    errBox.textContent = 'Username หรือ Password ไม่ถูกต้อง';
    errBox.classList.remove('d-none');
  }
}

function handleLogout() {
  clearSession();
  CART = [];
  showToast('ออกจากระบบเรียบร้อยแล้ว', 'secondary');
  renderNavbar();
  goToPage('home');
}

function handleAdminLogout() {
  clearSession();
  document.getElementById('adminRoot').classList.add('d-none');
  document.getElementById('mainNavbar').classList.remove('d-none');
  document.getElementById('appRoot').classList.remove('d-none');
  renderNavbar();
  goToPage('home');
}

/* ===================== 4. NAVIGATION / RENDER (ฝั่งนักเรียน) ===================== */

// รายชื่อหน้าที่ "ต้อง login" ก่อนเข้าถึง
const PROTECTED_PAGES = ['cart', 'mycourses', 'player'];

function goToPage(pageName, payload) {
  const session = getSession();

  // ถ้าเป็นแอดมินอยู่ ไม่ควรเดินเข้าหน้าฝั่งนักเรียนผ่านฟังก์ชันนี้
  if (session && session.role === 'admin') {
    enterAdminDashboard();
    return;
  }

  if (PROTECTED_PAGES.includes(pageName) && !session) {
    showToast('กรุณาเข้าสู่ระบบก่อนใช้งานส่วนนี้', 'danger');
    pageName = 'login';
  }

  // ซ่อนทุกหน้า แล้วแสดงหน้าที่ต้องการ (ใช้ d-none ตามที่ระบุในข้อกำหนด)
  document.querySelectorAll('.tlt-page').forEach(p => p.classList.add('d-none'));
  const target = document.getElementById('page-' + pageName);
  if (target) target.classList.remove('d-none');
  currentPage = pageName;

  // เรียกฟังก์ชัน render ที่เกี่ยวข้องกับหน้านั้นๆ
  if (pageName === 'home') renderHome();
  if (pageName === 'news') renderNewsPage();
  if (pageName === 'courses') renderCoursesPage();
  if (pageName === 'cart') renderCartPage();
  if (pageName === 'mycourses') renderMyCoursesPage();
  if (pageName === 'player' && payload) renderPlayerPage(payload);

  window.scrollTo({ top: 0, behavior: 'smooth' });
  document.querySelectorAll('.nav-link-tlt').forEach(l => {
    l.classList.toggle('active', l.dataset.nav === pageName);
  });
}

// วาด Navbar ตามสถานะ login (สมาชิกทั่วไป / ยังไม่ login)
function renderNavbar() {
  const session = getSession();
  const area = document.getElementById('navAuthArea');

  if (session && session.role === 'student') {
    const user = getCurrentUser();
    const cartCount = CART.length;
    area.innerHTML = `
      <li class="nav-item">
        <a class="nav-link tlt-nav-icon-btn" href="#" data-nav="cart" title="ตะกร้าสินค้า">
          <i class="bi bi-cart3"></i>
          ${cartCount > 0 ? `<span class="tlt-cart-badge">${cartCount}</span>` : ''}
        </a>
      </li>
      <li class="nav-item dropdown">
        <a class="tlt-avatar-btn dropdown-toggle" href="#" role="button" data-bs-toggle="dropdown" style="text-decoration:none;">
          <i class="bi bi-person-fill"></i>
        </a>
        <ul class="dropdown-menu dropdown-menu-end tlt-dropdown-menu">
          <li class="px-3 py-2"><strong>${escapeHtml(user ? user.fullname : '')}</strong><br><span class="text-muted small">${escapeHtml(user ? user.email : '')}</span></li>
          <li><hr class="dropdown-divider"></li>
          <li><a class="dropdown-item" href="#" data-nav="mycourses"><i class="bi bi-easel2-fill me-2"></i>ห้องเรียนของฉัน</a></li>
          <li><a class="dropdown-item" href="#" id="navLogoutBtn"><i class="bi bi-box-arrow-right me-2"></i>ออกจากระบบ</a></li>
        </ul>
      </li>`;
  } else {
    area.innerHTML = `
      <li class="nav-item"><a class="btn btn-tlt-outline btn-sm" href="#" data-nav="login">เข้าสู่ระบบ</a></li>
      <li class="nav-item"><a class="btn btn-tlt-primary btn-sm" href="#" data-nav="register">สมัครสมาชิก</a></li>`;
  }
}

/* -------- หน้าแรก -------- */
function renderHome() {
  const news = dbGet(DB_KEYS.NEWS, []).slice(0, 3);
  const courses = dbGet(DB_KEYS.COURSES, []).slice(0, 3);

  document.getElementById('homeNewsRow').innerHTML = news.map(n => newsCardHtml(n)).join('') ||
    `<div class="col-12 tlt-empty"><i class="bi bi-megaphone"></i><p>ยังไม่มีข่าวสาร</p></div>`;

  document.getElementById('homeCoursesRow').innerHTML = courses.map(c => courseCardHtml(c)).join('') ||
    `<div class="col-12 tlt-empty"><i class="bi bi-journal-x"></i><p>ยังไม่มีคอร์สเรียน</p></div>`;
}

/* -------- หน้าข่าวสาร -------- */
function renderNewsPage() {
  const news = dbGet(DB_KEYS.NEWS, []).slice().sort((a, b) => new Date(b.date) - new Date(a.date));
  document.getElementById('newsListRow').innerHTML = news.map(n => newsCardHtml(n)).join('') ||
    `<div class="col-12 tlt-empty"><i class="bi bi-megaphone"></i><p>ยังไม่มีข่าวสารในขณะนี้</p></div>`;
}

function newsCardHtml(n) {
  return `
    <div class="col-md-6 col-lg-4">
      <div class="tlt-news-card">
        <img src="${escapeHtml(n.image || 'https://placehold.co/600x300/6f42c1/fff?text=Tletutor')}" class="tlt-card-img" alt="${escapeHtml(n.title)}">
        <div class="p-3">
          <span class="text-muted small"><i class="bi bi-calendar3"></i> ${formatDate(n.date)}</span>
          <h6 class="fw-bold mt-2 mb-2">${escapeHtml(n.title)}</h6>
          <p class="text-muted small mb-0">${escapeHtml(n.content).slice(0, 110)}${n.content.length > 110 ? '...' : ''}</p>
        </div>
      </div>
    </div>`;
}

/* -------- หน้าเลือกซื้อคอร์ส -------- */
function renderCoursesPage() {
  const courses = dbGet(DB_KEYS.COURSES, []);
  document.getElementById('courseListRow').innerHTML = courses.map(c => courseCardHtml(c)).join('') ||
    `<div class="col-12 tlt-empty"><i class="bi bi-journal-x"></i><p>ยังไม่มีคอร์สเรียนในขณะนี้</p></div>`;
}

function courseCardHtml(c) {
  const inCart = CART.includes(c.id);
  const owned = isOwned(c.id);
  return `
    <div class="col-md-6 col-lg-4">
      <div class="tlt-course-card d-flex flex-column">
        <img src="${escapeHtml(c.image || 'https://placehold.co/600x300/6f42c1/fff?text=Tletutor')}" class="tlt-card-img" alt="${escapeHtml(c.name)}">
        <div class="p-3 d-flex flex-column flex-grow-1">
          <span class="tlt-badge-cat align-self-start mb-2">คอร์สออนไลน์</span>
          <h6 class="fw-bold mb-2">${escapeHtml(c.name)}</h6>
          <p class="text-muted small flex-grow-1">${escapeHtml(c.desc).slice(0, 90)}${c.desc.length > 90 ? '...' : ''}</p>
          <div class="d-flex justify-content-between align-items-center mt-2">
            <span class="tlt-course-price">${formatMoney(c.price)}</span>
            ${owned
              ? `<button class="btn btn-sm btn-tlt-outline" disabled><i class="bi bi-check-circle"></i> เป็นเจ้าของแล้ว</button>`
              : inCart
                ? `<button class="btn btn-sm btn-tlt-outline" disabled><i class="bi bi-cart-check"></i> ในตะกร้าแล้ว</button>`
                : `<button class="btn btn-sm btn-tlt-primary" onclick="addToCart('${c.id}')"><i class="bi bi-cart-plus"></i> เพิ่มลงตะกร้า</button>`
            }
          </div>
        </div>
      </div>
    </div>`;
}

function isOwned(courseId) {
  const user = getCurrentUser();
  return !!(user && user.myCourses && user.myCourses.includes(courseId));
}

/* ===================== 5. CART & ORDER FLOW ===================== */

// ตะกร้าสินค้าผูกกับผู้ใช้ที่ login (เก็บแยกต่อ email ใน LocalStorage)
function cartKeyForUser(email) {
  return 'tlt_cart_' + email;
}

function loadCartFromStorage() {
  const session = getSession();
  if (!session || session.role !== 'student') { CART = []; return; }
  CART = dbGet(cartKeyForUser(session.email), []);
}

function saveCartToStorage() {
  const session = getSession();
  if (!session || session.role !== 'student') return;
  dbSet(cartKeyForUser(session.email), CART);
}

function addToCart(courseId) {
  const session = getSession();
  if (!session) { showToast('กรุณาเข้าสู่ระบบก่อนเพิ่มคอร์สลงตะกร้า', 'danger'); goToPage('login'); return; }
  if (isOwned(courseId)) { showToast('คุณเป็นเจ้าของคอร์สนี้อยู่แล้ว', 'secondary'); return; }
  if (!CART.includes(courseId)) {
    CART.push(courseId);
    saveCartToStorage();
    showToast('เพิ่มคอร์สลงตะกร้าแล้ว');
    renderNavbar();
    renderCoursesPage();
    renderHome();
  }
}

function removeFromCart(courseId) {
  CART = CART.filter(id => id !== courseId);
  saveCartToStorage();
  renderNavbar();
  renderCartPage();
}

function renderCartPage() {
  const courses = dbGet(DB_KEYS.COURSES, []);
  const items = CART.map(id => courses.find(c => c.id === id)).filter(Boolean);
  const wrap = document.getElementById('cartItemsWrap');

  if (items.length === 0) {
    wrap.innerHTML = `<div class="tlt-empty tlt-card p-4"><i class="bi bi-cart-x"></i><p>ยังไม่มีคอร์สในตะกร้า</p>
      <button class="btn btn-tlt-primary" data-nav="courses">ไปเลือกซื้อคอร์ส</button></div>`;
  } else {
    wrap.innerHTML = items.map(c => `
      <div class="tlt-cart-item">
        <img src="${escapeHtml(c.image || 'https://placehold.co/200x150/6f42c1/fff?text=Tletutor')}" alt="${escapeHtml(c.name)}">
        <div class="flex-grow-1">
          <h6 class="fw-bold mb-1">${escapeHtml(c.name)}</h6>
          <span class="tlt-course-price">${formatMoney(c.price)}</span>
        </div>
        <button class="btn btn-sm btn-outline-danger" onclick="removeFromCart('${c.id}')"><i class="bi bi-trash"></i></button>
      </div>`).join('');
  }

  const total = items.reduce((sum, c) => sum + c.price, 0);
  document.getElementById('cartCount').textContent = items.length;
  document.getElementById('cartTotal').textContent = formatMoney(total);

  const settings = dbGet(DB_KEYS.SETTINGS, {});
  document.getElementById('qrCodeImg').src = settings.qrCode || '';

  // รีเซ็ตช่องอัปโหลดสลิปทุกครั้งที่เข้าหน้าตะกร้า
  CART_SLIP = null;
  document.getElementById('slipUploadInput').value = '';
  document.getElementById('slipPreviewWrap').classList.add('d-none');
  document.getElementById('slipPreviewImg').src = '';

  updateConfirmButtonState(items.length);
}

// ปุ่มยืนยันคำสั่งซื้อจะกดได้ก็ต่อเมื่อมีคอร์สในตะกร้า และอัปโหลดสลิปแล้วเท่านั้น
function updateConfirmButtonState(itemCount) {
  const hasItems = itemCount > 0;
  document.getElementById('btnConfirmOrder').disabled = !(hasItems && CART_SLIP);
}

function handleSlipUpload(e) {
  const file = e.target.files[0];
  if (!file) {
    CART_SLIP = null;
    document.getElementById('slipPreviewWrap').classList.add('d-none');
    updateConfirmButtonState(CART.length);
    return;
  }
  const reader = new FileReader();
  reader.onload = function (ev) {
    CART_SLIP = ev.target.result; // เก็บเป็น base64 data URL
    document.getElementById('slipPreviewImg').src = CART_SLIP;
    document.getElementById('slipPreviewWrap').classList.remove('d-none');
    updateConfirmButtonState(CART.length);
  };
  reader.readAsDataURL(file);
}

function confirmOrder() {
  const session = getSession();
  if (!session) return;
  const courses = dbGet(DB_KEYS.COURSES, []);
  const items = CART.map(id => courses.find(c => c.id === id)).filter(Boolean);
  if (items.length === 0) return;
  if (!CART_SLIP) { showToast('กรุณาอัปโหลดสลิปการโอนเงินก่อนยืนยันคำสั่งซื้อ', 'danger'); return; }

  const users = dbGet(DB_KEYS.USERS, []);
  const userIdx = users.findIndex(u => u.email === session.email);
  if (userIdx === -1) return;

  const total = items.reduce((sum, c) => sum + c.price, 0);
  const orderId = genId('ORD');

  // สร้างออเดอร์ใหม่ - สถานะเริ่มต้นคือ "รอตรวจสอบ" รอแอดมินอนุมัติสลิปก่อน
  const orders = dbGet(DB_KEYS.ORDERS, []);
  orders.push({
    id: orderId,
    userEmail: session.email,
    userName: users[userIdx].fullname,
    courseNames: items.map(c => c.name),
    courseIds: items.map(c => c.id),
    total,
    slip: CART_SLIP,
    status: ORDER_STATUS.PENDING,
    date: new Date().toISOString()
  });
  dbSet(DB_KEYS.ORDERS, orders);

  // หมายเหตุ: ยังไม่ย้ายคอร์สเข้า "ห้องเรียนของฉัน" จนกว่าแอดมินจะอนุมัติออเดอร์นี้

  // ล้างตะกร้าและสลิป
  CART = [];
  CART_SLIP = null;
  saveCartToStorage();

  // แสดง Order ID ใน Modal
  document.getElementById('successOrderId').textContent = orderId;
  const modal = new bootstrap.Modal(document.getElementById('orderSuccessModal'));
  modal.show();

  renderNavbar();
}

/* -------- ห้องเรียนของฉัน -------- */
function renderMyCoursesPage() {
  const user = getCurrentUser();
  if (!user) return;
  const courses = dbGet(DB_KEYS.COURSES, []);
  const orders = dbGet(DB_KEYS.ORDERS, []);

  const myCourseIds = user.myCourses || [];
  const myCourses = myCourseIds.map(id => courses.find(c => c.id === id)).filter(Boolean);

  // ออเดอร์ของผู้ใช้นี้ที่ยังรอตรวจสอบ หรือถูกปฏิเสธ (แสดงให้เห็นสถานะ ไม่ใช่คอร์สที่เข้าเรียนได้)
  const myPendingOrders = orders.filter(o => o.userEmail === user.email && o.status !== ORDER_STATUS.APPROVED);

  const row = document.getElementById('myCoursesRow');
  let html = '';

  if (myPendingOrders.length > 0) {
    html += myPendingOrders.map(o => {
      const isPending = o.status === ORDER_STATUS.PENDING;
      const badgeClass = isPending ? 'tlt-status-pending' : 'tlt-status-rejected';
      const icon = isPending ? 'bi-hourglass-split' : 'bi-x-circle';
      return `
      <div class="col-md-6 col-lg-4">
        <div class="tlt-mycourse-card is-pending d-flex flex-column">
          <div class="p-3 d-flex flex-column flex-grow-1">
            <span class="${badgeClass} align-self-start mb-2"><i class="bi ${icon}"></i> ${escapeHtml(o.status)}</span>
            <h6 class="fw-bold mb-1">เลขที่ออเดอร์ ${escapeHtml(o.id)}</h6>
            <p class="text-muted small flex-grow-1 mb-2">${o.courseNames.map(escapeHtml).join('<br>')}</p>
            <p class="text-muted small mb-0">
              ${isPending
                ? 'แอดมินกำลังตรวจสอบสลิปการโอนเงินของคุณ คอร์สจะปรากฏที่นี่หลังได้รับการอนุมัติ'
                : 'คำสั่งซื้อนี้ถูกปฏิเสธ กรุณาตรวจสอบสลิปการโอนเงินและสั่งซื้อใหม่อีกครั้ง'}
            </p>
          </div>
        </div>
      </div>`;
    }).join('');
  }

  if (myCourses.length === 0 && myPendingOrders.length === 0) {
    row.innerHTML = `<div class="tlt-empty tlt-card p-4 col-12"><i class="bi bi-easel2"></i><p>คุณยังไม่มีคอร์สเรียนในขณะนี้</p>
      <button class="btn btn-tlt-primary" data-nav="courses">เลือกซื้อคอร์สเลย</button></div>`;
    return;
  }

  html += myCourses.map(c => `
    <div class="col-md-6 col-lg-4">
      <div class="tlt-mycourse-card d-flex flex-column">
        <img src="${escapeHtml(c.image || 'https://placehold.co/600x300/6f42c1/fff?text=Tletutor')}" class="tlt-card-img" alt="${escapeHtml(c.name)}">
        <div class="tlt-progress-strip"><span style="width:100%"></span></div>
        <div class="p-3 d-flex flex-column flex-grow-1">
          <h6 class="fw-bold mb-2">${escapeHtml(c.name)}</h6>
          <p class="text-muted small flex-grow-1">${escapeHtml(c.desc).slice(0, 80)}${c.desc.length > 80 ? '...' : ''}</p>
          <button class="btn btn-tlt-primary w-100" onclick="goToPage('player', '${c.id}')"><i class="bi bi-play-circle"></i> เข้าเรียน</button>
        </div>
      </div>
    </div>`).join('');

  row.innerHTML = html;
}

/* -------- หน้าเรียน (Course Player) -------- */
function renderPlayerPage(courseId) {
  const courses = dbGet(DB_KEYS.COURSES, []);
  const course = courses.find(c => c.id === courseId);
  if (!course || !isOwned(courseId)) {
    showToast('ไม่พบคอร์สเรียนนี้ หรือคุณยังไม่ได้ซื้อคอร์สนี้', 'danger');
    goToPage('mycourses');
    return;
  }
  document.getElementById('playerCourseTitle').textContent = course.name;
  document.getElementById('playerCourseDesc').textContent = course.desc;
  document.getElementById('playerVideoWrap').innerHTML = course.video
    ? `<iframe src="${escapeHtml(course.video)}" allowfullscreen title="${escapeHtml(course.name)}"></iframe>`
    : `<div class="d-flex align-items-center justify-content-center bg-light text-muted">ยังไม่มีวิดีโอสำหรับคอร์สนี้</div>`;
  const dlBtn = document.getElementById('playerDownloadBtn');
  if (course.download) {
    dlBtn.href = course.download;
    dlBtn.classList.remove('disabled');
  } else {
    dlBtn.href = '#';
    dlBtn.classList.add('disabled');
  }
}

/* ===================== 6. ADMIN DASHBOARD ===================== */

function enterAdminDashboard() {
  document.getElementById('mainNavbar').classList.add('d-none');
  document.getElementById('appRoot').classList.add('d-none');
  document.getElementById('adminRoot').classList.remove('d-none');
  switchAdminTab('overview');
}

function switchAdminTab(tabName) {
  document.querySelectorAll('.admin-tab').forEach(t => t.classList.add('d-none'));
  document.getElementById('admintab-' + tabName).classList.remove('d-none');
  document.querySelectorAll('#adminTabs .list-group-item').forEach(item => {
    item.classList.toggle('active', item.dataset.admintab === tabName);
  });

  if (tabName === 'overview') renderAdminOverview();
  if (tabName === 'courses') renderAdminCourses();
  if (tabName === 'news') renderAdminNews();
  if (tabName === 'settings') renderAdminSettings();
  if (tabName === 'orders') renderAdminOrders();
  if (tabName === 'members') renderAdminMembers();
}

/* -------- ภาพรวม -------- */
function renderAdminOverview() {
  const courses = dbGet(DB_KEYS.COURSES, []);
  const news = dbGet(DB_KEYS.NEWS, []);
  const orders = dbGet(DB_KEYS.ORDERS, []);
  const users = dbGet(DB_KEYS.USERS, []);
  const revenue = orders.reduce((sum, o) => sum + o.total, 0);

  const stats = [
    { label: 'คอร์สเรียนทั้งหมด', value: courses.length, icon: 'bi-journal-bookmark-fill' },
    { label: 'ข่าวสารทั้งหมด', value: news.length, icon: 'bi-megaphone-fill' },
    { label: 'ออเดอร์ทั้งหมด', value: orders.length, icon: 'bi-receipt' },
    { label: 'สมาชิกทั้งหมด', value: users.length, icon: 'bi-people-fill' },
    { label: 'รายได้รวม', value: formatMoney(revenue), icon: 'bi-cash-coin' }
  ];

  document.getElementById('adminStatsRow').innerHTML = stats.map(s => `
    <div class="col-md-6 col-lg-4">
      <div class="tlt-stat-card d-flex align-items-center gap-3">
        <i class="bi ${s.icon}"></i>
        <div>
          <div class="tlt-stat-num">${s.value}</div>
          <div class="text-muted small">${s.label}</div>
        </div>
      </div>
    </div>`).join('');
}

/* -------- จัดการคอร์ส -------- */
function renderAdminCourses() {
  const courses = dbGet(DB_KEYS.COURSES, []);
  document.getElementById('adminCourseTableBody').innerHTML = courses.map(c => `
    <tr>
      <td><img src="${escapeHtml(c.image || 'https://placehold.co/100x70/6f42c1/fff?text=TLT')}" class="tbl-thumb" alt=""></td>
      <td class="fw-semibold">${escapeHtml(c.name)}</td>
      <td>${formatMoney(c.price)}</td>
      <td class="text-muted small">${escapeHtml(c.desc).slice(0, 60)}${c.desc.length > 60 ? '...' : ''}</td>
      <td class="text-end">
        <button class="btn btn-sm btn-tlt-outline me-1" onclick="openCourseForm('${c.id}')"><i class="bi bi-pencil"></i></button>
        <button class="btn btn-sm btn-outline-danger" onclick="deleteCourse('${c.id}')"><i class="bi bi-trash"></i></button>
      </td>
    </tr>`).join('') || `<tr><td colspan="5" class="text-center text-muted py-4">ยังไม่มีคอร์สเรียน</td></tr>`;
}

function openCourseForm(courseId) {
  const formWrap = document.getElementById('courseFormWrap');
  formWrap.classList.remove('d-none');
  document.getElementById('courseForm').reset();
  document.getElementById('courseImagePreview').classList.add('d-none');

  if (courseId) {
    const course = dbGet(DB_KEYS.COURSES, []).find(c => c.id === courseId);
    if (!course) return;
    document.getElementById('courseFormTitle').textContent = 'แก้ไขคอร์สเรียน';
    document.getElementById('courseEditId').value = course.id;
    document.getElementById('courseName').value = course.name;
    document.getElementById('coursePrice').value = course.price;
    document.getElementById('courseImage').value = course.image || '';
    document.getElementById('courseDesc').value = course.desc;
    document.getElementById('courseVideo').value = course.video || '';
    document.getElementById('courseDownload').value = course.download || '';
    setImagePreview('courseImagePreview', course.image);
  } else {
    document.getElementById('courseFormTitle').textContent = 'เพิ่มคอร์สใหม่';
    document.getElementById('courseEditId').value = '';
  }
  formWrap.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function closeCourseForm() {
  document.getElementById('courseFormWrap').classList.add('d-none');
  document.getElementById('courseForm').reset();
  document.getElementById('courseImagePreview').classList.add('d-none');
}

// ฟังก์ชันกลาง: แสดงรูปตัวอย่างในฟอร์มแอดมิน (ใช้ร่วมกันทั้งฟอร์มคอร์สและข่าว)
function setImagePreview(previewId, src) {
  const img = document.getElementById(previewId);
  if (src) {
    img.src = src;
    img.classList.remove('d-none');
  } else {
    img.src = '';
    img.classList.add('d-none');
  }
}

// ฟังก์ชันกลาง: รับไฟล์รูปที่อัปโหลด แปลงเป็น base64 แล้วเติมลงในช่องลิงก์รูปภาพ + แสดงตัวอย่าง
function handleImageFileUpload(fileInputEl, textInputId, previewId) {
  const file = fileInputEl.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function (ev) {
    document.getElementById(textInputId).value = ev.target.result; // เก็บเป็น base64 data URL
    setImagePreview(previewId, ev.target.result);
  };
  reader.readAsDataURL(file);
}

function handleCourseFormSubmit(e) {
  e.preventDefault();
  const id = document.getElementById('courseEditId').value;
  const courses = dbGet(DB_KEYS.COURSES, []);

  const data = {
    name: document.getElementById('courseName').value.trim(),
    price: Number(document.getElementById('coursePrice').value),
    image: document.getElementById('courseImage').value.trim(),
    desc: document.getElementById('courseDesc').value.trim(),
    video: document.getElementById('courseVideo').value.trim(),
    download: document.getElementById('courseDownload').value.trim()
  };

  if (id) {
    const idx = courses.findIndex(c => c.id === id);
    if (idx !== -1) courses[idx] = { ...courses[idx], ...data };
    showToast('แก้ไขคอร์สเรียนสำเร็จ');
  } else {
    courses.push({ id: genId('CRS'), ...data });
    showToast('เพิ่มคอร์สใหม่สำเร็จ');
  }
  dbSet(DB_KEYS.COURSES, courses);
  closeCourseForm();
  renderAdminCourses();
  renderAdminOverview();
}

function deleteCourse(courseId) {
  if (!confirm('ยืนยันการลบคอร์สนี้? การลบจะไม่ส่งผลต่อผู้ที่ซื้อไปแล้ว')) return;
  let courses = dbGet(DB_KEYS.COURSES, []);
  courses = courses.filter(c => c.id !== courseId);
  dbSet(DB_KEYS.COURSES, courses);
  showToast('ลบคอร์สเรียนแล้ว', 'secondary');
  renderAdminCourses();
  renderAdminOverview();
}

/* -------- จัดการข่าวสาร -------- */
function renderAdminNews() {
  const news = dbGet(DB_KEYS.NEWS, []).slice().sort((a, b) => new Date(b.date) - new Date(a.date));
  document.getElementById('adminNewsRow').innerHTML = news.map(n => `
    <div class="col-md-6 col-lg-4">
      <div class="tlt-news-card">
        <img src="${escapeHtml(n.image || 'https://placehold.co/600x300/6f42c1/fff?text=Tletutor')}" class="tlt-card-img" alt="">
        <div class="p-3">
          <span class="text-muted small"><i class="bi bi-calendar3"></i> ${formatDate(n.date)}</span>
          <h6 class="fw-bold mt-2 mb-2">${escapeHtml(n.title)}</h6>
          <p class="text-muted small">${escapeHtml(n.content).slice(0, 80)}${n.content.length > 80 ? '...' : ''}</p>
          <div class="d-flex gap-2">
            <button class="btn btn-sm btn-tlt-outline flex-grow-1" onclick="openNewsForm('${n.id}')"><i class="bi bi-pencil"></i> แก้ไข</button>
            <button class="btn btn-sm btn-outline-danger" onclick="deleteNews('${n.id}')"><i class="bi bi-trash"></i></button>
          </div>
        </div>
      </div>
    </div>`).join('') || `<div class="col-12 text-center text-muted py-4">ยังไม่มีข่าวสาร</div>`;
}

function openNewsForm(newsId) {
  const formWrap = document.getElementById('newsFormWrap');
  formWrap.classList.remove('d-none');
  document.getElementById('newsForm').reset();
  document.getElementById('newsImagePreview').classList.add('d-none');

  if (newsId) {
    const item = dbGet(DB_KEYS.NEWS, []).find(n => n.id === newsId);
    if (!item) return;
    document.getElementById('newsFormTitle').textContent = 'แก้ไขข่าวสาร';
    document.getElementById('newsEditId').value = item.id;
    document.getElementById('newsTitle').value = item.title;
    document.getElementById('newsImage').value = item.image || '';
    document.getElementById('newsContent').value = item.content;
    setImagePreview('newsImagePreview', item.image);
  } else {
    document.getElementById('newsFormTitle').textContent = 'เพิ่มข่าวใหม่';
    document.getElementById('newsEditId').value = '';
  }
  formWrap.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function closeNewsForm() {
  document.getElementById('newsFormWrap').classList.add('d-none');
  document.getElementById('newsForm').reset();
  document.getElementById('newsImagePreview').classList.add('d-none');
}

function handleNewsFormSubmit(e) {
  e.preventDefault();
  const id = document.getElementById('newsEditId').value;
  const newsList = dbGet(DB_KEYS.NEWS, []);

  const data = {
    title: document.getElementById('newsTitle').value.trim(),
    image: document.getElementById('newsImage').value.trim(),
    content: document.getElementById('newsContent').value.trim()
  };

  if (id) {
    const idx = newsList.findIndex(n => n.id === id);
    if (idx !== -1) newsList[idx] = { ...newsList[idx], ...data };
    showToast('แก้ไขข่าวสารสำเร็จ');
  } else {
    newsList.push({ id: genId('NEWS'), ...data, date: new Date().toISOString() });
    showToast('เพิ่มข่าวใหม่สำเร็จ');
  }
  dbSet(DB_KEYS.NEWS, newsList);
  closeNewsForm();
  renderAdminNews();
  renderAdminOverview();
}

function deleteNews(newsId) {
  if (!confirm('ยืนยันการลบข่าวนี้?')) return;
  let newsList = dbGet(DB_KEYS.NEWS, []);
  newsList = newsList.filter(n => n.id !== newsId);
  dbSet(DB_KEYS.NEWS, newsList);
  showToast('ลบข่าวสารแล้ว', 'secondary');
  renderAdminNews();
  renderAdminOverview();
}

/* -------- ตั้งค่าระบบ (QR Code) -------- */
function renderAdminSettings() {
  const settings = dbGet(DB_KEYS.SETTINGS, {});
  document.getElementById('settingsQrPreview').src = settings.qrCode || '';
  document.getElementById('qrUrlInput').value = '';
}

function handleQrUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function (ev) {
    const settings = dbGet(DB_KEYS.SETTINGS, {});
    settings.qrCode = ev.target.result; // เก็บเป็น base64 data URL ใน LocalStorage
    dbSet(DB_KEYS.SETTINGS, settings);
    document.getElementById('settingsQrPreview').src = settings.qrCode;
    showToast('อัปเดต QR Code สำเร็จ');
  };
  reader.readAsDataURL(file);
}

function handleSaveQrUrl() {
  const url = document.getElementById('qrUrlInput').value.trim();
  if (!url) { showToast('กรุณากรอกลิงก์รูปภาพ', 'danger'); return; }
  const settings = dbGet(DB_KEYS.SETTINGS, {});
  settings.qrCode = url;
  dbSet(DB_KEYS.SETTINGS, settings);
  document.getElementById('settingsQrPreview').src = url;
  showToast('อัปเดต QR Code สำเร็จ');
}

/* -------- ออเดอร์ -------- */
function renderAdminOrders() {
  const orders = dbGet(DB_KEYS.ORDERS, []).slice().sort((a, b) => new Date(b.date) - new Date(a.date));
  document.getElementById('adminOrderTableBody').innerHTML = orders.map(o => {
    const statusClass = o.status === ORDER_STATUS.APPROVED ? 'tlt-status-paid'
      : o.status === ORDER_STATUS.REJECTED ? 'tlt-status-rejected' : 'tlt-status-pending';

    const slipCell = o.slip
      ? `<img src="${o.slip}" class="tlt-slip-thumb" alt="สลิป" onclick="viewSlip('${o.id}')">`
      : `<span class="text-muted small">-</span>`;

    const actionCell = o.status === ORDER_STATUS.PENDING
      ? `<button class="btn btn-sm btn-tlt-primary me-1" onclick="approveOrder('${o.id}')"><i class="bi bi-check-lg"></i> อนุมัติ</button>
         <button class="btn btn-sm btn-outline-danger" onclick="rejectOrder('${o.id}')"><i class="bi bi-x-lg"></i> ปฏิเสธ</button>`
      : `<span class="text-muted small">-</span>`;

    return `
    <tr>
      <td class="fw-semibold">${escapeHtml(o.id)}</td>
      <td>${escapeHtml(o.userName)}</td>
      <td class="small">${o.courseNames.map(escapeHtml).join(', ')}</td>
      <td>${formatMoney(o.total)}</td>
      <td class="small text-muted">${formatDate(o.date)}</td>
      <td>${slipCell}</td>
      <td><span class="${statusClass}">${escapeHtml(o.status)}</span></td>
      <td class="text-end">${actionCell}</td>
    </tr>`;
  }).join('') || `<tr><td colspan="8" class="text-center text-muted py-4">ยังไม่มีออเดอร์</td></tr>`;
}

function viewSlip(orderId) {
  const order = dbGet(DB_KEYS.ORDERS, []).find(o => o.id === orderId);
  if (!order || !order.slip) return;
  document.getElementById('slipViewImg').src = order.slip;
  const modal = new bootstrap.Modal(document.getElementById('slipViewModal'));
  modal.show();
}

// แอดมินอนุมัติออเดอร์ -> ย้ายคอร์สที่ซื้อเข้า "ห้องเรียนของฉัน" ของลูกค้าทันที
function approveOrder(orderId) {
  const orders = dbGet(DB_KEYS.ORDERS, []);
  const orderIdx = orders.findIndex(o => o.id === orderId);
  if (orderIdx === -1) return;
  const order = orders[orderIdx];

  const users = dbGet(DB_KEYS.USERS, []);
  const userIdx = users.findIndex(u => u.email === order.userEmail);
  if (userIdx !== -1) {
    const owned = new Set(users[userIdx].myCourses || []);
    order.courseIds.forEach(id => owned.add(id));
    users[userIdx].myCourses = Array.from(owned);
    dbSet(DB_KEYS.USERS, users);
  }

  order.status = ORDER_STATUS.APPROVED;
  dbSet(DB_KEYS.ORDERS, orders);

  showToast(`อนุมัติออเดอร์ ${orderId} สำเร็จ คอร์สถูกเพิ่มในห้องเรียนของลูกค้าแล้ว`);
  renderAdminOrders();
  renderAdminOverview();
}

// แอดมินปฏิเสธออเดอร์ (ไม่ย้ายคอร์สเข้าห้องเรียน) - ลูกค้าจะเห็นสถานะ "ถูกปฏิเสธ"
function rejectOrder(orderId) {
  if (!confirm('ยืนยันการปฏิเสธออเดอร์นี้? ลูกค้าจะต้องอัปโหลดสลิปและสั่งซื้อใหม่')) return;
  const orders = dbGet(DB_KEYS.ORDERS, []);
  const orderIdx = orders.findIndex(o => o.id === orderId);
  if (orderIdx === -1) return;
  orders[orderIdx].status = ORDER_STATUS.REJECTED;
  dbSet(DB_KEYS.ORDERS, orders);
  showToast(`ปฏิเสธออเดอร์ ${orderId} แล้ว`, 'secondary');
  renderAdminOrders();
  renderAdminOverview();
}

/* -------- สมาชิก -------- */
function renderAdminMembers() {
  const users = dbGet(DB_KEYS.USERS, []).slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  document.getElementById('adminMemberTableBody').innerHTML = users.map(u => `
    <tr>
      <td class="fw-semibold">${escapeHtml(u.fullname)}</td>
      <td>${escapeHtml(u.email)}</td>
      <td class="small text-muted">${escapeHtml(u.address)}</td>
      <td>${(u.myCourses || []).length}</td>
      <td class="small text-muted">${formatDate(u.createdAt)}</td>
    </tr>`).join('') || `<tr><td colspan="5" class="text-center text-muted py-4">ยังไม่มีสมาชิก</td></tr>`;
}

/* ===================== INIT & EVENT BINDINGS ===================== */

document.addEventListener('DOMContentLoaded', function () {
  seedDatabase();

  // ----- Global navigation clicks (data-nav attribute ทุกที่ในหน้าเว็บ) -----
  document.body.addEventListener('click', function (e) {
    const navEl = e.target.closest('[data-nav]');
    if (navEl) {
      e.preventDefault();
      goToPage(navEl.dataset.nav);
    }
    if (e.target.closest('#navLogoutBtn')) {
      e.preventDefault();
      handleLogout();
    }
  });

  // ----- Auth forms -----
  document.getElementById('loginForm').addEventListener('submit', handleLogin);
  document.getElementById('registerForm').addEventListener('submit', handleRegister);
  document.getElementById('adminLoginForm').addEventListener('submit', handleAdminLogin);
  document.getElementById('btnAdminLogout').addEventListener('click', handleAdminLogout);

  // ----- Cart / Order -----
  document.getElementById('slipUploadInput').addEventListener('change', handleSlipUpload);
  document.getElementById('btnConfirmOrder').addEventListener('click', confirmOrder);
  document.getElementById('btnGoToMyCourses').addEventListener('click', () => goToPage('mycourses'));

  // ----- Admin tabs -----
  document.getElementById('adminTabs').addEventListener('click', function (e) {
    const tabEl = e.target.closest('[data-admintab]');
    if (tabEl) {
      e.preventDefault();
      switchAdminTab(tabEl.dataset.admintab);
    }
  });

  // ----- Admin: courses CRUD -----
  document.getElementById('btnAddCourse').addEventListener('click', () => openCourseForm(null));
  document.getElementById('btnCancelCourseForm').addEventListener('click', closeCourseForm);
  document.getElementById('courseForm').addEventListener('submit', handleCourseFormSubmit);
  document.getElementById('courseImageUpload').addEventListener('change', function () {
    handleImageFileUpload(this, 'courseImage', 'courseImagePreview');
  });
  document.getElementById('courseImage').addEventListener('input', function () {
    setImagePreview('courseImagePreview', this.value.trim());
  });

  // ----- Admin: news CRUD -----
  document.getElementById('btnAddNews').addEventListener('click', () => openNewsForm(null));
  document.getElementById('btnCancelNewsForm').addEventListener('click', closeNewsForm);
  document.getElementById('newsForm').addEventListener('submit', handleNewsFormSubmit);
  document.getElementById('newsImageUpload').addEventListener('change', function () {
    handleImageFileUpload(this, 'newsImage', 'newsImagePreview');
  });
  document.getElementById('newsImage').addEventListener('input', function () {
    setImagePreview('newsImagePreview', this.value.trim());
  });

  // ----- Admin: settings (QR code) -----
  document.getElementById('qrUploadInput').addEventListener('change', handleQrUpload);
  document.getElementById('btnSaveQrUrl').addEventListener('click', handleSaveQrUrl);

  // ----- ตรวจสถานะ session ตอนเปิดเว็บ -----
  const session = getSession();
  if (session && session.role === 'admin') {
    enterAdminDashboard();
  } else {
    if (session && session.role === 'student') loadCartFromStorage();
    renderNavbar();
    goToPage('home');
  }
});
