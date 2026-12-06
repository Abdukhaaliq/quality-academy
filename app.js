// ==========================================
// 1. INITIAL DATA, LIVE DATE & LOCALSTORAGE PERSISTENCE
// ==========================================
const STORAGE_KEY = 'quality_acadamy_fresh_start_v19';
const DEFAULT_PERSON_EMOJI = '👤';
const ACADEMY_LOGO_SRC = 'logo.jpeg';

const SOMALI_DAYS = ['Axad', 'Isniin', 'Talaado', 'Arbaco', 'Khamiis', 'Jimco', 'Sabti'];
const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getTodayFormatted() {
  const now = new Date();
  const dayName = SOMALI_DAYS[now.getDay()];
  const dayNum = String(now.getDate()).padStart(2, '0');
  const monthName = SHORT_MONTHS[now.getMonth()];
  const year = now.getFullYear();
  return `${dayName}, ${dayNum} ${monthName} ${year}`;
}

function getTodayShortDate() {
  const now = new Date();
  const dayNum = String(now.getDate()).padStart(2, '0');
  const monthName = SHORT_MONTHS[now.getMonth()];
  const year = now.getFullYear();
  return `${dayNum} ${monthName} ${year}`;
}

const ACADEMY_FALLBACK_SVG_DATA = 'data:image/svg+xml;utf8,' + encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
  <circle cx="100" cy="100" r="96" fill="#0B3B8C" stroke="#FFA70B" stroke-width="6"/>
  <circle cx="100" cy="100" r="74" fill="#FFFFFF" stroke="#0B3B8C" stroke-width="3"/>
  <text x="100" y="34" text-anchor="middle" fill="#FFFFFF" font-family="Arial, sans-serif" font-size="14" font-weight="bold">QUALITY ACADEMY</text>
  <polygon points="100,48 64,63 100,78 136,63" fill="#1E293B"/>
  <rect x="85" y="72" width="30" height="8" rx="2" fill="#1E293B"/>
  <ellipse cx="100" cy="105" rx="34" ry="12" transform="rotate(28 100 105)" fill="none" stroke="#1D4ED8" stroke-width="3.5"/>
  <ellipse cx="100" cy="105" rx="34" ry="12" transform="rotate(-28 100 105)" fill="none" stroke="#1D4ED8" stroke-width="3.5"/>
  <circle cx="100" cy="105" r="7" fill="#1D4ED8"/>
  <path d="M62 142 Q81 134 100 142 Q119 134 138 142 L138 154 Q119 146 100 154 Q81 146 62 154 Z" fill="#0B3B8C"/>
  <text x="100" y="183" text-anchor="middle" fill="#FFFFFF" font-family="Arial, sans-serif" font-size="11" font-weight="bold">PREPARATION & SCIENCE</text>
</svg>
`);

function handleLogoError(imgEl) {
  if (!imgEl || imgEl.dataset.fallbackApplied === 'true') return;
  imgEl.dataset.fallbackApplied = 'true';
  imgEl.src = ACADEMY_FALLBACK_SVG_DATA;
}

function compressImageDataUrl(rawDataUrl, maxWidth = 640, maxHeight = 640, quality = 0.78) {
  return new Promise(resolve => {
    if (!rawDataUrl || typeof rawDataUrl !== 'string' || !rawDataUrl.startsWith('data:image/')) {
      resolve(rawDataUrl || '');
      return;
    }

    const img = new Image();
    img.onload = function() {
      let { width, height } = img;
      if (width > maxWidth || height > maxHeight) {
        const ratio = Math.min(maxWidth / width, maxHeight / height);
        width = Math.max(1, Math.round(width * ratio));
        height = Math.max(1, Math.round(height * ratio));
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawDataUrl);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      const mimeType = rawDataUrl.startsWith('data:image/png') ? 'image/png' : 'image/jpeg';
      try {
        const compressed = mimeType === 'image/png'
          ? canvas.toDataURL('image/png')
          : canvas.toDataURL('image/jpeg', quality);
        resolve(compressed.length < rawDataUrl.length ? compressed : rawDataUrl);
      } catch (_err) {
        resolve(rawDataUrl);
      }
    };
    img.onerror = function() {
      resolve(rawDataUrl);
    };
    img.src = rawDataUrl;
  });
}

function readAndCompressImageFile(file, maxWidth = 640, maxHeight = 640, quality = 0.78) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Invalid image file'));
      return;
    }
    const reader = new FileReader();
    reader.onload = async function(e) {
      const compressed = await compressImageDataUrl(e.target.result || '', maxWidth, maxHeight, quality);
      resolve(compressed);
    };
    reader.onerror = function() {
      reject(new Error('Failed to read image'));
    };
    reader.readAsDataURL(file);
  });
}

function readDocumentFileAsObject(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('No file selected'));
      return;
    }
    const maxBytes = 2.5 * 1024 * 1024;
    if (file.size > maxBytes) {
      reject(new Error(`Faylka "${file.name}" wuu ka weyn yahay 2.5MB. Fadlan soo geli fayl ka yar.`));
      return;
    }
    const reader = new FileReader();
    reader.onload = async function(e) {
      let dataUrl = e.target.result || '';
      if (file.type && file.type.startsWith('image/')) {
        dataUrl = await compressImageDataUrl(dataUrl, 900, 900, 0.8);
      }
      resolve({
        name: file.name,
        type: file.type || 'application/octet-stream',
        sizeKB: Math.max(1, Math.round(file.size / 1024)),
        dataUrl
      });
    };
    reader.onerror = function() {
      reject(new Error(`Faylka "${file.name}" lama akhrin karin.`));
    };
    reader.readAsDataURL(file);
  });
}

const todayObj = new Date();

const defaultState = {
  isAuthenticated: false,
  authMode: 'login',
  currentUserName: 'Abaas Abduqaadir Jeylaani',
  currentUsername: 'admin',
  currentUserAvatar: ACADEMY_LOGO_SRC,
  profileFormOpen: false,
  activeTab: 'dashboard',
  role: 'Admin',
  searchQuery: '',
  studentClassFilter: 'ALL',
  studentFeeFilter: 'ALL',
  sidebarCollapsed: false,
  calendarView: 'Month',
  calendarMonthIndex: todayObj.getMonth(),
  calendarYear: todayObj.getFullYear(),
  selectedCalDay: todayObj.getDate(),
  registeredUsers: [
    { fullName: 'Abaas Abduqaadir Jeylaani', username: 'admin', password: '123456', role: 'Admin', avatarUrl: ACADEMY_LOGO_SRC },
    { fullName: 'maxamed Abdirahmaan', username: 'teacher', password: '123456', role: 'Teacher', avatarUrl: '' },
    { fullName: 'Maxamed Abdullahi shidane', username: 'accountant', password: '123456', role: 'Accountant', avatarUrl: '' },
    { fullName: 'Arday Tijaabo ah', username: 'student', password: '123456', role: 'Student', avatarUrl: '' }
  ],
  classes: [
    { id: 'CL-1', name: 'Fasal 1 (Magacaaga Geli)', room: 'Qolka 1', teacher: 'Macallin', capacity: 40, schedule: 'Sabti - Arbaco • 08:00 AM - 12:00 PM' },
    { id: 'CL-2', name: 'Fasal 2 (Magacaaga Geli)', room: 'Qolka 2', teacher: 'Macallin', capacity: 40, schedule: 'Sabti - Arbaco • 08:00 AM - 12:00 PM' },
    { id: 'CL-3', name: 'Fasal 3 (Magacaaga Geli)', room: 'Qolka 3', teacher: 'Macallin', capacity: 40, schedule: 'Sabti - Arbaco • 08:00 AM - 12:00 PM' }
  ],
  courses: [
    {
      id: 'CRS-101',
      title: 'Basic Computer',
      code: 'CMP-101',
      instructor: 'maxamed Abdirahmaan',
      days: 'Sabti - Arbaco',
      schedule: '08:30 AM - 10:00 AM',
      capacity: 40,
      imageUrl: '',
      enrolledStudents: [],
      description: 'Barashada aasaaska kombiyuutarka, Windows, Word, Excel, iyo xirfadaha xafiiska.'
    },
    {
      id: 'CRS-102',
      title: 'English',
      code: 'ENG-102',
      instructor: 'Macallin English',
      days: 'Sabti - Arbaco',
      schedule: '10:15 AM - 11:45 AM',
      capacity: 40,
      imageUrl: '',
      enrolledStudents: [],
      description: 'Horumarinta xirfadaha hadalka, dhegeysiga, akhriska, iyo qoraalka luqadda Ingiriisiga.'
    },
    {
      id: 'CRS-103',
      title: 'Preparation',
      code: 'PRP-103',
      instructor: 'Macallin Preparation',
      days: 'Sabti - Arbaco',
      schedule: '02:00 PM - 04:00 PM',
      capacity: 45,
      imageUrl: '',
      enrolledStudents: [],
      description: 'Diyaarinta ardayda ee imtixaanada, maaddooyinka sayniska/xisaabta, iyo xoojinta aasaaska.'
    }
  ],
  students: [],
  teachers: [],
  transactions: [],
  notices: [],
  monthlyFinance: [
    { month: 'Jul', income: 0, expense: 0 },
    { month: 'Aug', income: 0, expense: 0 },
    { month: 'Sep', income: 0, expense: 0 },
    { month: 'Oct', income: 0, expense: 0 },
    { month: 'Nov', income: 0, expense: 0 },
    { month: 'Dec', income: 0, expense: 0 }
  ],
  calendarEvents: {}
};

let state = loadState();
let pendingPhotoDataUrl = null;
let editingCourseId = null;
let pendingCourseImageDataUrl = null;

let editingTeacherId = null;
let pendingTeacherCvFile = null;
let pendingTeacherCertFiles = [];

function getDefaultNameByRole(role) {
  if (role === 'Teacher') return 'maxamed Abdirahmaan';
  if (role === 'Accountant') return 'Maxamed Abdullahi shidane';
  if (role === 'Student') return 'Arday Tijaabo ah';
  return 'Abaas Abduqaadir Jeylaani';
}

function getDefaultUsernameByRole(role) {
  if (role === 'Teacher') return 'teacher';
  if (role === 'Accountant') return 'accountant';
  if (role === 'Student') return 'student';
  return 'admin';
}

function generateAutoUsername(fullName, role) {
  const cleaned = (fullName || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.+|\.+$/g, '');
  const base = cleaned || (role || 'user').toLowerCase();

  let candidate = base;
  let counter = 1;
  while (
    state.registeredUsers.some(u => (u.username || '').toLowerCase() === candidate.toLowerCase())
  ) {
    counter += 1;
    candidate = `${base}${counter}`;
  }
  return candidate;
}

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const liveNow = new Date();
    if (saved) {
      const parsed = JSON.parse(saved);
      const role = parsed.role || defaultState.role;
      const matchedUser = Array.isArray(parsed.registeredUsers)
        ? parsed.registeredUsers.find(
            u =>
              (parsed.currentUsername && u.username === parsed.currentUsername) ||
              (parsed.currentUserName && u.fullName === parsed.currentUserName) ||
              u.role === role
          )
        : null;

      const resolvedAvatar = parsed.currentUserAvatar !== undefined
        ? parsed.currentUserAvatar
        : (matchedUser && matchedUser.avatarUrl !== undefined
            ? matchedUser.avatarUrl
            : (role === 'Admin' ? ACADEMY_LOGO_SRC : ''));

      return {
        ...defaultState,
        ...parsed,
        role,
        calendarMonthIndex: liveNow.getMonth(),
        calendarYear: liveNow.getFullYear(),
        selectedCalDay: liveNow.getDate(),
        currentUserName: parsed.currentUserName || (matchedUser ? matchedUser.fullName : getDefaultNameByRole(role)),
        currentUsername: parsed.currentUsername || (matchedUser ? matchedUser.username : getDefaultUsernameByRole(role)),
        currentUserAvatar: resolvedAvatar,
        profileFormOpen: false,
        registeredUsers: Array.isArray(parsed.registeredUsers) && parsed.registeredUsers.length
          ? parsed.registeredUsers.map(u => ({
              ...u,
              avatarUrl: u.avatarUrl !== undefined ? u.avatarUrl : (u.role === 'Admin' ? ACADEMY_LOGO_SRC : '')
            }))
          : defaultState.registeredUsers,
        classes: Array.isArray(parsed.classes) && parsed.classes.length
          ? parsed.classes.map((c, idx) => ({ id: c.id || `CL-${idx + 1}`, ...c }))
          : defaultState.classes.map(c => ({ ...c })),
        courses: Array.isArray(parsed.courses) && parsed.courses.length
          ? parsed.courses.map(cr => ({
              ...cr,
              days: cr.days || 'Sabti - Arbaco',
              schedule: cr.schedule || '',
              imageUrl: cr.imageUrl || '',
              enrolledStudents: Array.isArray(cr.enrolledStudents) ? cr.enrolledStudents : []
            }))
          : defaultState.courses.map(cr => ({ ...cr, imageUrl: '', enrolledStudents: [] })),
        students: Array.isArray(parsed.students) ? parsed.students : [],
        teachers: Array.isArray(parsed.teachers)
          ? parsed.teachers.map(t => ({
              ...t,
              username: t.username || '',
              salary: Number(t.salary || 0),
              cvFile: t.cvFile || null,
              certificates: Array.isArray(t.certificates) ? t.certificates : []
            }))
          : [],
        transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
        notices: Array.isArray(parsed.notices) ? parsed.notices : [],
        monthlyFinance: Array.isArray(parsed.monthlyFinance) && parsed.monthlyFinance.length
          ? parsed.monthlyFinance
          : defaultState.monthlyFinance,
        calendarEvents: parsed.calendarEvents && typeof parsed.calendarEvents === 'object'
          ? parsed.calendarEvents
          : {},
        isAuthenticated: false,
        authMode: 'login'
      };
    }
  } catch (e) {
    console.warn('LocalStorage error:', e);
  }
  return JSON.parse(JSON.stringify(defaultState));
}

function saveState() {
  try {
    const { isAuthenticated, authMode, profileFormOpen, ...persistable } = state;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(persistable));
  } catch (e) {
    console.warn('Save error:', e);
    alert('Xogta faylasha aad soo gelisay aad bay u culus yihiin keydka browser-ka. Fadlan soo geli faylal ka yar (ka yar 2MB).');
  }
}

function clearAllSystemData() {
  if (!hasPermission(['Admin'])) {
    alert('Kaliya Admin ayaa tirtiri kara xogta nidaamka.');
    return;
  }
  if (confirm('Ma hubtaa inaad nadiifiso xogta nidaamka?')) {
    state.students = [];
    state.teachers = [];
    state.classes = defaultState.classes.map(c => ({ ...c }));
    state.courses = defaultState.courses.map(cr => ({ ...cr, imageUrl: '', enrolledStudents: [] }));
    state.transactions = [];
    state.notices = [];
    state.calendarEvents = {};
    state.monthlyFinance = defaultState.monthlyFinance.map(m => ({ ...m }));
    saveState();
    renderAll();
  }
}

// ==========================================
// 1B. ROLE PERMISSIONS & PRIVACY HELPERS
// ==========================================
function hasPermission(allowedRoles) {
  return allowedRoles.includes(state.role);
}

function canViewTeacherPrivateData(teacher) {
  if (!teacher) return false;
  if (state.role === 'Admin') return true;
  if (state.role !== 'Teacher') return false;

  const currUser = (state.currentUsername || '').trim().toLowerCase();
  const currName = (state.currentUserName || '').trim().toLowerCase();
  const tUser = (teacher.username || '').trim().toLowerCase();
  const tName = (teacher.name || '').trim().toLowerCase();

  if (tUser && currUser && tUser === currUser) return true;
  if (tName && currName && tName === currName) return true;
  return false;
}

function isCourseAssignedToCurrentTeacher(course) {
  if (state.role !== 'Teacher') return true;
  const instructorStr = (course.instructor || '').trim().toLowerCase();
  if (!instructorStr) return false;

  const fullName = (state.currentUserName || '').trim().toLowerCase();
  const username = (state.currentUsername || '').trim().toLowerCase();

  return (
    (fullName && (instructorStr.includes(fullName) || fullName.includes(instructorStr))) ||
    (username && username !== 'teacher' && instructorStr.includes(username))
  );
}

function getCoursesVisibleToCurrentUser() {
  if (state.role === 'Teacher') {
    return state.courses.filter(cr => isCourseAssignedToCurrentTeacher(cr));
  }
  return state.courses;
}

function getRoleMeta(role = state.role) {
  const map = {
    Admin: {
      title: 'Maamulaha Guud (Admin)',
      badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
      summary: 'Awood buuxda: wuxuu maamulaa koorsooyinka, fasallada, ardayda, macallimiinta (CV, Shahaadooyin & Mushaar), ogeysiisyada, iyo xisaabaadka.'
    },
    Teacher: {
      title: 'Macallin (Teacher)',
      badgeClass: 'bg-blue-100 text-blue-800 border-blue-200',
      summary: 'Wuxuu arki karaa koorsooyinkiisa, xaadirinta, imtixaanada, iyo faylkiisa gaarka ah (CV, Shahaadooyin & Mushaar).'
    },
    Accountant: {
      title: 'Xisaabiye (Accountant)',
      badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      summary: 'Wuxuu maamulaa dakhliga, kharashaadka, iyo xaaladda Fee-ga (Paid / Pending) ee ardayda.'
    },
    Student: {
      title: 'Arday (Student)',
      badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-200',
      summary: 'Wuxuu eegi karaa koorsooyinka (Basic Computer, English, Preparation) wuxuuna iska diiwaangelin karaa.'
    }
  };
  return map[role] || map.Admin;
}

function hideRoleSwitcherInDashboard() {
  const roleSelect = document.getElementById('roleSelect');
  if (roleSelect) {
    roleSelect.classList.add('hidden');
    const wrapper = roleSelect.closest('label, div');
    if (wrapper && wrapper.children.length === 1 && wrapper.id !== 'sidebar' && wrapper.id !== 'app') {
      wrapper.classList.add('hidden');
    }
  }
}

function replaceQBadgeWithLogo(root = document) {
  const candidates = root.querySelectorAll('a, button, div, span');
  candidates.forEach(el => {
    if (el.dataset.qReplaced === 'true') return;
    if (el.children.length > 0) return;

    const txt = (el.textContent || '').trim();
    if (txt === 'Q') {
      el.dataset.qReplaced = 'true';
      el.textContent = '';
      el.classList.remove('bg-[#0D213F]', 'text-[#FFA70B]', 'font-extrabold', 'font-bold');
      el.classList.add('p-0', 'overflow-hidden', 'bg-white', 'flex', 'items-center', 'justify-center');
      el.innerHTML = `<img src="${ACADEMY_LOGO_SRC}" onerror="handleLogoError(this)" alt="Quality Academy Logo" class="w-full h-full object-cover rounded-xl" />`;
    }
  });
}

function applyAcademyBrandLogo() {
  replaceQBadgeWithLogo(document);

  const logoImg = document.querySelector('img[alt*="Quality"], img[alt*="Academy"], img[alt*="Logo"], #authScreen img, #sidebar img');
  if (logoImg) {
    logoImg.dataset.fallbackApplied = 'false';
    logoImg.onerror = function() { handleLogoError(this); };
    logoImg.src = ACADEMY_LOGO_SRC;
    logoImg.alt = 'Quality Academy Logo';
    logoImg.classList.remove('hidden');
    logoImg.classList.add('object-cover');
  }
}

// ==========================================
// 1C. LOGIN, AUTO-USERNAME SIGN UP, ACCOUNT FORM & LOGOUT
// ==========================================
function ensureLoginErrorElement() {
  let errEl = document.getElementById('loginErrorMsg');
  if (!errEl) {
    const loginForm = document.querySelector('#loginBox form');
    if (!loginForm) return null;

    errEl = document.createElement('p');
    errEl.id = 'loginErrorMsg';
    errEl.className = 'hidden text-xs font-bold text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2';

    const submitBtn = loginForm.querySelector('button[type="submit"]');
    if (submitBtn) {
      loginForm.insertBefore(errEl, submitBtn);
    } else {
      loginForm.appendChild(errEl);
    }
  }
  return errEl;
}

function showLoginError(message) {
  const errEl = ensureLoginErrorElement();
  if (!errEl) return;
  errEl.textContent = message;
  errEl.classList.remove('hidden');
}

function clearLoginError() {
  const errEl = document.getElementById('loginErrorMsg');
  if (!errEl) return;
  errEl.textContent = '';
  errEl.classList.add('hidden');
}

function bindLoginInputClear() {
  const userInput = document.getElementById('loginUsername');
  const pwInput = document.getElementById('loginPassword');

  if (userInput && !userInput.dataset.errBound) {
    userInput.dataset.errBound = 'true';
    userInput.addEventListener('input', clearLoginError);
  }
  if (pwInput && !pwInput.dataset.errBound) {
    pwInput.dataset.errBound = 'true';
    pwInput.addEventListener('input', clearLoginError);
  }
}

function switchAuthMode(mode) {
  state.authMode = mode;
  clearLoginError();
  syncAuthScreen();
}

function togglePasswordField(inputId, btnId) {
  const input = document.getElementById(inputId);
  const btn = document.getElementById(btnId);
  if (!input || !btn) return;

  if (input.type === 'password') {
    input.type = 'text';
    btn.textContent = 'HIDE';
  } else {
    input.type = 'password';
    btn.textContent = 'SHOW';
  }
}

function handleLoginSubmit(e) {
  e.preventDefault();
  clearLoginError();

  const userInput = document.getElementById('loginUsername');
  const pwInput = document.getElementById('loginPassword');
  const rawUser = userInput ? userInput.value.trim() : '';
  const rawPw = pwInput ? pwInput.value : '';

  const matchedAccount = state.registeredUsers.find(
    u => u.username.toLowerCase() === rawUser.toLowerCase()
  );

  if (!matchedAccount) {
    showLoginError('Username-ka aad gelisay waa khalad.');
    return;
  }

  if (matchedAccount.password !== rawPw) {
    showLoginError('Password-ka aad gelisay waa khalad.');
    return;
  }

  const chosenRole = matchedAccount.role || 'Admin';
  state.currentUserName = matchedAccount.fullName;
  state.currentUsername = matchedAccount.username;
  state.currentUserAvatar = matchedAccount.avatarUrl !== undefined
    ? matchedAccount.avatarUrl
    : (chosenRole === 'Admin' ? ACADEMY_LOGO_SRC : '');

  state.role = chosenRole;
  state.isAuthenticated = true;
  state.activeTab = chosenRole === 'Student' ? 'courses' : 'dashboard';
  state.profileFormOpen = false;
  pendingPhotoDataUrl = null;

  saveState();
  renderAll();
}

function handleRegisterSubmit(e) {
  e.preventDefault();
  const fullName = document.getElementById('regFullName').value.trim();
  const password = document.getElementById('regPassword').value;
  const confirmPassword = document.getElementById('regConfirmPassword').value;
  const role = document.getElementById('regRole').value;

  if (!fullName) {
    alert('Fadlan geli magacaaga oo buuxa.');
    return;
  }

  if (password !== confirmPassword) {
    alert('Password-ka iyo Confirm Password isma laha! Fadlan hubi.');
    return;
  }

  const generatedUsername = generateAutoUsername(fullName, role);
  const avatar = role === 'Admin' ? ACADEMY_LOGO_SRC : '';

  state.registeredUsers.unshift({
    fullName,
    username: generatedUsername,
    password,
    role,
    avatarUrl: avatar
  });

  state.currentUserName = fullName;
  state.currentUsername = generatedUsername;
  state.currentUserAvatar = avatar;
  state.role = role;
  state.isAuthenticated = true;
  state.activeTab = role === 'Student' ? 'courses' : 'dashboard';
  state.profileFormOpen = false;
  pendingPhotoDataUrl = null;

  saveState();
  e.target.reset();
  alert(`Akoonkaaga waa la sameeyey!\nMagaca: ${fullName}\nUsername-ka uu nidaamku kuu sameeyey: ${generatedUsername}`);
  renderAll();
}

function logoutUser() {
  saveState();
  state.isAuthenticated = false;
  state.authMode = 'login';
  state.profileFormOpen = false;
  pendingPhotoDataUrl = null;
  clearLoginError();
  renderAll();
}

function toggleAccountForm(event) {
  if (event) event.stopPropagation();
  state.profileFormOpen = !state.profileFormOpen;
  pendingPhotoDataUrl = null;
  renderAccountForm();
}

function closeAccountForm() {
  if (!state.profileFormOpen) return;
  state.profileFormOpen = false;
  pendingPhotoDataUrl = null;
  renderAccountForm();
}

function getPreviewAvatarUrl() {
  return pendingPhotoDataUrl !== null ? pendingPhotoDataUrl : (state.currentUserAvatar || '');
}

function updateFormAvatarPreview() {
  const previewEl = document.getElementById('accountFormAvatarPreview');
  if (!previewEl) return;
  const src = getPreviewAvatarUrl();
  if (src) {
    previewEl.className = 'w-11 h-11 rounded-full overflow-hidden border-2 border-amber-400 flex items-center justify-center shrink-0 bg-white';
    previewEl.innerHTML = `<img src="${src}" onerror="handleLogoError(this)" alt="Preview" class="w-full h-full object-cover" />`;
  } else {
    previewEl.className = 'w-11 h-11 rounded-full bg-slate-100 text-[#0D213F] text-lg flex items-center justify-center border border-slate-200 select-none shrink-0';
    previewEl.textContent = DEFAULT_PERSON_EMOJI;
  }
}

async function handleAccountPhotoSelect(event) {
  const file = event.target.files && event.target.files[0];
  event.target.value = '';
  if (!file) return;

  if (!file.type.startsWith('image/')) {
    alert('Fadlan dooro fayl sawir ah (JPG, PNG, WEBP).');
    return;
  }

  try {
    const compressed = await readAndCompressImageFile(file, 360, 360, 0.8);
    pendingPhotoDataUrl = compressed;
    updateFormAvatarPreview();
  } catch (_err) {
    alert('Sawirka lama soo rarin. Fadlan mar kale isku day.');
  }
}

function useAcademyLogoInForm() {
  pendingPhotoDataUrl = ACADEMY_LOGO_SRC;
  updateFormAvatarPreview();
}

function clearFormPhotoSelection() {
  pendingPhotoDataUrl = '';
  updateFormAvatarPreview();
}

function handleAccountFormSubmit(e) {
  e.preventDefault();
  const nameInput = document.getElementById('accFormFullName');
  const updatedName = nameInput ? nameInput.value.trim() : '';

  if (!updatedName) {
    alert('Fadlan geli magaca akoonka.');
    return;
  }

  const finalAvatar = pendingPhotoDataUrl !== null ? pendingPhotoDataUrl : (state.currentUserAvatar || '');
  state.currentUserName = updatedName;
  state.currentUserAvatar = finalAvatar;

  const userObj = state.registeredUsers.find(
    u => u.username === state.currentUsername || u.fullName === updatedName || u.role === state.role
  );
  if (userObj) {
    userObj.fullName = updatedName;
    userObj.avatarUrl = finalAvatar;
  }

  pendingPhotoDataUrl = null;
  state.profileFormOpen = false;
  saveState();
  renderAll();
}

function renderAccountForm() {
  let container = document.getElementById('accountFormPopover');
  const nameEl = document.getElementById('headerUserName');
  const anchorContainer = nameEl ? nameEl.closest('div.relative') || nameEl.parentElement : null;

  if (!anchorContainer) return;
  anchorContainer.classList.add('relative');

  if (!container) {
    container = document.createElement('div');
    container.id = 'accountFormPopover';
    container.addEventListener('click', e => e.stopPropagation());
    anchorContainer.appendChild(container);
  }

  if (!state.profileFormOpen) {
    container.className = 'hidden';
    container.innerHTML = '';
    return;
  }

  const meta = getRoleMeta(state.role);
  const displayName = state.currentUserName || getDefaultNameByRole(state.role);
  const uname = state.currentUsername || getDefaultUsernameByRole(state.role);
  const previewAvatar = getPreviewAvatarUrl();

  container.className = 'fixed sm:absolute right-3 sm:right-0 top-16 sm:top-full sm:mt-2 w-80 h-80 bg-white rounded-2xl shadow-2xl border border-slate-200 p-3.5 z-50 text-left fade-in overflow-y-auto';
  container.innerHTML = `
    <form id="accountProfileForm" onsubmit="handleAccountFormSubmit(event)" class="min-h-full flex flex-col justify-between gap-2">
      <div class="flex items-center justify-between pb-1.5 border-b border-slate-100">
        <div class="flex items-center gap-1.5 min-w-0">
          <span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full border shrink-0 ${meta.badgeClass}">${state.role}</span>
          <span class="text-[11px] font-bold text-slate-400 truncate">@${uname}</span>
        </div>
        <button type="button" onclick="closeAccountForm()" class="text-slate-400 hover:text-slate-700 text-xs font-bold px-1.5 py-0.5 rounded hover:bg-slate-100 shrink-0">✕</button>
      </div>

      <div class="flex items-center gap-2.5 bg-slate-50 p-2 rounded-xl border border-slate-100">
        <div id="accountFormAvatarPreview" class="${
          previewAvatar
            ? 'w-11 h-11 rounded-full overflow-hidden border-2 border-amber-400 flex items-center justify-center shrink-0 bg-white'
            : 'w-11 h-11 rounded-full bg-slate-100 text-[#0D213F] text-lg flex items-center justify-center border border-slate-200 select-none shrink-0'
        }">
          ${previewAvatar
            ? `<img src="${previewAvatar}" onerror="handleLogoError(this)" alt="Preview" class="w-full h-full object-cover" />`
            : DEFAULT_PERSON_EMOJI
          }
        </div>
        <div class="flex-1 min-w-0">
          <p class="text-[11px] font-bold text-slate-700 truncate">Sawirka / Logo</p>
          <div class="flex items-center gap-1 mt-1 flex-wrap">
            <label class="cursor-pointer bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-[10px] font-bold px-2 py-0.5 rounded-md transition">
              Sawir
              <input type="file" accept="image/*" onchange="handleAccountPhotoSelect(event)" class="hidden" />
            </label>
            <button type="button" onclick="useAcademyLogoInForm()" class="bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 text-[10px] font-bold px-1.5 py-0.5 rounded-md transition">
              Logo
            </button>
            <button type="button" onclick="clearFormPhotoSelection()" class="bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[10px] font-bold px-1.5 py-0.5 rounded-md transition">
              ${DEFAULT_PERSON_EMOJI}
            </button>
          </div>
        </div>
      </div>

      <div>
        <label for="accFormFullName" class="block text-[10px] font-bold uppercase text-slate-400 mb-0.5">Magaca Akoonka</label>
        <input id="accFormFullName" type="text" required value="${displayName.replace(/"/g, '"')}"
          class="w-full text-xs font-bold text-slate-800 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#0D213F]" />
      </div>

      <p class="text-[11px] text-slate-500 leading-snug bg-slate-50/80 p-2 rounded-lg border border-slate-100 break-words">
        ${meta.summary}
      </p>

      <div class="pt-1.5 border-t border-slate-100 flex items-center justify-between gap-1.5">
        <button type="button" onclick="logoutUser()" class="bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-[11px] font-bold px-2.5 py-1.5 rounded-lg transition">
          Logout
        </button>
        <button type="submit" class="bg-[#0D213F] hover:bg-[#173666] text-[#FFA70B] text-[11px] font-extrabold px-3.5 py-1.5 rounded-lg transition">
          Save Form
        </button>
      </div>
    </form>
  `;
}

document.addEventListener('click', () => {
  if (state.profileFormOpen) {
    closeAccountForm();
  }
});

function syncLiveDateBadges() {
  const formatted = getTodayFormatted();
  const iso = getTodayISO();

  const authDateEl = document.getElementById('authTodayDate');
  if (authDateEl) authDateEl.textContent = formatted;

  const headerDateEl = document.getElementById('headerTodayDate');
  if (headerDateEl) headerDateEl.textContent = `Maanta: ${formatted}`;

  const sidebarDateEl = document.getElementById('sidebarTodayDate');
  if (sidebarDateEl) sidebarDateEl.textContent = `Maanta: ${iso}`;
}

function syncAuthChoiceButtons() {
  const loginBtn = document.getElementById('choiceLoginBtn');
  const regBtn = document.getElementById('choiceRegisterBtn');
  if (!loginBtn || !regBtn) return;

  if (state.authMode === 'register') {
    regBtn.className = 'py-2.5 px-4 rounded-xl text-xs font-extrabold transition flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-sm';
    loginBtn.className = 'py-2.5 px-4 rounded-xl text-xs font-extrabold transition flex items-center justify-center gap-2 text-slate-600 hover:text-slate-900';
  } else {
    loginBtn.className = 'py-2.5 px-4 rounded-xl text-xs font-extrabold transition flex items-center justify-center gap-2 bg-[#0752C4] text-white shadow-sm';
    regBtn.className = 'py-2.5 px-4 rounded-xl text-xs font-extrabold transition flex items-center justify-center gap-2 text-slate-600 hover:text-slate-900';
  }
}

function syncAuthScreen() {
  const authScreen = document.getElementById('authScreen');
  const app = document.getElementById('app');
  const loginBox = document.getElementById('loginBox');
  const registerBox = document.getElementById('registerBox');
  const headline = document.getElementById('authHeadline');
  const description = document.getElementById('authDescription');

  ensureLoginErrorElement();
  bindLoginInputClear();
  syncLiveDateBadges();
  applyAcademyBrandLogo();
  syncAuthChoiceButtons();

  if (state.isAuthenticated) {
    authScreen.classList.add('hidden');
    app.classList.remove('hidden');
    app.classList.add('flex');
  } else {
    authScreen.classList.remove('hidden');
    app.classList.add('hidden');
    app.classList.remove('flex');

    if (state.authMode === 'register') {
      loginBox.classList.add('hidden');
      registerBox.classList.remove('hidden');
      headline.textContent = 'JOIN QUALITY ACADEMY';
      description.textContent = 'Sameyso akoon cusub — nidaamku wuxuu si toos ah kuu siinayaa Username gaar ah si aad u gasho koorsooyinka iyo maamulka.';
    } else {
      loginBox.classList.remove('hidden');
      registerBox.classList.add('hidden');
      headline.textContent = 'QUALITY ACADEMY';
      description.textContent = 'Quality Academy — Basic Computer, English, Preparation, fasallada, iyo maamulka dugsiga.';
    }
  }
}

// ==========================================
// 2. NAVIGATION & SIDEBAR RENDERING
// ==========================================
const navItems = [
  { id: 'dashboard', label: 'Dashboard', sub: 'Guudmar', roles: ['Admin', 'Teacher', 'Accountant', 'Student'], icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6' },
  { id: 'courses', label: 'Courses', sub: 'Basic Computer • English • Prep', roles: ['Admin', 'Teacher', 'Student'], icon: 'M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253' },
  { id: 'students', label: 'Ardayda', sub: 'Students', roles: ['Admin', 'Teacher', 'Accountant'], icon: 'M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z' },
  { id: 'teachers', label: 'Macallimiinta', sub: 'CV, Shahaadooyin & Mushaar', roles: ['Admin', 'Teacher'], icon: 'M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z' },
  { id: 'classes', label: 'Fasallada & Jadwalka', sub: 'Classes', roles: ['Admin', 'Teacher'], icon: 'M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4' },
  { id: 'attendance', label: 'Xaadirinta', sub: 'Attendance', roles: ['Admin', 'Teacher'], icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4' },
  { id: 'exams', label: 'Imtixaanada', sub: 'Exams & Grades', roles: ['Admin', 'Teacher'], icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z' },
  { id: 'finance', label: 'Lacagaha & Xisaabta', sub: 'Account & Fees', roles: ['Admin', 'Accountant'], icon: 'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z' },
  { id: 'notices', label: 'Ogeysiisyada', sub: 'Notice Board', roles: ['Admin', 'Teacher', 'Accountant', 'Student'], icon: 'M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z' },
  { id: 'settings', label: 'Dejinta', sub: 'Settings', roles: ['Admin'], icon: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z' }
];

function getAllowedNavItems() {
  return navItems.filter(item => item.roles.includes(state.role));
}

function renderHeaderActions() {
  const addStudentBtn = document.querySelector('button[onclick="openModal(\'studentModal\')"]');
  const addNoticeBtn = document.querySelector('button[onclick="openModal(\'noticeModal\')"]');

  if (addStudentBtn) {
    addStudentBtn.classList.toggle('hidden', !hasPermission(['Admin']));
  }
  if (addNoticeBtn) {
    addNoticeBtn.classList.toggle('hidden', !hasPermission(['Admin']));
  }
}

function bindInteractiveProfileTrigger() {
  const nameEl = document.getElementById('headerUserName');
  const avatarEl = document.getElementById('headerUserAvatar');
  const roleEl = document.getElementById('headerUserRole');
  const displayName = state.currentUserName || getDefaultNameByRole(state.role);

  if (roleEl) roleEl.textContent = state.role;

  if (nameEl) {
    nameEl.textContent = displayName;
    nameEl.title = `Click si aad u furto form-ka akoonka (${displayName} • ${state.role})`;
    nameEl.classList.add('cursor-pointer', 'hover:text-amber-600', 'transition');
    nameEl.onclick = toggleAccountForm;
  }

  if (avatarEl) {
    const parent = avatarEl.parentElement;
    const freshAvatar = document.createElement('span');
    freshAvatar.id = 'headerUserAvatar';
    freshAvatar.title = `Click si aad u furto form-ka akoonka (${displayName})`;
    freshAvatar.onclick = toggleAccountForm;

    if (state.currentUserAvatar) {
      freshAvatar.className = 'w-9 h-9 rounded-full overflow-hidden border border-amber-400/60 flex items-center justify-center cursor-pointer hover:ring-2 hover:ring-amber-300 transition shrink-0 bg-white';
      freshAvatar.innerHTML = `<img src="${state.currentUserAvatar}" onerror="handleLogoError(this)" alt="${displayName}" class="w-full h-full object-cover" />`;
    } else {
      freshAvatar.className = 'w-9 h-9 rounded-full bg-slate-100 text-[#0D213F] text-lg flex items-center justify-center cursor-pointer hover:bg-amber-100 hover:ring-2 hover:ring-amber-300 transition select-none shrink-0';
      freshAvatar.textContent = DEFAULT_PERSON_EMOJI;
    }

    if (parent && avatarEl.parentNode === parent) {
      parent.replaceChild(freshAvatar, avatarEl);
    }
  }

  renderAccountForm();
}

function renderSidebar() {
  applyAcademyBrandLogo();
  hideRoleSwitcherInDashboard();
  syncLiveDateBadges();

  const allowedNav = getAllowedNavItems();
  if (!allowedNav.some(item => item.id === state.activeTab)) {
    state.activeTab = state.role === 'Student' ? 'courses' : 'dashboard';
  }

  const nav = document.getElementById('sidebarNav');
  nav.innerHTML = allowedNav.map(item => {
    const active = state.activeTab === item.id;
    return `
      <button onclick="switchTab('${item.id}')" class="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition ${
        active
          ? 'bg-[#173666] text-[#FFA70B] font-semibold shadow-xs border-l-4 border-[#FFA70B]'
          : 'text-slate-300 hover:bg-[#132C52] hover:text-white'
      }">
        <svg class="w-5 h-5 shrink-0 ${active ? 'text-[#FFA70B]' : 'text-slate-400'}" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="${item.icon}"/>
        </svg>
        <div class="sidebar-label leading-tight overflow-hidden">
          <div class="text-xs font-semibold truncate">${item.label}</div>
          <div class="text-[10px] opacity-65 truncate">${item.sub}</div>
        </div>
      </button>
    `;
  }).join('');

  const noticeBadgeEl = document.getElementById('noticeBadge');
  if (noticeBadgeEl) noticeBadgeEl.textContent = state.notices.length;

  bindInteractiveProfileTrigger();
  renderHeaderActions();
  replaceQBadgeWithLogo(document);
}

function switchTab(tabId) {
  const target = navItems.find(item => item.id === tabId);
  if (!target || !target.roles.includes(state.role)) {
    state.activeTab = state.role === 'Student' ? 'courses' : 'dashboard';
  } else {
    state.activeTab = tabId;
  }
  state.profileFormOpen = false;
  pendingPhotoDataUrl = null;
  saveState();
  toggleMobileSidebar(false);
  renderAll();
}

function toggleSidebarCollapse() {
  state.sidebarCollapsed = !state.sidebarCollapsed;
  const sb = document.getElementById('sidebar');
  const labels = document.querySelectorAll('.sidebar-label');
  if (state.sidebarCollapsed) {
    sb.classList.remove('w-64');
    sb.classList.add('w-20');
    labels.forEach(el => el.classList.add('hidden'));
  } else {
    sb.classList.remove('w-20');
    sb.classList.add('w-64');
    labels.forEach(el => el.classList.remove('hidden'));
  }
  hideRoleSwitcherInDashboard();
  replaceQBadgeWithLogo(document);
}

function toggleMobileSidebar(show) {
  const sb = document.getElementById('sidebar');
  const bd = document.getElementById('mobileBackdrop');
  if (show) {
    sb.classList.remove('-translate-x-full');
    bd.classList.remove('hidden');
  } else {
    sb.classList.add('-translate-x-full');
    bd.classList.add('hidden');
  }
}

function handleGlobalSearch(q) {
  state.searchQuery = q.trim().toLowerCase();
  renderMain();
}

// ==========================================
// 3. INTERACTIVE ACTIONS (COURSES, STUDENTS, TEACHERS)
// ==========================================
function ensureCourseModalExists() {
  if (document.getElementById('courseModal')) return;
  const modal = document.createElement('div');
  modal.id = 'courseModal';
  modal.className = 'fixed inset-0 bg-slate-900/50 hidden items-center justify-center z-50 p-4';
  modal.innerHTML = `
    <div class="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
      <div class="flex items-center justify-between border-b border-slate-100 pb-3">
        <h3 id="courseModalTitle" class="text-base font-bold text-slate-800">Ku Dar Koorso Cusub (Admin)</h3>
        <button onclick="closeModal('courseModal')" class="text-slate-400 hover:text-slate-700 font-bold">✕</button>
      </div>
      <form onsubmit="saveCourseForm(event)" class="space-y-3 text-xs">
        <div class="flex items-center gap-3 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
          <div id="courseFormImagePreview" class="w-16 h-12 rounded-lg bg-white border border-slate-200 overflow-hidden flex items-center justify-center shrink-0 text-[10px] font-bold text-slate-400">
            Sawir La'aan
          </div>
          <div class="flex-1 min-w-0">
            <p class="font-bold text-slate-700">Sawirka Koorsada (Wuu keydsamayaa)</p>
            <div class="flex items-center gap-1.5 mt-1">
              <label class="cursor-pointer bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-[10px] font-bold px-2.5 py-1 rounded-md transition">
                Soo Geli Sawir
                <input type="file" accept="image/*" onchange="handleCourseImageSelect(event)" class="hidden" />
              </label>
              <button type="button" onclick="clearCourseImageSelection()" class="bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-[10px] font-bold px-2 py-1 rounded-md transition">
                Ka Saar
              </button>
            </div>
          </div>
        </div>

        <div>
          <label class="block font-bold text-slate-600 mb-1">Magaca Koorsada</label>
          <input id="crsTitle" type="text" required placeholder="Tusaale: Graphic Design"
            class="w-full border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-[#0D213F]" />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block font-bold text-slate-600 mb-1">Code-ka Koorsada</label>
            <input id="crsCode" type="text" required placeholder="GPH-104"
              class="w-full border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-[#0D213F]" />
          </div>
          <div>
            <label class="block font-bold text-slate-600 mb-1">Tirada Ardayda (Capacity)</label>
            <input id="crsCapacity" type="number" min="1" value="35" required
              class="w-full border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-[#0D213F]" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block font-bold text-slate-600 mb-1">Maalmaha Koorsadu Baxayso</label>
            <input id="crsDays" type="text" required placeholder="Tusaale: Sabti - Arbaco"
              class="w-full border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-[#0D213F]" />
          </div>
          <div>
            <label class="block font-bold text-slate-600 mb-1">Jadwalka / Waqtiga</label>
            <input id="crsSchedule" type="text" required placeholder="Tusaale: 08:30 AM - 10:00 AM"
              class="w-full border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-[#0D213F]" />
          </div>
        </div>
        <div>
          <label class="block font-bold text-slate-600 mb-1">Macallinka Bixiya</label>
          <input id="crsInstructor" type="text" required placeholder="Magaca Macallinka bixinaya koorsada"
            class="w-full border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-[#0D213F]" />
        </div>
        <div>
          <label class="block font-bold text-slate-600 mb-1">Faahfaahin Kooban</label>
          <textarea id="crsDesc" rows="2" placeholder="Faahfaahinta koorsada..."
            class="w-full border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-[#0D213F]"></textarea>
        </div>
        <div class="pt-2 flex justify-end gap-2">
          <button type="button" onclick="closeModal('courseModal')" class="px-4 py-2 rounded-lg border border-slate-200 font-semibold text-slate-600">Jooji</button>
          <button id="courseModalSubmitBtn" type="submit" class="px-4 py-2 rounded-lg bg-[#0D213F] text-[#FFA70B] font-bold">Keydi Koorsada</button>
        </div>
      </form>
    </div>
  `;
  document.body.appendChild(modal);
}

function updateCourseFormImagePreview() {
  const preview = document.getElementById('courseFormImagePreview');
  if (!preview) return;
  if (pendingCourseImageDataUrl) {
    preview.innerHTML = `<img src="${pendingCourseImageDataUrl}" alt="Course Preview" class="w-full h-full object-cover" />`;
  } else {
    preview.innerHTML = `<span>Sawir La'aan</span>`;
  }
}

async function handleCourseImageSelect(event) {
  const file = event.target.files && event.target.files[0];
  event.target.value = '';
  if (!file) return;

  if (!file.type.startsWith('image/')) {
    alert('Fadlan dooro fayl sawir ah (JPG, PNG, WEBP).');
    return;
  }

  try {
    pendingCourseImageDataUrl = await readAndCompressImageFile(file, 640, 420, 0.78);
    updateCourseFormImagePreview();
  } catch (_err) {
    alert('Sawirka koorsada lama soo rarin.');
  }
}

function clearCourseImageSelection() {
  pendingCourseImageDataUrl = '';
  updateCourseFormImagePreview();
}

function openAddCourseModal() {
  if (!hasPermission(['Admin'])) {
    alert('Kaliya Admin ayaa ku dari kara koorso cusub.');
    return;
  }
  ensureCourseModalExists();
  editingCourseId = null;
  pendingCourseImageDataUrl = '';

  document.getElementById('courseModalTitle').textContent = 'Ku Dar Koorso Cusub (Admin)';
  document.getElementById('courseModalSubmitBtn').textContent = 'Keydi Koorsada';
  document.getElementById('crsTitle').value = '';
  document.getElementById('crsCode').value = '';
  document.getElementById('crsCapacity').value = '35';
  document.getElementById('crsDays').value = 'Sabti - Arbaco';
  document.getElementById('crsSchedule').value = '';
  document.getElementById('crsInstructor').value = '';
  document.getElementById('crsDesc').value = '';
  updateCourseFormImagePreview();

  const el = document.getElementById('courseModal');
  el.classList.remove('hidden');
  el.classList.add('flex');
}

function openEditCourseModal(courseId) {
  if (!hasPermission(['Admin'])) {
    alert('Kaliya Admin ayaa wax ka beddeli kara koorsada.');
    return;
  }
  const course = state.courses.find(c => c.id === courseId);
  if (!course) return;

  ensureCourseModalExists();
  editingCourseId = course.id;
  pendingCourseImageDataUrl = course.imageUrl || '';

  document.getElementById('courseModalTitle').textContent = `Wax Ka Beddel Koorsada: ${course.title}`;
  document.getElementById('courseModalSubmitBtn').textContent = 'Keydi Isbeddelka';
  document.getElementById('crsTitle').value = course.title || '';
  document.getElementById('crsCode').value = course.code || '';
  document.getElementById('crsCapacity').value = course.capacity || 35;
  document.getElementById('crsDays').value = course.days || 'Sabti - Arbaco';
  document.getElementById('crsSchedule').value = course.schedule || '';
  document.getElementById('crsInstructor').value = course.instructor || '';
  document.getElementById('crsDesc').value = course.description || '';
  updateCourseFormImagePreview();

  const el = document.getElementById('courseModal');
  el.classList.remove('hidden');
  el.classList.add('flex');
}

function updateTeacherUploadPreviews() {
  const cvStatusEl = document.getElementById('tcCvStatus');
  if (cvStatusEl) {
    if (pendingTeacherCvFile) {
      cvStatusEl.innerHTML = `<span class="text-emerald-700 font-bold">✓ CV Diyaar ah:</span> ${pendingTeacherCvFile.name} (${pendingTeacherCvFile.sizeKB} KB)`;
    } else {
      cvStatusEl.textContent = 'Fayl CV ah lama dooran.';
    }
  }

  const certsStatusEl = document.getElementById('tcCertsStatus');
  if (certsStatusEl) {
    if (pendingTeacherCertFiles.length > 0) {
      certsStatusEl.innerHTML = `
        <span class="text-amber-800 font-bold block mb-1">✓ Shahaadooyinka (${pendingTeacherCertFiles.length}):</span>
        <ul class="list-disc pl-4 space-y-0.5 text-slate-700">
          ${pendingTeacherCertFiles.map(f => `<li>${f.name} (${f.sizeKB} KB)</li>`).join('')}
        </ul>
      `;
    } else {
      certsStatusEl.textContent = 'Shahaado lama dooran.';
    }
  }
}

async function handleTeacherCvSelect(event) {
  const file = event.target.files && event.target.files[0];
  event.target.value = '';
  if (!file) return;

  try {
    pendingTeacherCvFile = await readDocumentFileAsObject(file);
    updateTeacherUploadPreviews();
  } catch (err) {
    alert(err.message || 'CV-ga lama soo rarin.');
  }
}

function clearPendingTeacherCv() {
  pendingTeacherCvFile = null;
  updateTeacherUploadPreviews();
}

async function handleTeacherCertsSelect(event) {
  const files = event.target.files ? Array.from(event.target.files) : [];
  event.target.value = '';
  if (!files.length) return;

  try {
    for (const file of files) {
      const obj = await readDocumentFileAsObject(file);
      pendingTeacherCertFiles.push(obj);
    }
    updateTeacherUploadPreviews();
  } catch (err) {
    alert(err.message || 'Shahaadooyinka lama soo rarin.');
  }
}

function clearPendingTeacherCerts() {
  pendingTeacherCertFiles = [];
  updateTeacherUploadPreviews();
}

function openAddTeacherModal() {
  if (!hasPermission(['Admin'])) {
    alert('Kaliya Admin ayaa ku dari kara macallin cusub.');
    return;
  }
  editingTeacherId = null;
  pendingTeacherCvFile = null;
  pendingTeacherCertFiles = [];

  document.getElementById('teacherModalTitle').textContent = 'Ku Dar Macallin Cusub';
  document.getElementById('teacherModalSubmitBtn').textContent = 'Keydi Macallinka';
  document.getElementById('tcName').value = '';
  document.getElementById('tcSubject').value = '';
  document.getElementById('tcClasses').value = '';
  document.getElementById('tcPhone').value = '';
  document.getElementById('tcSalary').value = '';
  document.getElementById('tcSalary').disabled = false;
  document.getElementById('tcName').disabled = false;

  updateTeacherUploadPreviews();
  const el = document.getElementById('teacherModal');
  el.classList.remove('hidden');
  el.classList.add('flex');
}

function openEditTeacherModal(teacherId) {
  const teacher = state.teachers.find(t => t.id === teacherId);
  if (!teacher) return;

  if (!canViewTeacherPrivateData(teacher)) {
    alert('Ma lihid ogolaansho aad wax kaga beddesho xogta macallinkan.');
    return;
  }

  editingTeacherId = teacher.id;
  pendingTeacherCvFile = teacher.cvFile ? { ...teacher.cvFile } : null;
  pendingTeacherCertFiles = Array.isArray(teacher.certificates)
    ? teacher.certificates.map(c => ({ ...c }))
    : [];

  const isAdmin = hasPermission(['Admin']);
  document.getElementById('teacherModalTitle').textContent = isAdmin
    ? `Wax Ka Beddel Xogta Macallinka: ${teacher.name}`
    : `Cusboonaysii CV-ga & Shahaadooyinkaaga (${teacher.name})`;
  document.getElementById('teacherModalSubmitBtn').textContent = 'Keydi Isbeddelka';

  document.getElementById('tcName').value = teacher.name || '';
  document.getElementById('tcSubject').value = teacher.subject || '';
  document.getElementById('tcClasses').value = teacher.classes || '';
  document.getElementById('tcPhone').value = teacher.phone || '';
  document.getElementById('tcSalary').value = Number(teacher.salary || 0);

  document.getElementById('tcSalary').disabled = !isAdmin;
  document.getElementById('tcName').disabled = !isAdmin;

  updateTeacherUploadPreviews();
  const el = document.getElementById('teacherModal');
  el.classList.remove('hidden');
  el.classList.add('flex');
}

function saveTeacherForm(e) {
  e.preventDefault();
  const isAdmin = hasPermission(['Admin']);

  const name = document.getElementById('tcName').value.trim();
  const subject = document.getElementById('tcSubject').value.trim();
  const classes = document.getElementById('tcClasses').value.trim();
  const phone = document.getElementById('tcPhone').value.trim();
  const salary = parseFloat(document.getElementById('tcSalary').value) || 0;

  if (editingTeacherId) {
    const existing = state.teachers.find(t => t.id === editingTeacherId);
    if (!existing || !canViewTeacherPrivateData(existing)) {
      alert('Ma lihid ogolaansho aad wax kaga beddesho macallinkan.');
      return;
    }
    if (isAdmin) {
      existing.name = name;
      existing.salary = salary;
    }
    existing.subject = subject;
    existing.classes = classes;
    existing.phone = phone;
    existing.cvFile = pendingTeacherCvFile;
    existing.certificates = pendingTeacherCertFiles;
  } else {
    if (!isAdmin) {
      alert('Kaliya Admin ayaa ku dari kara macallin cusub.');
      return;
    }
    const nextNum = 101 + state.teachers.length;
    state.teachers.unshift({
      id: `TC-${nextNum}`,
      name,
      username: '',
      subject,
      classes,
      phone,
      salary,
      cvFile: pendingTeacherCvFile,
      certificates: pendingTeacherCertFiles,
      status: 'Active'
    });
  }

  editingTeacherId = null;
  pendingTeacherCvFile = null;
  pendingTeacherCertFiles = [];
  saveState();
  e.target.reset();
  closeModal('teacherModal');
  renderAll();
}

function downloadTeacherDocument(teacherId, docType, certIndex = 0) {
  const teacher = state.teachers.find(t => t.id === teacherId);
  if (!teacher || !canViewTeacherPrivateData(teacher)) {
    alert('Sirta Macallinka: Kaliya Admin iyo Macallinka leh ayaa arki kara faylkan.');
    return;
  }

  let fileObj = null;
  if (docType === 'cv') {
    fileObj = teacher.cvFile;
  } else if (docType === 'cert' && Array.isArray(teacher.certificates)) {
    fileObj = teacher.certificates[certIndex];
  }

  if (!fileObj || !fileObj.dataUrl) {
    alert('Faylkan lama helin.');
    return;
  }

  const link = document.createElement('a');
  link.href = fileObj.dataUrl;
  link.download = fileObj.name || 'document';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function deleteTeacher(teacherId) {
  if (!hasPermission(['Admin'])) {
    alert('Kaliya Admin ayaa tirtiri kara macallinka.');
    return;
  }
  if (confirm('Ma hubtaa inaad tirtirto diiwaanka macallinkan?')) {
    state.teachers = state.teachers.filter(t => t.id !== teacherId);
    saveState();
    renderAll();
  }
}

function openModal(id) {
  if (id === 'courseModal' && !editingCourseId) {
    openAddCourseModal();
    return;
  }
  if (id === 'teacherModal' && !editingTeacherId) {
    openAddTeacherModal();
    return;
  }

  const modalRules = {
    studentModal: ['Admin'],
    teacherModal: ['Admin', 'Teacher'],
    classModal: ['Admin'],
    courseModal: ['Admin'],
    noticeModal: ['Admin'],
    financeModal: ['Admin', 'Accountant']
  };
  if (modalRules[id] && !hasPermission(modalRules[id])) {
    alert('Ma lihid ogolaansho aad ku furto qaybtan.');
    return;
  }

  if (id === 'studentModal') {
    const stClassSelect = document.getElementById('stClass');
    if (stClassSelect && state.classes.length) {
      stClassSelect.innerHTML = state.classes.map(c => `<option value="${c.name}">${c.name}</option>`).join('');
    }
    const stRegDateEl = document.getElementById('stRegDate');
    if (stRegDateEl) {
      stRegDateEl.value = getTodayISO();
    }
  }

  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove('hidden');
  el.classList.add('flex');
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  if (id === 'courseModal') {
    editingCourseId = null;
    pendingCourseImageDataUrl = null;
  }
  if (id === 'teacherModal') {
    editingTeacherId = null;
    pendingTeacherCvFile = null;
    pendingTeacherCertFiles = [];
  }
  el.classList.add('hidden');
  el.classList.remove('flex');
}

function renameClass(classId) {
  if (!hasPermission(['Admin'])) {
    alert('Kaliya Admin ayaa beddeli kara magaca fasalka.');
    return;
  }
  const cls = state.classes.find(c => c.id === classId);
  if (!cls) return;

  const newName = prompt('Geli magaca cusub ee fasalka:', cls.name);
  if (!newName || !newName.trim()) return;

  const trimmed = newName.trim();
  const oldName = cls.name;
  cls.name = trimmed;

  state.students.forEach(s => {
    if (s.className === oldName) s.className = trimmed;
  });

  saveState();
  renderAll();
}

function saveCourseForm(e) {
  e.preventDefault();
  if (!hasPermission(['Admin'])) {
    alert('Kaliya Admin ayaa wax ka beddeli ama ku dari kara koorso.');
    return;
  }

  const title = document.getElementById('crsTitle').value.trim();
  const code = document.getElementById('crsCode').value.trim();
  const capacity = parseInt(document.getElementById('crsCapacity').value, 10) || 35;
  const days = document.getElementById('crsDays').value.trim() || 'Sabti - Arbaco';
  const schedule = document.getElementById('crsSchedule').value.trim();
  const instructor = document.getElementById('crsInstructor').value.trim();
  const description = document.getElementById('crsDesc').value.trim() || 'Koorso diyaar u ah ardayda.';

  if (editingCourseId) {
    const existing = state.courses.find(c => c.id === editingCourseId);
    if (existing) {
      existing.title = title;
      existing.code = code;
      existing.capacity = capacity;
      existing.days = days;
      existing.schedule = schedule;
      existing.instructor = instructor;
      existing.description = description;
      if (pendingCourseImageDataUrl !== null) {
        existing.imageUrl = pendingCourseImageDataUrl;
      }
    }
  } else {
    state.courses.push({
      id: `CRS-${Date.now().toString().slice(-4)}`,
      title,
      code,
      instructor,
      days,
      schedule,
      capacity,
      imageUrl: pendingCourseImageDataUrl || '',
      enrolledStudents: [],
      description
    });
  }

  editingCourseId = null;
  pendingCourseImageDataUrl = null;
  saveState();
  e.target.reset();
  closeModal('courseModal');
  renderAll();
}

function getStudentEnrollmentKey() {
  const input = document.getElementById('enrollStudentNameInput');
  const typed = input ? input.value.trim() : '';
  return typed || state.currentUserName || state.currentUsername || 'Arday';
}

function toggleCourseEnrollment(courseId) {
  if (!hasPermission(['Student'])) {
    alert('Kaliya Ardayga (Student) ayaa iska diiwaangelin kara koorsada.');
    return;
  }

  const course = state.courses.find(c => c.id === courseId);
  if (!course) return;

  const studentName = getStudentEnrollmentKey();
  if (!Array.isArray(course.enrolledStudents)) {
    course.enrolledStudents = [];
  }

  const existingIndex = course.enrolledStudents.findIndex(
    name => name.toLowerCase() === studentName.toLowerCase()
  );

  if (existingIndex !== -1) {
    course.enrolledStudents.splice(existingIndex, 1);
  } else {
    if (course.enrolledStudents.length >= course.capacity) {
      alert('Koorsadan tirada ardayda waa ay buuxsantay.');
      return;
    }
    course.enrolledStudents.push(studentName);
  }

  saveState();
  renderAll();
}

function syncMonthlyFinanceFromTransactions() {
  const currentMonthShort = SHORT_MONTHS[new Date().getMonth()];
  const monthIncome = state.transactions
    .filter(t => t.type === 'Income')
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);
  const monthExpense = state.transactions
    .filter(t => t.type === 'Expense')
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);

  state.monthlyFinance = state.monthlyFinance.map(item =>
    item.month === currentMonthShort ? { ...item, income: monthIncome, expense: monthExpense } : item
  );
}

function addNewStudent(e) {
  e.preventDefault();
  if (!hasPermission(['Admin'])) {
    alert('Kaliya Admin ayaa diiwaangelin kara arday cusub.');
    return;
  }

  const name = document.getElementById('stName').value.trim();
  const gender = document.getElementById('stGender').value;
  const className = document.getElementById('stClass').value;
  const phone = document.getElementById('stPhone').value.trim();
  const feeStatus = document.getElementById('stFeeStatus').value;
  const feeInput = document.getElementById('stFeeAmount');
  const regDateInput = document.getElementById('stRegDate');

  const feeAmount = feeInput && feeInput.value !== '' ? Number(feeInput.value) || 0 : 0;
  const registrationDate = regDateInput && regDateInput.value ? regDateInput.value : getTodayISO();

  const nextNum = String(state.students.length + 1).padStart(3, '0');
  state.students.unshift({
    id: `#ST-${nextNum}`,
    name,
    gender,
    className,
    phone,
    attendance: 'Present',
    feeStatus,
    feeAmount,
    registrationDate,
    examAvg: 0
  });

  saveState();
  e.target.reset();
  closeModal('studentModal');
  renderAll();
}

function deleteStudent(id) {
  if (!hasPermission(['Admin'])) {
    alert('Kaliya Admin ayaa tirtiri kara diiwaanka ardayga.');
    return;
  }

  if (confirm('Ma hubtaa inaad tirtirto diiwaanka ardaygan?')) {
    state.students = state.students.filter(s => s.id !== id);
    saveState();
    renderAll();
  }
}

function addNewClass(e) {
  e.preventDefault();
  if (!hasPermission(['Admin'])) {
    alert('Kaliya Admin ayaa abuuri kara fasal cusub.');
    return;
  }

  const name = document.getElementById('clName').value.trim();
  const room = document.getElementById('clRoom').value.trim();
  const teacher = document.getElementById('clTeacher').value.trim();
  const capacity = parseInt(document.getElementById('clCapacity').value, 10) || 40;
  const schedule = document.getElementById('clSchedule').value.trim();

  state.classes.unshift({
    id: `CL-${Date.now().toString().slice(-4)}`,
    name,
    room,
    teacher,
    capacity,
    schedule
  });

  saveState();
  e.target.reset();
  closeModal('classModal');
  renderAll();
}

function cycleAttendance(id) {
  if (!hasPermission(['Admin', 'Teacher'])) {
    alert('Kaliya Admin iyo Teacher ayaa beddeli kara xaadirinta ardayga.');
    return;
  }

  const order = ['Present', 'Late', 'Absent'];
  const st = state.students.find(s => s.id === id);
  if (st) {
    const idx = order.indexOf(st.attendance);
    st.attendance = order[(idx + 1) % order.length];
    saveState();
    renderMain();
  }
}

function markAllPresent() {
  if (!hasPermission(['Admin', 'Teacher'])) {
    alert('Kaliya Admin iyo Teacher ayaa xaadirin kara dhammaan ardayda.');
    return;
  }

  state.students.forEach(s => s.attendance = 'Present');
  saveState();
  renderMain();
}

function adjustExamScore(id, delta) {
  if (!hasPermission(['Admin', 'Teacher'])) {
    alert('Kaliya Admin iyo Teacher ayaa beddeli kara dhibcaha imtixaanka.');
    return;
  }

  const st = state.students.find(s => s.id === id);
  if (st) {
    st.examAvg = Math.max(0, Math.min(100, st.examAvg + delta));
    saveState();
    renderMain();
  }
}

function toggleFeeStatus(id) {
  if (!hasPermission(['Admin', 'Accountant'])) {
    alert('Kaliya Admin iyo Accountant ayaa beddeli kara xaaladda Fee-ga ardayga.');
    return;
  }

  const st = state.students.find(s => s.id === id);
  if (st) {
    st.feeStatus = st.feeStatus === 'Paid' ? 'Pending' : 'Paid';
    saveState();
    renderMain();
  }
}

function toggleTxStatus(id) {
  if (!hasPermission(['Admin', 'Accountant'])) {
    alert('Kaliya Admin iyo Accountant ayaa beddeli kara xaaladda lacagta/kharashka.');
    return;
  }

  const tx = state.transactions.find(t => t.id === id);
  if (tx) {
    tx.status = tx.status === 'Paid' ? 'Pending' : 'Paid';
    syncMonthlyFinanceFromTransactions();
    saveState();
    renderMain();
  }
}

function addNewNotice(e) {
  e.preventDefault();
  if (!hasPermission(['Admin'])) {
    alert('Kaliya Admin ayaa daabici kara ogeysiis cusub.');
    return;
  }

  const title = document.getElementById('ntTitle').value.trim();
  const tag = document.getElementById('ntTag').value;
  const body = document.getElementById('ntBody').value.trim();

  state.notices.unshift({
    id: Date.now(),
    title,
    tag,
    date: getTodayShortDate(),
    author: document.getElementById('headerUserName').textContent,
    body
  });

  saveState();
  e.target.reset();
  closeModal('noticeModal');
  renderAll();
}

function addNewTransaction(e) {
  e.preventDefault();
  if (!hasPermission(['Admin', 'Accountant'])) {
    alert('Kaliya Admin iyo Accountant ayaa diiwaangelin kara lacag ama kharash.');
    return;
  }

  const type = document.getElementById('txType').value;
  const title = document.getElementById('txTitle').value.trim();
  const amount = parseFloat(document.getElementById('txAmount').value);
  const status = document.getElementById('txStatus').value;

  const nextNum = String(state.transactions.length + 1).padStart(4, '0');
  state.transactions.unshift({
    id: `#TX-${nextNum}`,
    title,
    type,
    amount,
    date: getTodayShortDate(),
    status
  });

  syncMonthlyFinanceFromTransactions();
  saveState();
  e.target.reset();
  closeModal('financeModal');
  renderAll();
}

function selectCalendarDay(day) {
  state.selectedCalDay = day;
  saveState();
  renderMain();
}

function changeCalendarMonth(delta) {
  state.calendarMonthIndex += delta;
  if (state.calendarMonthIndex > 11) {
    state.calendarMonthIndex = 0;
    state.calendarYear += 1;
  } else if (state.calendarMonthIndex < 0) {
    state.calendarMonthIndex = 11;
    state.calendarYear -= 1;
  }
  saveState();
  renderMain();
}

// ==========================================
// 4. VIEW RENDERERS
// ==========================================
function renderAll() {
  syncAuthScreen();
  if (!state.isAuthenticated) return;
  renderSidebar();
  renderMain();
  hideRoleSwitcherInDashboard();
  replaceQBadgeWithLogo(document);
  applyUnifiedViewportLayout();
}

function renderMain() {
  const main = document.getElementById('mainContent');
  const currentNav = navItems.find(i => i.id === state.activeTab);
  if (currentNav && !currentNav.roles.includes(state.role)) {
    state.activeTab = state.role === 'Student' ? 'courses' : 'dashboard';
  }

  switch (state.activeTab) {
    case 'dashboard':
      main.innerHTML = renderDashboardView();
      break;
    case 'courses':
      main.innerHTML = renderCoursesView();
      break;
    case 'students':
      main.innerHTML = renderStudentsView();
      break;
    case 'teachers':
      main.innerHTML = hasPermission(['Admin', 'Teacher']) ? renderTeachersView() : renderDashboardView();
      break;
    case 'classes':
      main.innerHTML = hasPermission(['Admin', 'Teacher']) ? renderClassesView() : renderDashboardView();
      break;
    case 'attendance':
      main.innerHTML = hasPermission(['Admin', 'Teacher']) ? renderAttendanceView() : renderDashboardView();
      break;
    case 'exams':
      main.innerHTML = hasPermission(['Admin', 'Teacher']) ? renderExamsView() : renderDashboardView();
      break;
    case 'finance':
      main.innerHTML = hasPermission(['Admin', 'Accountant']) ? renderFinanceView() : renderDashboardView();
      break;
    case 'notices':
      main.innerHTML = renderNoticesView();
      break;
    case 'settings':
      main.innerHTML = hasPermission(['Admin']) ? renderSettingsView() : renderDashboardView();
      break;
  }
  hideRoleSwitcherInDashboard();
  replaceQBadgeWithLogo(main);
  applyUnifiedViewportLayout();
}

function getFilteredStudents() {
  return state.students.filter(s => {
    const matchesSearch = !state.searchQuery ||
      s.name.toLowerCase().includes(state.searchQuery) ||
      s.id.toLowerCase().includes(state.searchQuery) ||
      s.className.toLowerCase().includes(state.searchQuery);
    const matchesClass = state.studentClassFilter === 'ALL' || s.className === state.studentClassFilter;
    const matchesFee = state.studentFeeFilter === 'ALL' || s.feeStatus === state.studentFeeFilter;
    return matchesSearch && matchesClass && matchesFee;
  });
}

function renderRoleBanner() {
  const meta = getRoleMeta();
  const quickButtons = [];

  if (state.role === 'Admin') {
    quickButtons.push(`<button onclick="openAddCourseModal()" class="bg-indigo-600 text-white text-xs font-semibold px-3 py-1.5 rounded-lg hover:bg-indigo-700">+ Koorso Cusub</button>`);
    quickButtons.push(`<button onclick="openModal('studentModal')" class="bg-[#0D213F] text-white text-xs font-semibold px-3 py-1.5 rounded-lg hover:bg-[#173666]">+ Arday</button>`);
    quickButtons.push(`<button onclick="openAddTeacherModal()" class="bg-emerald-600 text-white text-xs font-semibold px-3 py-1.5 rounded-lg hover:bg-emerald-700">+ Macallin</button>`);
    quickButtons.push(`<button onclick="openModal('noticeModal')" class="bg-[#FFA70B] text-[#0D213F] text-xs font-bold px-3 py-1.5 rounded-lg hover:bg-amber-500">+ Ogeysiis</button>`);
  } else if (state.role === 'Teacher') {
    quickButtons.push(`<button onclick="switchTab('teachers')" class="bg-emerald-600 text-white text-xs font-semibold px-3 py-1.5 rounded-lg hover:bg-emerald-700">Faylkayga (CV & Mushaar)</button>`);
    quickButtons.push(`<button onclick="switchTab('courses')" class="bg-indigo-600 text-white text-xs font-semibold px-3 py-1.5 rounded-lg hover:bg-indigo-700">Koorsooyinkayga</button>`);
    quickButtons.push(`<button onclick="switchTab('attendance')" class="bg-blue-600 text-white text-xs font-semibold px-3 py-1.5 rounded-lg hover:bg-blue-700">Xaadirinta</button>`);
  } else if (state.role === 'Accountant') {
    quickButtons.push(`<button onclick="openModal('financeModal')" class="bg-emerald-600 text-white text-xs font-semibold px-3 py-1.5 rounded-lg hover:bg-emerald-700">+ Lacag / Kharash</button>`);
  } else if (state.role === 'Student') {
    quickButtons.push(`<button onclick="switchTab('courses')" class="bg-indigo-600 text-white text-xs font-bold px-3 py-1.5 rounded-lg hover:bg-indigo-700">Is-Diiwaangeli Koorso</button>`);
  }

  return `
    <div class="bg-white rounded-xl p-4 border border-slate-100 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
      <div class="flex items-center gap-3 min-w-0">
        <img src="${ACADEMY_LOGO_SRC}" onerror="handleLogoError(this)" alt="Quality Academy Logo" class="w-11 h-11 rounded-full object-cover border border-slate-200 shrink-0 bg-white" />
        <div class="space-y-1 min-w-0">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${meta.badgeClass}">${meta.title}</span>
            <span class="text-[11px] text-slate-400 font-medium">Quality Academy</span>
          </div>
          <p class="text-xs text-slate-600">${meta.summary}</p>
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-2 shrink-0">
        ${quickButtons.join('')}
      </div>
    </div>
  `;
}

function renderCoursesView() {
  const isAdmin = hasPermission(['Admin']);
  const isTeacher = state.role === 'Teacher';
  const isStudent = state.role === 'Student';

  const roleCourses = getCoursesVisibleToCurrentUser();
  const filteredCourses = roleCourses.filter(cr => {
    if (!state.searchQuery) return true;
    return cr.title.toLowerCase().includes(state.searchQuery) ||
      cr.code.toLowerCase().includes(state.searchQuery) ||
      cr.instructor.toLowerCase().includes(state.searchQuery) ||
      (cr.days || '').toLowerCase().includes(state.searchQuery) ||
      (cr.schedule || '').toLowerCase().includes(state.searchQuery);
  });

  const currentStudentLabel = state.currentUserName || state.currentUsername || 'Arday';
  const currentTeacherLabel = state.currentUserName || state.currentUsername || 'Macallin';

  return `
    <div class="fade-in space-y-5">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold text-slate-800">Courses — Quality Academy</h1>
          <p class="text-xs text-slate-500">
            ${isAdmin
              ? 'Basic Computer, English, iyo Preparation'
              : isTeacher
                ? `Koorsooyinka uu macallin ahaan ugu qoran yahay: <strong>${currentTeacherLabel}</strong>`
                : 'Basic Computer, English, iyo Preparation • Ardaydu way iska diiwaangelin karaan'
            }
          </p>
        </div>
        ${isAdmin ? `
          <button onclick="openAddCourseModal()" class="bg-[#0D213F] hover:bg-[#173666] text-[#FFA70B] text-xs font-extrabold px-4 py-2.5 rounded-xl shadow-xs">
            + Ku Dar Koorso Cusub
          </button>
        ` : ''}
      </div>

      ${isStudent ? `
        <div class="bg-white rounded-xl p-4 border border-slate-100 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="text-xs text-slate-600">
            <span class="font-bold text-slate-800">Magaca Ardayga is-diiwaangelinaya:</span>
            <span class="text-slate-400">Geli magaca ardayga si aad ugu diiwaangeliso ama aad uga saarto koorsada</span>
          </div>
          <input id="enrollStudentNameInput" type="text" value="${currentStudentLabel.replace(/"/g, '"')}"
            placeholder="Magaca ardayga..."
            class="w-full sm:w-64 text-xs font-bold text-slate-800 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-[#0D213F]" />
        </div>
      ` : ''}

      ${filteredCourses.length === 0
        ? `<div class="bg-white rounded-xl p-10 border border-slate-100 text-center space-y-2">
            <p class="text-sm font-bold text-slate-700">Koorso lama helin.</p>
          </div>`
        : `<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            ${filteredCourses.map(cr => {
              const enrolledList = Array.isArray(cr.enrolledStudents) ? cr.enrolledStudents : [];
              const isEnrolled = enrolledList.some(n => n.toLowerCase() === currentStudentLabel.toLowerCase());
              const pct = cr.capacity > 0 ? Math.min(100, Math.round((enrolledList.length / cr.capacity) * 100)) : 0;
              const courseDays = cr.days || 'Sabti - Arbaco';

              return `
                <div class="bg-white rounded-xl p-5 border border-slate-100 shadow-xs flex flex-col justify-between gap-4">
                  <div class="space-y-2.5">
                    ${cr.imageUrl ? `
                      <div class="w-full h-36 rounded-xl overflow-hidden border border-slate-100 bg-slate-50">
                        <img src="${cr.imageUrl}" alt="${cr.title}" class="w-full h-full object-cover" />
                      </div>
                    ` : ''}

                    <div class="flex items-center justify-between gap-2">
                      <div class="flex items-center gap-1.5 flex-wrap">
                        <span class="bg-indigo-50 text-indigo-700 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full">${cr.code}</span>
                        <span class="bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-bold px-2.5 py-0.5 rounded-full">${courseDays}</span>
                      </div>
                      <div class="flex items-center gap-2">
                        <span class="text-[11px] font-bold text-slate-600">${enrolledList.length}/${cr.capacity}</span>
                        ${isAdmin ? `
                          <button onclick="openEditCourseModal('${cr.id}')" class="bg-slate-100 hover:bg-amber-100 text-slate-700 hover:text-amber-900 border border-slate-200 text-[11px] font-extrabold px-2.5 py-1 rounded-lg transition">
                            Edit
                          </button>
                        ` : ''}
                      </div>
                    </div>

                    <h3 class="text-base font-extrabold text-slate-800">${cr.title}</h3>
                    <p class="text-xs text-slate-500 leading-relaxed">${cr.description}</p>
                    <div class="text-[11px] text-slate-600 space-y-1 pt-1">
                      <p><strong>Maalmaha:</strong> ${courseDays}</p>
                      <p><strong>Jadwalka / Waqtiga:</strong> ${cr.schedule}</p>
                      <p><strong>Macallinka Bixiya:</strong> ${cr.instructor}</p>
                    </div>
                  </div>

                  <div class="space-y-3 pt-3 border-t border-slate-100">
                    <div class="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div style="width: ${pct}%" class="bg-indigo-600 h-full rounded-full"></div>
                    </div>

                    ${enrolledList.length > 0 ? `
                      <div class="text-[11px] text-slate-500">
                        <strong class="text-slate-700">Ardayda Diiwaangashan (${enrolledList.length}):</strong> ${enrolledList.join(', ')}
                      </div>
                    ` : ''}

                    ${isStudent ? `
                      <button onclick="toggleCourseEnrollment('${cr.id}')" class="w-full py-2 px-3 rounded-xl text-xs font-extrabold transition ${
                        isEnrolled
                          ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200 border border-emerald-200'
                          : 'bg-[#0D213F] text-[#FFA70B] hover:bg-[#173666]'
                      }">
                        ${isEnrolled ? '✓ Waad Iska Diiwaangelisay (Ka Bax)' : '+ Iska Diiwaangeli Koorsada'}
                      </button>
                    ` : `
                      <div class="w-full py-2 px-3 rounded-xl text-xs font-bold bg-slate-50 text-slate-600 border border-slate-200 text-center">
                        ${isTeacher ? 'Macallin • Koorsadaada Diiwaangashan' : 'Admin • Maamulka Koorsada'}
                      </div>
                    `}
                  </div>
                </div>
              `;
            }).join('')}
          </div>`
      }
    </div>
  `;
}

function renderDashboardView() {
  const canEditAttendance = hasPermission(['Admin', 'Teacher']);
  const canEditFinance = hasPermission(['Admin', 'Accountant']);
  const canManageNotices = hasPermission(['Admin']);

  const totalStudents = state.students.length;
  const totalIncome = state.transactions
    .filter(t => t.type === 'Income')
    .reduce((a, b) => a + Number(b.amount || 0), 0);
  const totalExpense = state.transactions
    .filter(t => t.type === 'Expense')
    .reduce((a, b) => a + Number(b.amount || 0), 0);

  const visibleCourses = getCoursesVisibleToCurrentUser();
  const totalEnrollments = visibleCourses.reduce(
    (sum, cr) => sum + (Array.isArray(cr.enrolledStudents) ? cr.enrolledStudents.length : 0),
    0
  );

  const boysCount = state.students.filter(s => s.gender === 'Wiil').length;
  const girlsCount = state.students.filter(s => s.gender === 'Gabadh').length;
  const totalGender = boysCount + girlsCount;
  const girlsPct = totalGender > 0 ? Math.round((girlsCount / totalGender) * 100) : 0;
  const boysPct = totalGender > 0 ? 100 - girlsPct : 0;

  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const girlsDash = totalGender > 0 ? (girlsPct / 100) * circumference : 0;

  const filteredStudents = getFilteredStudents().slice(0, 5);
  const maxFinanceVal = Math.max(
    100,
    ...state.monthlyFinance.map(m => Math.max(Number(m.income || 0), Number(m.expense || 0)))
  );

  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const currentMonthName = monthNames[state.calendarMonthIndex];
  const daysInMonth = new Date(state.calendarYear, state.calendarMonthIndex + 1, 0).getDate();
  const firstDayOffset = new Date(state.calendarYear, state.calendarMonthIndex, 1).getDay();

  let calGridHtml = '';
  for (let i = 0; i < firstDayOffset; i++) {
    calGridHtml += `<div class="h-8"></div>`;
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const ev = state.calendarEvents[d];
    const isSelected = state.selectedCalDay === d;
    let dayClasses = 'text-slate-600 hover:bg-slate-100';
    if (ev) {
      dayClasses = `${ev.color} font-bold shadow-2xs`;
    } else if (isSelected) {
      dayClasses = 'bg-[#0D213F] text-white font-bold';
    }
    calGridHtml += `
      <button onclick="selectCalendarDay(${d})" title="${ev ? ev.title : `Maalinta ${d}`}" class="cal-day h-8 w-8 mx-auto rounded-full text-xs flex items-center justify-center ${dayClasses}">
        ${d}
      </button>
    `;
  }

  const selectedEvent = state.calendarEvents[state.selectedCalDay];
  const todayFormatted = getTodayFormatted();

  return `
    <div class="fade-in space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 class="text-xl font-bold text-slate-800">Dashboard</h1>
          <p class="text-xs text-slate-500 mt-0.5">Home <span class="text-amber-600 font-semibold">› Overview</span></p>
        </div>
        <div class="flex items-center gap-2">
          <span class="text-xs bg-white border border-slate-200 px-3 py-1.5 rounded-lg text-slate-600 font-medium shadow-2xs">
            Maanta: <strong class="text-slate-800">${todayFormatted}</strong>
          </span>
        </div>
      </div>

      ${renderRoleBanner()}

      <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div onclick="switchTab('courses')" class="cursor-pointer bg-white rounded-xl p-4 border border-slate-100 shadow-xs hover:shadow-md transition flex items-center justify-between gap-2 min-w-0">
          <div class="w-11 h-11 rounded-full bg-indigo-100/80 text-indigo-600 flex items-center justify-center shrink-0">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"/></svg>
          </div>
          <div class="text-right min-w-0">
            <p class="text-[11px] font-medium text-slate-400 truncate">Courses</p>
            <p class="text-xl font-extrabold text-slate-800 mt-0.5 truncate">${visibleCourses.length}</p>
          </div>
        </div>

        <div onclick="${hasPermission(['Admin', 'Teacher', 'Accountant']) ? "switchTab('students')" : "switchTab('courses')"}" class="cursor-pointer bg-white rounded-xl p-4 border border-slate-100 shadow-xs hover:shadow-md transition flex items-center justify-between gap-2 min-w-0">
          <div class="w-11 h-11 rounded-full bg-emerald-100/80 text-emerald-600 flex items-center justify-center shrink-0">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
          </div>
          <div class="text-right min-w-0">
            <p class="text-[11px] font-medium text-slate-400 truncate">Ardayda</p>
            <p class="text-xl font-extrabold text-slate-800 mt-0.5 truncate">${totalStudents.toLocaleString()}</p>
          </div>
        </div>

        <div onclick="${hasPermission(['Admin', 'Teacher']) ? "switchTab('teachers')" : "switchTab('courses')"}" class="cursor-pointer bg-white rounded-xl p-4 border border-slate-100 shadow-xs hover:shadow-md transition flex items-center justify-between gap-2 min-w-0">
          <div class="w-11 h-11 rounded-full bg-amber-100/80 text-amber-500 flex items-center justify-center shrink-0">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>
          </div>
          <div class="text-right min-w-0">
            <p class="text-[11px] font-medium text-slate-400 truncate">Macallimiinta</p>
            <p class="text-xl font-extrabold text-slate-800 mt-0.5 truncate">${state.teachers.length}</p>
          </div>
        </div>

        <div onclick="${canEditFinance ? "switchTab('finance')" : "switchTab('courses')"}" class="cursor-pointer bg-white rounded-xl p-4 border border-slate-100 shadow-xs hover:shadow-md transition flex items-center justify-between gap-2 min-w-0">
          <div class="w-11 h-11 rounded-full bg-rose-100/80 text-rose-500 flex items-center justify-center shrink-0">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
          </div>
          <div class="text-right min-w-0">
            <p class="text-[11px] font-medium text-slate-400 truncate">Dakhliga</p>
            <p class="text-xl font-extrabold text-slate-800 mt-0.5 truncate">$${totalIncome.toLocaleString()}</p>
          </div>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div class="lg:col-span-5 bg-white rounded-xl p-5 border border-slate-100 shadow-xs flex flex-col justify-between">
          <div>
            <div class="flex items-center justify-between mb-4">
              <h2 class="text-base font-bold text-slate-800">Dakhliga & Kharashka (6 Bilood)</h2>
              <span class="text-xs text-slate-400 font-medium">USD ($)</span>
            </div>
            <div class="flex items-center gap-6 mb-5">
              <div>
                <div class="flex items-center gap-1.5 text-xs text-slate-500">
                  <span class="w-2.5 h-2.5 rounded-full bg-blue-600 inline-block"></span> Dakhliga Guud
                </div>
                <p class="text-lg font-extrabold text-slate-800 mt-0.5">$${totalIncome.toLocaleString()}</p>
              </div>
              <div>
                <div class="flex items-center gap-1.5 text-xs text-slate-500">
                  <span class="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block"></span> Kharashka Guud
                </div>
                <p class="text-lg font-extrabold text-slate-800 mt-0.5">$${totalExpense.toLocaleString()}</p>
              </div>
            </div>
          </div>

          <div class="grid grid-cols-6 gap-3 items-end h-44 pt-4 border-t border-slate-100">
            ${state.monthlyFinance.map(m => {
              const incH = m.income > 0 ? Math.max(8, Math.round((m.income / maxFinanceVal) * 100)) : 2;
              const expH = m.expense > 0 ? Math.max(8, Math.round((m.expense / maxFinanceVal) * 100)) : 2;
              return `
                <div class="flex flex-col items-center gap-2 h-full justify-end group">
                  <div class="w-full flex items-end justify-center gap-1 h-32">
                    <div style="height: ${incH}%" title="Dakhli (${m.month}): $${m.income}" class="w-3 bg-blue-600 group-hover:bg-blue-500 rounded-t-md transition-all"></div>
                    <div style="height: ${expH}%" title="Kharash (${m.month}): $${m.expense}" class="w-3 bg-rose-500 group-hover:bg-rose-400 rounded-t-md transition-all"></div>
                  </div>
                  <span class="text-[11px] font-semibold text-slate-500">${m.month}</span>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <div class="lg:col-span-3 bg-white rounded-xl p-5 border border-slate-100 shadow-xs flex flex-col justify-between">
          <h2 class="text-base font-bold text-slate-800">Tirada Ardayda</h2>

          <div class="relative flex items-center justify-center my-4">
            <svg class="w-36 h-36 -rotate-90" viewBox="0 0 130 130">
              <circle cx="65" cy="65" r="${radius}" fill="transparent" stroke="#E2E8F0" stroke-width="16"></circle>
              ${totalGender > 0 ? `
                <circle cx="65" cy="65" r="${radius}" fill="transparent" stroke="#FFA70B" stroke-width="16"></circle>
                <circle cx="65" cy="65" r="${radius}" fill="transparent" stroke="#2563EB" stroke-width="16"
                  stroke-dasharray="${girlsDash} ${circumference}" stroke-linecap="round"></circle>
              ` : ''}
            </svg>
            <div class="absolute text-center">
              <span class="text-xs text-slate-400 block">Wadarta</span>
              <span class="text-base font-extrabold text-slate-800">${totalGender.toLocaleString()}</span>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100">
            <div>
              <div class="h-1 w-8 bg-blue-600 rounded-full mb-1.5"></div>
              <p class="text-[11px] text-slate-500">Gabdhaha (${girlsPct}%)</p>
              <p class="text-sm font-extrabold text-slate-800">${girlsCount.toLocaleString()}</p>
            </div>
            <div>
              <div class="h-1 w-8 bg-[#FFA70B] rounded-full mb-1.5"></div>
              <p class="text-[11px] text-slate-500">Wiilasha (${boysPct}%)</p>
              <p class="text-sm font-extrabold text-slate-800">${boysCount.toLocaleString()}</p>
            </div>
          </div>
        </div>

        <div class="lg:col-span-4 bg-white rounded-xl p-5 border border-slate-100 shadow-xs flex flex-col justify-between">
          <div>
            <div class="flex items-center justify-between mb-4">
              <h2 class="text-base font-bold text-slate-800">Guddiga Ogeysiiska</h2>
              ${canManageNotices ? `<button onclick="openModal('noticeModal')" class="text-xs font-semibold text-blue-600 hover:underline">+ Cusub</button>` : ''}
            </div>
            <div class="space-y-3.5 max-h-60 overflow-y-auto pr-1">
              ${state.notices.length === 0
                ? `<div class="py-8 text-center text-xs text-slate-400">Weli ogeysiis lama diiwaangelin.</div>`
                : state.notices.slice(0, 3).map((n, idx) => {
                  const colors = ['bg-emerald-500', 'bg-amber-400', 'bg-rose-500'];
                  const badgeColor = colors[idx % colors.length];
                  return `
                    <div class="pb-3 border-b border-slate-100 last:border-0 last:pb-0">
                      <span class="inline-block ${badgeColor} text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full mb-1.5">${n.date}</span>
                      <p class="text-xs font-bold text-slate-800 leading-snug">${n.title}</p>
                      <p class="text-[11px] text-slate-500 mt-0.5 line-clamp-2">${n.body}</p>
                      <p class="text-[10px] text-slate-400 mt-1">${n.author} • ${n.tag}</p>
                    </div>
                  `;
                }).join('')
              }
            </div>
          </div>
          <button onclick="switchTab('notices')" class="w-full mt-3 pt-2 border-t border-slate-100 text-xs font-semibold text-slate-600 hover:text-[#0D213F] text-center">
            Arag Bogga Ogeysiisyada →
          </button>
        </div>
      </div>

      <div class="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div class="xl:col-span-7 bg-white rounded-xl p-5 border border-slate-100 shadow-xs">
          <div class="flex items-center justify-between mb-4">
            <div>
              <h2 class="text-base font-bold text-slate-800">Ardayda Diiwaangashan</h2>
              <p class="text-[11px] text-slate-400">
                ${canEditAttendance ? 'Guji xaadirinta si aad u beddesho' : 'Xaadirinta waa akhris kaliya'} •
                ${canEditFinance ? 'Guji Fee si aad u beddesho' : 'Fee-ga waa akhris kaliya'}
              </p>
            </div>
            ${hasPermission(['Admin', 'Teacher', 'Accountant'])
              ? `<button onclick="switchTab('students')" class="text-xs font-semibold text-blue-600 hover:underline">Dhammaan (${state.students.length})</button>`
              : `<button onclick="switchTab('courses')" class="text-xs font-semibold text-indigo-600 hover:underline">Courses (${totalEnrollments})</button>`
            }
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase">
                  <th class="py-2.5 px-2">Roll</th>
                  <th class="py-2.5 px-2">Magaca</th>
                  <th class="py-2.5 px-2">Fasalka</th>
                  <th class="py-2.5 px-2">Xaadirinta</th>
                  <th class="py-2.5 px-2">Fee</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 text-xs">
                ${filteredStudents.length === 0
                  ? `<tr><td colspan="5" class="py-8 text-center text-slate-400">Weli arday lama diiwaangelin.</td></tr>`
                  : filteredStudents.map(s => `
                    <tr class="hover:bg-slate-50/80 transition">
                      <td class="py-3 px-2 font-semibold text-slate-500">${s.id}</td>
                      <td class="py-3 px-2 font-bold text-slate-800">${s.name}</td>
                      <td class="py-3 px-2 text-slate-600">${s.className}</td>
                      <td class="py-3 px-2">
                        ${canEditAttendance
                          ? `<button onclick="cycleAttendance('${s.id}')" class="px-2.5 py-1 rounded-full text-[11px] font-semibold transition ${attendanceBadgeClass(s.attendance)}">${s.attendance}</button>`
                          : `<span class="px-2.5 py-1 rounded-full text-[11px] font-semibold ${attendanceBadgeClass(s.attendance)}">${s.attendance}</span>`
                        }
                      </td>
                      <td class="py-3 px-2">
                        ${canEditFinance
                          ? `<button onclick="toggleFeeStatus('${s.id}')" class="px-2.5 py-1 rounded-full text-[11px] font-semibold transition ${
                              s.feeStatus === 'Paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                            }">${s.feeStatus} ($${Number(s.feeAmount || 0).toFixed(2)})</button>`
                          : `<span class="px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                              s.feeStatus === 'Paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                            }">${s.feeStatus} ($${Number(s.feeAmount || 0).toFixed(2)})</span>`
                        }
                      </td>
                    </tr>
                  `).join('')
                }
              </tbody>
            </table>
          </div>
        </div>

        <div class="xl:col-span-5 bg-white rounded-xl p-5 border border-slate-100 shadow-xs">
          <div class="flex items-center justify-between mb-4">
            <h2 class="text-base font-bold text-slate-800">Event Calendar (${currentMonthName} ${state.calendarYear})</h2>
            <div class="flex items-center gap-1">
              <button onclick="changeCalendarMonth(-1)" class="w-7 h-7 rounded-lg hover:bg-slate-100 text-slate-600 font-bold text-xs">‹</button>
              <button onclick="changeCalendarMonth(1)" class="w-7 h-7 rounded-lg hover:bg-slate-100 text-slate-600 font-bold text-xs">›</button>
            </div>
          </div>
          <div class="grid grid-cols-7 text-center text-[11px] font-bold text-slate-400 mb-2">
            <span>Sun</span><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span>
          </div>
          <div class="grid grid-cols-7 gap-y-1 text-center">
            ${calGridHtml}
          </div>
          <div class="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500">
            <strong>${state.selectedCalDay} ${currentMonthName.slice(0, 3)}:</strong> ${selectedEvent ? selectedEvent.title : 'Maalin caadi ah'}
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderStudentsView() {
  const list = getFilteredStudents();
  const canAddOrDelete = hasPermission(['Admin']);
  const canEditAttendance = hasPermission(['Admin', 'Teacher']);
  const canEditFinance = hasPermission(['Admin', 'Accountant']);

  return `
    <div class="fade-in space-y-5">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold text-slate-800">Maamulka Ardayda (All Students)</h1>
          <p class="text-xs text-slate-500">Wadarta diiwaanka la soo helay: <strong>${list.length} arday</strong></p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <select onchange="state.studentClassFilter=this.value; renderMain()" class="bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold text-slate-700">
            <option value="ALL" ${state.studentClassFilter === 'ALL' ? 'selected' : ''}>Dhammaan Fasallada</option>
            ${state.classes.map(c => `
              <option value="${c.name}" ${state.studentClassFilter === c.name ? 'selected' : ''}>${c.name}</option>
            `).join('')}
          </select>
          <select onchange="state.studentFeeFilter=this.value; renderMain()" class="bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold text-slate-700">
            <option value="ALL" ${state.studentFeeFilter === 'ALL' ? 'selected' : ''}>Dhammaan Lacagaha</option>
            <option value="Paid" ${state.studentFeeFilter === 'Paid' ? 'selected' : ''}>Paid (La Bixiyay)</option>
            <option value="Pending" ${state.studentFeeFilter === 'Pending' ? 'selected' : ''}>Pending (Dhiman)</option>
          </select>
          ${canAddOrDelete ? `
            <button onclick="openModal('studentModal')" class="bg-gradient-to-r from-[#0B63E5] to-indigo-600 hover:opacity-95 text-white text-xs font-bold px-4 py-2 rounded-xl shadow-xs transition">
              + Arday Cusub
            </button>
          ` : ''}
        </div>
      </div>

      <div class="bg-white rounded-xl border border-slate-100 shadow-xs overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-slate-50 border-b border-slate-200/80 text-[11px] font-bold text-slate-500 uppercase">
                <th class="py-3.5 px-4">Roll ID</th>
                <th class="py-3.5 px-4">Magaca Ardayga</th>
                <th class="py-3.5 px-4">Jinsiga</th>
                <th class="py-3.5 px-4">Fasalka</th>
                <th class="py-3.5 px-4">Telefoonka Waalidka</th>
                <th class="py-3.5 px-4">Taariikhda</th>
                <th class="py-3.5 px-4">Xaadirinta</th>
                <th class="py-3.5 px-4">Fee Status</th>
                <th class="py-3.5 px-4 text-right">Ficil</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 text-xs">
              ${list.length === 0
                ? `<tr><td colspan="9" class="py-10 text-center text-slate-400">Liiska ardayda waa madhan yahay.</td></tr>`
                : list.map(s => `
                  <tr class="hover:bg-slate-50 transition">
                    <td class="py-3.5 px-4 font-bold text-slate-600">${s.id}</td>
                    <td class="py-3.5 px-4 font-bold text-slate-800">${s.name}</td>
                    <td class="py-3.5 px-4 text-slate-600">${s.gender}</td>
                    <td class="py-3.5 px-4"><span class="bg-blue-50 text-blue-700 font-semibold px-2.5 py-1 rounded-md">${s.className}</span></td>
                    <td class="py-3.5 px-4 text-slate-600">${s.phone}</td>
                    <td class="py-3.5 px-4 text-slate-500">${s.registrationDate || getTodayISO()}</td>
                    <td class="py-3.5 px-4">
                      ${canEditAttendance
                        ? `<button onclick="cycleAttendance('${s.id}')" class="px-2.5 py-1 rounded-full text-[11px] font-semibold ${attendanceBadgeClass(s.attendance)}">${s.attendance}</button>`
                        : `<span class="px-2.5 py-1 rounded-full text-[11px] font-semibold ${attendanceBadgeClass(s.attendance)}">${s.attendance}</span>`
                      }
                    </td>
                    <td class="py-3.5 px-4">
                      ${canEditFinance
                        ? `<button onclick="toggleFeeStatus('${s.id}')" class="px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                            s.feeStatus === 'Paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                          }">${s.feeStatus} ($${Number(s.feeAmount || 0).toFixed(2)})</button>`
                        : `<span class="px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                            s.feeStatus === 'Paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                          }">${s.feeStatus} ($${Number(s.feeAmount || 0).toFixed(2)})</span>`
                      }
                    </td>
                    <td class="py-3.5 px-4 text-right">
                      ${canAddOrDelete
                        ? `<button onclick="deleteStudent('${s.id}')" class="text-rose-500 hover:text-rose-700 font-semibold px-2 py-1 rounded hover:bg-rose-50">Tirtir</button>`
                        : `<span class="text-slate-400 text-[11px]">Restricted</span>`
                      }
                    </td>
                  </tr>
                `).join('')
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

function renderTeachersView() {
  const isAdmin = hasPermission(['Admin']);

  const filteredTeachers = state.teachers.filter(t => {
    if (!state.searchQuery) return true;
    return t.name.toLowerCase().includes(state.searchQuery) ||
      t.subject.toLowerCase().includes(state.searchQuery) ||
      t.classes.toLowerCase().includes(state.searchQuery) ||
      t.id.toLowerCase().includes(state.searchQuery);
  });

  return `
    <div class="fade-in space-y-5">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold text-slate-800">Macallimiinta Quality Academy (Teachers)</h1>
          <p class="text-xs text-slate-500">
            Maaddooyinka, Fasallada • <strong>CV-ga, Shahaadooyinka, iyo Mushaarka</strong> waxaa arki kara Admin & Macallinka iska leh oo keliya.
          </p>
        </div>
        ${isAdmin ? `
          <button onclick="openAddTeacherModal()" class="bg-gradient-to-r from-emerald-600 to-teal-700 hover:opacity-95 text-white text-xs font-extrabold px-4 py-2.5 rounded-xl shadow-xs transition">
            + Ku Dar Macallin Cusub
          </button>
        ` : ''}
      </div>

      ${filteredTeachers.length === 0
        ? `<div class="bg-white rounded-xl p-10 border border-slate-100 text-center space-y-2">
            <p class="text-sm font-bold text-slate-700">Weli macallin lama diiwaangelin.</p>
          </div>`
        : `<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            ${filteredTeachers.map(t => {
              const canViewPrivate = canViewTeacherPrivateData(t);
              const certs = Array.isArray(t.certificates) ? t.certificates : [];

              return `
                <div class="bg-white rounded-xl p-5 border border-slate-100 shadow-xs flex flex-col justify-between gap-4">
                  <div class="space-y-3">
                    <div class="flex items-start justify-between gap-2">
                      <div class="flex items-center gap-3 min-w-0">
                        <div class="w-11 h-11 rounded-full bg-gradient-to-br from-emerald-600 to-[#0D213F] text-[#FFA70B] font-bold flex items-center justify-center text-sm shrink-0">
                          ${t.name.split(' ').slice(0,2).map(w => w[0]).join('').toUpperCase()}
                        </div>
                        <div class="min-w-0">
                          <h3 class="text-sm font-extrabold text-slate-800 truncate">${t.name}</h3>
                          <p class="text-xs text-teal-700 font-semibold truncate">${t.subject}</p>
                        </div>
                      </div>
                      <span class="text-[10px] font-bold px-2.5 py-1 rounded-full shrink-0 ${t.status === 'Active' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}">
                        ${t.status}
                      </span>
                    </div>

                    <div class="pt-3 border-t border-slate-100 text-xs text-slate-600 space-y-1.5">
                      <p><strong>Maaddooyinka:</strong> ${t.subject}</p>
                      <p><strong>Fasallada:</strong> ${t.classes}</p>
                      <p><strong>Telefoon:</strong> ${t.phone}</p>
                      <p><strong>ID:</strong> ${t.id}</p>
                    </div>

                    ${canViewPrivate ? `
                      <div class="pt-3 border-t border-slate-100 space-y-2.5 bg-gradient-to-br from-emerald-50/70 to-amber-50/50 p-3 rounded-xl border border-emerald-200/60">
                        <div class="flex items-center justify-between gap-1">
                          <span class="text-[10px] font-extrabold uppercase tracking-wider text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
                            Xog Gaar Ah
                          </span>
                          <span class="text-xs font-extrabold text-emerald-700">
                            Mushaar: $${Number(t.salary || 0).toFixed(2)}/bil
                          </span>
                        </div>

                        <div class="text-[11px]">
                          <strong class="text-slate-700 block mb-1">CV-ga Macallinka:</strong>
                          ${t.cvFile && t.cvFile.dataUrl ? `
                            <button onclick="downloadTeacherDocument('${t.id}', 'cv')"
                              class="w-full text-left flex items-center justify-between bg-white hover:bg-blue-50 text-blue-700 border border-blue-200 px-2.5 py-1.5 rounded-lg font-semibold transition">
                              <span class="truncate">📄 ${t.cvFile.name}</span>
                              <span class="text-[10px] font-extrabold shrink-0 ml-2">Fur / Soo Deji</span>
                            </button>
                          ` : `<span class="text-slate-400 italic">CV lama soo gelin.</span>`}
                        </div>

                        <div class="text-[11px]">
                          <strong class="text-slate-700 block mb-1">Shahaadooyinka (${certs.length}):</strong>
                          ${certs.length > 0 ? `
                            <div class="space-y-1">
                              ${certs.map((cert, idx) => `
                                <button onclick="downloadTeacherDocument('${t.id}', 'cert', ${idx})"
                                  class="w-full text-left flex items-center justify-between bg-white hover:bg-amber-50 text-amber-900 border border-amber-200 px-2.5 py-1.5 rounded-lg font-semibold transition">
                                  <span class="truncate">🎓 ${cert.name}</span>
                                  <span class="text-[10px] font-extrabold shrink-0 ml-2">Fur / Soo Deji</span>
                                </button>
                              `).join('')}
                            </div>
                          ` : `<span class="text-slate-400 italic">Shahaado lama soo gelin.</span>`}
                        </div>
                      </div>
                    ` : `
                      <div class="pt-3 border-t border-slate-100">
                        <div class="bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-[11px] text-slate-500 flex items-center gap-2">
                          <span>🔒</span>
                          <span>CV-ga, Shahaadooyinka, iyo Mushaarka waxaa arki kara Admin & Macallinka leh oo keliya.</span>
                        </div>
                      </div>
                    `}
                  </div>

                  ${canViewPrivate ? `
                    <div class="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                      <button onclick="openEditTeacherModal('${t.id}')"
                        class="flex-1 bg-slate-100 hover:bg-amber-100 text-slate-800 hover:text-amber-900 font-bold text-xs py-2 px-3 rounded-lg transition">
                        ${isAdmin ? 'Edit / Cusboonaysii' : 'Cusboonaysii CV & Shahaado'}
                      </button>
                      ${isAdmin ? `
                        <button onclick="deleteTeacher('${t.id}')"
                          class="bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold text-xs py-2 px-3 rounded-lg transition">
                          Tirtir
                        </button>
                      ` : ''}
                    </div>
                  ` : ''}
                </div>
              `;
            }).join('')}
          </div>`
      }
    </div>
  `;
}

function renderClassesView() {
  const canAddClass = hasPermission(['Admin']);

  return `
    <div class="fade-in space-y-5">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold text-slate-800">Fasallada & Jadwalka (Classes & Routine)</h1>
          <p class="text-xs text-slate-500">Guji "Beddel Magaca" si aad magaca fasal kasta ugu qorto sida aad rabto</p>
        </div>
        ${canAddClass ? `
          <button onclick="openModal('classModal')" class="bg-[#0D213F] hover:bg-[#173666] text-white text-xs font-semibold px-4 py-2.5 rounded-xl">
            + Ku Dar Fasal Cusub
          </button>
        ` : ''}
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        ${state.classes.map(c => {
          const liveEnrolled = state.students.filter(s => s.className === c.name).length;
          const pct = c.capacity > 0 ? Math.min(100, Math.round((liveEnrolled / c.capacity) * 100)) : 0;
          return `
            <div class="bg-white rounded-xl p-5 border border-slate-100 shadow-xs space-y-3">
              <div class="flex items-start justify-between gap-2">
                <div>
                  <h3 class="text-base font-extrabold text-slate-800">${c.name}</h3>
                  <p class="text-xs text-slate-500">${c.room} • ${c.teacher}</p>
                </div>
                <div class="flex items-center gap-2">
                  <span class="bg-amber-100 text-amber-800 text-xs font-bold px-3 py-1 rounded-lg">${liveEnrolled} / ${c.capacity}</span>
                  ${canAddClass ? `
                    <button onclick="renameClass('${c.id}')" class="bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold px-2.5 py-1 rounded-lg transition">
                      Beddel Magaca
                    </button>
                  ` : ''}
                </div>
              </div>
              <div class="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                <div style="width: ${pct}%" class="bg-[#0D213F] h-full rounded-full"></div>
              </div>
              <p class="text-xs text-slate-600"><strong>Jadwalka:</strong> ${c.schedule}</p>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function renderAttendanceView() {
  const presentCount = state.students.filter(s => s.attendance === 'Present').length;
  const lateCount = state.students.filter(s => s.attendance === 'Late').length;
  const absentCount = state.students.filter(s => s.attendance === 'Absent').length;

  return `
    <div class="fade-in space-y-5">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold text-slate-800">Xaadirinta Maalinlaha ah (Daily Attendance)</h1>
          <p class="text-xs text-slate-500">Maanta (${getTodayFormatted()}) • Guji badhanka xaaladda ardayga si aad u beddesho</p>
        </div>
        <div class="flex flex-wrap items-center gap-2 text-xs font-bold">
          <span class="bg-emerald-100 text-emerald-700 px-3 py-1.5 rounded-lg">Jooga: ${presentCount}</span>
          <span class="bg-amber-100 text-amber-700 px-3 py-1.5 rounded-lg">Soo Daahay: ${lateCount}</span>
          <span class="bg-rose-100 text-rose-700 px-3 py-1.5 rounded-lg">Maqan: ${absentCount}</span>
          <button onclick="markAllPresent()" class="bg-[#0D213F] text-white px-3 py-1.5 rounded-lg hover:bg-[#173666]">Dhammaan Present</button>
        </div>
      </div>

      <div class="bg-white rounded-xl border border-slate-100 shadow-xs overflow-hidden">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
              <th class="py-3 px-4">Roll</th>
              <th class="py-3 px-4">Ardayga</th>
              <th class="py-3 px-4">Fasalka</th>
              <th class="py-3 px-4">Xaaladda Maanta</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 text-xs">
            ${state.students.length === 0
              ? `<tr><td colspan="4" class="py-10 text-center text-slate-400">Weli arday lama diiwaangelin si xaadirin loogu sameeyo.</td></tr>`
              : state.students.map(s => `
                <tr class="hover:bg-slate-50">
                  <td class="py-3 px-4 font-semibold text-slate-500">${s.id}</td>
                  <td class="py-3 px-4 font-bold text-slate-800">${s.name}</td>
                  <td class="py-3 px-4 text-slate-600">${s.className}</td>
                  <td class="py-3 px-4">
                    <button onclick="cycleAttendance('${s.id}')" class="px-3.5 py-1.5 rounded-full text-xs font-bold transition ${attendanceBadgeClass(s.attendance)}">
                      ${s.attendance} ↻
                    </button>
                  </td>
                </tr>
              `).join('')
            }
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderExamsView() {
  return `
    <div class="fade-in space-y-5">
      <div>
        <h1 class="text-xl font-bold text-slate-800">Natiijooyinka Imtixaanada (Exams & Grades)</h1>
        <p class="text-xs text-slate-500">Waad kordhin kartaa ama dhimi kartaa dhibcaha ardayga adigoo gujinaya (+) ama (-)</p>
      </div>
      <div class="bg-white rounded-xl border border-slate-100 shadow-xs overflow-hidden">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
              <th class="py-3 px-4">Roll</th>
              <th class="py-3 px-4">Ardayga</th>
              <th class="py-3 px-4">Fasalka</th>
              <th class="py-3 px-4">Celceliska (%)</th>
              <th class="py-3 px-4">Darajada (Grade)</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 text-xs">
            ${state.students.length === 0
              ? `<tr><td colspan="5" class="py-10 text-center text-slate-400">Weli arday lama diiwaangelin si natiijo imtixaan loogu qoro.</td></tr>`
              : state.students.map(s => {
                const grade = s.examAvg >= 90 ? 'A+' : s.examAvg >= 80 ? 'A' : s.examAvg >= 70 ? 'B' : s.examAvg >= 60 ? 'C' : 'D';
                return `
                  <tr class="hover:bg-slate-50">
                    <td class="py-3 px-4 font-semibold text-slate-500">${s.id}</td>
                    <td class="py-3 px-4 font-bold text-slate-800">${s.name}</td>
                    <td class="py-3 px-4 text-slate-600">${s.className}</td>
                    <td class="py-3 px-4">
                      <div class="inline-flex items-center gap-2">
                        <button onclick="adjustExamScore('${s.id}', -1)" class="w-6 h-6 rounded bg-slate-100 hover:bg-slate-200 font-bold">-</button>
                        <span class="font-extrabold text-slate-800 w-10 text-center">${s.examAvg}%</span>
                        <button onclick="adjustExamScore('${s.id}', 1)" class="w-6 h-6 rounded bg-slate-100 hover:bg-slate-200 font-bold">+</button>
                      </div>
                    </td>
                    <td class="py-3 px-4">
                      <span class="px-2.5 py-1 rounded-md font-bold ${grade.startsWith('A') ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'}">${grade}</span>
                    </td>
                  </tr>
                `;
              }).join('')
            }
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderFinanceView() {
  const incomeTotal = state.transactions.filter(t => t.type === 'Income').reduce((a, b) => a + Number(b.amount || 0), 0);
  const expenseTotal = state.transactions.filter(t => t.type === 'Expense').reduce((a, b) => a + Number(b.amount || 0), 0);

  return `
    <div class="fade-in space-y-5">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold text-slate-800">Lacagaha & Xisaabaadka (Fees & Expenses)</h1>
          <p class="text-xs text-slate-500">Maamulka lacagaha ardayda iyo kharashaadka dugsiga</p>
        </div>
        <button onclick="openModal('financeModal')" class="bg-[#0D213F] text-white text-xs font-semibold px-4 py-2.5 rounded-xl">
          + Diiwaangeli Lacag / Kharash
        </button>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div class="bg-white p-4 rounded-xl border border-slate-100 shadow-xs">
          <p class="text-xs text-slate-400 font-medium">Dakhliga Guud (Income)</p>
          <p class="text-2xl font-extrabold text-emerald-600 mt-1">$${incomeTotal.toLocaleString()}</p>
        </div>
        <div class="bg-white p-4 rounded-xl border border-slate-100 shadow-xs">
          <p class="text-xs text-slate-400 font-medium">Kharashka Guud (Expense)</p>
          <p class="text-2xl font-extrabold text-rose-500 mt-1">$${expenseTotal.toLocaleString()}</p>
        </div>
        <div class="bg-white p-4 rounded-xl border border-slate-100 shadow-xs">
          <p class="text-xs text-slate-400 font-medium">Haraaga Saafiga ah (Net)</p>
          <p class="text-2xl font-extrabold text-slate-800 mt-1">$${(incomeTotal - expenseTotal).toLocaleString()}</p>
        </div>
      </div>

      <div class="bg-white rounded-xl border border-slate-100 shadow-xs overflow-hidden">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
              <th class="py-3 px-4">ID</th>
              <th class="py-3 px-4">Faahfaahin</th>
              <th class="py-3 px-4">Nooca</th>
              <th class="py-3 px-4">Taariikhda</th>
              <th class="py-3 px-4">Cadadka</th>
              <th class="py-3 px-4">Xaaladda</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 text-xs">
            ${state.transactions.length === 0
              ? `<tr><td colspan="6" class="py-10 text-center text-slate-400">Weli dakhli ama kharash lama diiwaangelin.</td></tr>`
              : state.transactions.map(t => `
                <tr class="hover:bg-slate-50">
                  <td class="py-3 px-4 font-bold text-slate-600">${t.id}</td>
                  <td class="py-3 px-4 font-bold text-slate-800">${t.title}</td>
                  <td class="py-3 px-4">
                    <span class="font-semibold ${t.type === 'Income' ? 'text-emerald-600' : 'text-rose-500'}">${t.type}</span>
                  </td>
                  <td class="py-3 px-4 text-slate-500">${t.date}</td>
                  <td class="py-3 px-4 font-extrabold text-slate-800">$${t.amount}</td>
                  <td class="py-3 px-4">
                    <button onclick="toggleTxStatus('${t.id}')" class="px-3 py-1 rounded-full text-[11px] font-bold ${
                      t.status === 'Paid' ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'
                    }">
                      ${t.status}
                    </button>
                  </td>
                </tr>
              `).join('')
            }
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderNoticesView() {
  const canCreateNotice = hasPermission(['Admin']);

  return `
    <div class="fade-in space-y-5">
      <div class="flex items-center justify-between">
        <div>
          <h1 class="text-xl font-bold text-slate-800">Guddiga Ogeysiisyada (Notice Board)</h1>
          <p class="text-xs text-slate-500">Dhammaan ogeysiisyada rasmiga ah ee Quality Academy</p>
        </div>
        ${canCreateNotice ? `
          <button onclick="openModal('noticeModal')" class="bg-[#FFA70B] text-[#0D213F] text-xs font-bold px-4 py-2.5 rounded-xl">
            + Qor Ogeysiis Cusub
          </button>
        ` : ''}
      </div>
      ${state.notices.length === 0
        ? `<div class="bg-white rounded-xl p-10 border border-slate-100 text-center text-xs text-slate-400">Weli ogeysiis lama daabicin.</div>`
        : `<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            ${state.notices.map(n => `
              <div class="bg-white rounded-xl p-5 border border-slate-100 shadow-xs space-y-2">
                <div class="flex items-center justify-between">
                  <span class="bg-blue-50 text-blue-700 text-[11px] font-bold px-2.5 py-0.5 rounded-full">${n.tag}</span>
                  <span class="text-[11px] text-slate-400">${n.date}</span>
                </div>
                <h3 class="text-base font-bold text-slate-800">${n.title}</h3>
                <p class="text-xs text-slate-600 leading-relaxed">${n.body}</p>
                <p class="text-[11px] text-slate-400 pt-2 border-t border-slate-100">Waxaa baahiyay: <strong>${n.author}</strong></p>
              </div>
            `).join('')}
          </div>`
      }
    </div>
  `;
}

function renderSettingsView() {
  return `
    <div class="fade-in max-w-2xl space-y-5">
      <div>
        <h1 class="text-xl font-bold text-slate-800">Dejinta Nidaamka (System Settings)</h1>
        <p class="text-xs text-slate-500">Maamulka keydka xogta, akoonka, iyo macluumaadka Quality Academy</p>
      </div>
      <div class="bg-white rounded-xl p-6 border border-slate-100 shadow-xs space-y-4">
        <div class="flex items-center gap-3">
          <img src="${ACADEMY_LOGO_SRC}" onerror="handleLogoError(this)" alt="Quality Academy Logo" class="w-12 h-12 rounded-full object-cover border border-slate-200 bg-white" />
          <div>
            <h3 class="text-sm font-bold text-slate-800">Quality Academy</h3>
            <p class="text-xs text-slate-500 mt-0.5">Basic Computer • English • Preparation</p>
          </div>
        </div>
        <div class="pt-4 border-t border-slate-100 flex items-center justify-between">
          <div>
            <h3 class="text-sm font-bold text-slate-800">Ka Bax Akoonka (Sign Out)</h3>
            <p class="text-xs text-slate-500">Ku noqo bogga soo gelidda (Login Screen).</p>
          </div>
          <button onclick="logoutUser()" class="bg-[#0D213F] hover:bg-[#173666] text-white text-xs font-bold px-3.5 py-2 rounded-lg transition">
            Logout (Ka Bax)
          </button>
        </div>
        <div class="pt-4 border-t border-slate-100 flex items-center justify-between">
          <div>
            <h3 class="text-sm font-bold text-slate-800">Nadiifi Xogta (Clear Data)</h3>
            <p class="text-xs text-slate-500">Nadiifi ardayda, macallimiinta, lacagaha, iyo ogeysiisyada.</p>
          </div>
          <button onclick="clearAllSystemData()" class="bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-xs font-bold px-3.5 py-2 rounded-lg transition">
            Nadiifi Xogta
          </button>
        </div>
      </div>
    </div>
  `;
}

function attendanceBadgeClass(status) {
  if (status === 'Present') return 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200';
  if (status === 'Late') return 'bg-amber-100 text-amber-700 hover:bg-amber-200';
  return 'bg-rose-100 text-rose-700 hover:bg-rose-200';
}

// ==========================================
// 5. UNIFIED VIEWPORT LAYOUT HELPER
// ==========================================
function applyUnifiedViewportLayout() {
  const appEl = document.getElementById('app');
  if (appEl) {
    appEl.classList.add('w-full', 'max-w-full', 'overflow-x-hidden');
  }

  const mainEl = document.getElementById('mainContent');
  if (mainEl) {
    mainEl.classList.add('w-full', 'max-w-full', 'overflow-x-hidden');
  }

  document.querySelectorAll('#mainContent .grid').forEach(grid => {
    const cardsCount = grid.children.length;
    if (cardsCount === 4 || cardsCount === 2) {
      grid.classList.add('unified-grid-2');
    }
  });

  document.querySelectorAll('#mainContent table').forEach(tbl => {
    const parent = tbl.parentElement;
    if (parent && !parent.classList.contains('unified-table-wrap')) {
      parent.classList.add('unified-table-wrap');
    }
  });
}

// Boot Application
renderAll();