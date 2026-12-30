
  // ==========================================
  // 1. URL Detection & Polyfill
  // ==========================================
  const WEB_APP_URL = (function() {
    let url = "https://script.google.com/macros/s/AKfycbxpRSGkGDTH0j_-kw3IftRz2KxG6etYjJNcfMdqhGFcwY78PsQqo39RjA4d183af1L1Kw/exec";
    if (!url || url.indexOf('<' + '?=') === 0 || url.trim() === '') {
      return "https://script.google.com/macros/s/AKfycbxpRSGkGDTH0j_-kw3IftRz2KxG6etYjJNcfMdqhGFcwY78PsQqo39RjA4d183af1L1Kw/exec";
    }
    return url;
  })();

  // Polyfill สำหรับให้ google.script.run สามารถทำงานได้ทั้งบน Google Apps Script และบน GitHub Pages
  if (typeof google === 'undefined' || !google.script || !google.script.run) {
    window.google = window.google || {};
    window.google.script = window.google.script || {};
    
    function createRunner(successFn, failureFn) {
      const handler = {
        withSuccessHandler: function(fn) {
          return createRunner(fn, failureFn);
        },
        withFailureHandler: function(fn) {
          return createRunner(successFn, fn);
        }
      };

      return new Proxy(handler, {
        get: function(target, prop) {
          if (prop === 'withSuccessHandler' || prop === 'withFailureHandler') {
            return target[prop];
          }
          return function(...args) {
            fetch(WEB_APP_URL, {
              method: 'POST',
              headers: { 'Content-Type': 'text/plain;charset=utf-8' },
              body: JSON.stringify({ action: prop, args: args })
            })
            .then(res => res.text())
            .then(text => {
              let data;
              try {
                data = JSON.parse(text);
              } catch(e) {
                throw new Error('ไม่สามารถประมวลผลการตอบกลับจากเซิร์ฟเวอร์ได้');
              }
              if (data && data.error) {
                if (failureFn) failureFn(new Error(data.error));
                else if (successFn) successFn(data);
                else console.warn('Server Error:', data.error);
              } else {
                if (successFn) successFn(data);
              }
            })
            .catch(err => {
              if (failureFn) failureFn(err);
              else console.warn('Fetch / Network error:', err);
            });
          };
        }
      });
    }

    window.google.script.run = createRunner(null, null);
  }

  // ==========================================
  // 2. Global Error Handling
  // ==========================================
  window.onerror = function (message, source, lineno, colno, error) {
    const errorMsg = `รายละเอียด: ${message}\nตำแหน่ง: บรรทัดที่ ${lineno}:${colno} ในไฟล์ ${source ? source.split('/').pop() : 'หลัก'}`;
    if (typeof showPopup === 'function') {
      showPopup('ตรวจพบข้อผิดพลาดระบบ (Client Error)', errorMsg + '\n\n*คำแนะนำ: กรุณารีเฟรชหน้าจอ หรือถ่ายภาพหน้านี้ส่งให้ครูผู้ดูแลระบบเพื่อแก้ไข*', 'error');
    }
    return false; 
  };

  window.onunhandledrejection = function (event) {
    const reason = event.reason;
    const errorMsg = reason ? (reason.message || reason) : 'ไม่สามารถโหลดข้อมูลสำเร็จ';
    if (typeof showPopup === 'function') {
      showPopup('ตรวจพบข้อผิดพลาดระบบ (Promise Rejected)', errorMsg + '\n\n*คำแนะนำ: กรุณารีเฟรชหน้าจอ หรือถ่ายภาพหน้านี้ส่งให้ครูผู้ดูแลระบบ*', 'error');
    }
  };

  function handleServerError(err) {
    const errMsg = err && (err.message || err) ? (err.message || err) : 'ไม่สามารถติดต่อเซิร์ฟเวอร์ Google Apps Script ได้ (หมดเวลาการเชื่อมต่อ)';
    if (typeof showPopup === 'function') {
      showPopup('ข้อผิดพลาดจากเซิร์ฟเวอร์ (Server Error)', errMsg + '\n\n*กรุณารอสักครู่แล้วลองใหม่อีกครั้ง หรือถ่ายภาพหน้าจอนี้แจ้งครูผู้ดูแลระบบ*', 'error');
    }
  }

  // ==========================================
  // 3. Global App State
  // ==========================================
  let currentUser = {};
  let globalQuestions = [];
  let allQuestions = [];
  let rawScores = [];
  let completedLessons = [];
  let currentLesson = '';
  let countdownInterval;
  let popupCallback = null;
  let editingIndex = -1;
  let editingRow = -1;
  let isTakingExam = false;
  let infractionPollInterval;
  let tabSwitchCount = 0;
  let lessonSettings = {};
  let lessonLockStatus = {};
  let unlockedLessons = {};
  let fullscreenExitCount = 0;
  let rightClickCount = 0;
  let copyPasteCount = 0;
  let devToolsShortcutCount = 0;

  // ฟังก์ชันตัวช่วยแปลง google.script.run เป็น Promise เพื่อเรียกใช้งานแบบคู่ขนาน (Parallel) ได้อย่างราบรื่น
  function runServerFunction(funcName, ...args) {
    return new Promise((resolve, reject) => {
      google.script.run
        .withSuccessHandler(resolve)
        .withFailureHandler(reject)[funcName](...args);
    });
  }

  // ==========================================
  // 4. Client-side Cache Utilities (TTL 5 นาที)
  // ==========================================
  const CACHE_TTL_MS = 5 * 60 * 1000;
  function setCache(key, data) {
    try {
      localStorage.setItem('sys13SRYh_qcache_' + key, JSON.stringify({ ts: Date.now(), data }));
    } catch(e) {}
  }
  function getCache(key) {
    try {
      const raw = localStorage.getItem('sys13SRYh_qcache_' + key);
      if (!raw) return null;
      const { ts, data } = JSON.parse(raw);
      if (Date.now() - ts > CACHE_TTL_MS) {
        localStorage.removeItem('sys13SRYh_qcache_' + key);
        return null;
      }
      return data;
    } catch(e) { return null; }
  }
  function clearQuizCache() {
    Object.keys(localStorage)
      .filter(k => k.startsWith('sys13SRYh_qcache_'))
      .forEach(k => localStorage.removeItem(k));
  }

  // ==========================================
  // 5. Utility & View Functions
  // ==========================================
  function escapeHTML(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function enterFullScreen() {
    const elem = document.documentElement;
    if (elem.requestFullscreen) {
      elem.requestFullscreen().then(() => {
        try {
          if (navigator.keyboard && navigator.keyboard.lock) {
            navigator.keyboard.lock(['Escape']).catch(() => {});
          }
        } catch (e) {}
      }).catch(err => console.log(err));
    } else if (elem.webkitRequestFullscreen) {
      elem.webkitRequestFullscreen();
    } else if (elem.msRequestFullscreen) {
      elem.msRequestFullscreen();
    }
  }

  function exitFullScreen() {
    try {
      if (navigator.keyboard && navigator.keyboard.unlock) {
        navigator.keyboard.unlock();
      }
    } catch (e) {}
    if (document.fullscreenElement || document.webkitFullscreenElement || document.msFullscreenElement) {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      } else if (document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
      } else if (document.msExitFullscreen) {
        document.msExitFullscreen();
      }
    }
  }

  function switchView(viewId) {
    document.getElementById('login-section').classList.add('hidden');
    document.getElementById('student-section').classList.add('hidden');
    document.getElementById('teacher-section').classList.add('hidden');
    document.getElementById('register-section').classList.add('hidden');
    document.getElementById(viewId).classList.remove('hidden');
  }

  function switchLoginTab(tab) {
    if (tab === 'student') {
      document.getElementById('tab-student').className = 'flex-1 py-2.5 px-4 rounded-lg bg-slate-900 text-white shadow-sm font-bold text-xs sm:text-sm transition-all';
      document.getElementById('tab-teacher').className = 'flex-1 py-2.5 px-4 rounded-lg text-slate-500 font-semibold text-xs sm:text-sm hover:text-slate-800 transition-all';
      document.getElementById('student-login-form').classList.remove('hidden');
      document.getElementById('teacher-login-form').classList.add('hidden');
    } else {
      document.getElementById('tab-teacher').className = 'flex-1 py-2.5 px-4 rounded-lg bg-slate-900 text-white shadow-sm font-bold text-xs sm:text-sm transition-all';
      document.getElementById('tab-student').className = 'flex-1 py-2.5 px-4 rounded-lg text-slate-500 font-semibold text-xs sm:text-sm hover:text-slate-800 transition-all';
      document.getElementById('teacher-login-form').classList.remove('hidden');
      document.getElementById('student-login-form').classList.add('hidden');
    }
  }

  // ==========================================
  // 5b. Theme Management (Light / Dark Mode)
  // ==========================================
  function applyTheme(theme) {
    const isDark = (theme === 'dark');
    document.documentElement.classList.toggle('dark', isDark);
    document.querySelectorAll('.theme-toggle-icon').forEach(el => {
      el.textContent = isDark ? '☀️' : '🌙';
    });
    document.querySelectorAll('.theme-toggle-label').forEach(el => {
      el.textContent = isDark ? 'โหมดสว่าง' : 'โหมดมืด';
    });
  }

  function toggleDarkMode() {
    const nextTheme = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
    try { localStorage.setItem('sys13SRYh_theme', nextTheme); } catch (e) {}
    applyTheme(nextTheme);
  }

  // ===== ระบบ 7 โทนสี (ค่าเริ่มต้น: แดง-ขาว สีประจำโรงเรียน) =====
  const COLOR_THEMES = [
    { id: 'crimson', name: 'แดง-ขาว (ประจำโรงเรียน)', desc: 'แดงเลือดหมูเข้มตัดขาวสะอาด', swatch: '#b91c1c', ring: '#7f1d1d' },
    { id: 'navy',    name: 'Royal Navy',              desc: 'น้ำเงินกรมท่า-ฟ้าคราม สุภาพ', swatch: '#1d4ed8', ring: '#0f172a' },
    { id: 'teal',    name: 'Emerald Teal',            desc: 'เขียวมรกต-กรมท่า (โทนเดิม)',  swatch: '#0d9488', ring: '#0f172a' },
    { id: 'paper',   name: 'Warm Paper',              desc: 'กระดาษครีมอุ่นถนอมสายตา',    swatch: '#b45309', ring: '#f7f2e7' },
    { id: 'indigo',  name: 'Indigo Violet',           desc: 'ม่วงครามทันสมัย สายเทค',      swatch: '#4f46e5', ring: '#1e1b4b' },
    { id: 'rose',    name: 'Rose Berry',              desc: 'ชมพูทับทิม-กุหลาบ สดใส',      swatch: '#e11d48', ring: '#4c0519' },
    { id: 'forest',  name: 'Forest Sage',             desc: 'เขียวไพร-มะกอก สบายตา',       swatch: '#15803d', ring: '#14532d' }
  ];
  const DEFAULT_COLOR_THEME = 'crimson';

  function applyColorTheme(themeId) {
    const found = COLOR_THEMES.find(t => t.id === themeId) || COLOR_THEMES[0];
    document.documentElement.setAttribute('data-color-theme', found.id);
    document.querySelectorAll('.color-theme-dot').forEach(el => {
      el.style.background = found.swatch;
    });
    const pop = document.getElementById('theme-picker-popover');
    if (pop && !pop.classList.contains('hidden')) {
      renderThemePickerItems(pop, found.id);
    }
  }

  function selectColorTheme(themeId) {
    try { localStorage.setItem('sys13SRYh_color_theme', themeId); } catch (e) {}
    applyColorTheme(themeId);
    closeThemePicker();
  }

  function renderThemePickerItems(container, activeId) {
    container.innerHTML = `
      <div class="px-3 py-2 border-b border-slate-100 flex items-center justify-between">
        <span class="text-xs font-extrabold text-slate-800">🎨 เลือกโทนสีระบบ</span>
        <span class="text-[10px] text-slate-400 font-semibold">7 ธีม</span>
      </div>
      <div class="p-1.5 space-y-1">
        ${COLOR_THEMES.map(t => {
          const isActive = t.id === activeId;
          return `
            <button type="button" onclick="selectColorTheme('${t.id}')" class="w-full text-left px-2.5 py-2 rounded-xl flex items-center gap-2.5 transition-all ${isActive ? 'bg-slate-100 font-bold' : 'hover:bg-slate-50'}">
              <span class="w-5 h-5 rounded-full flex-shrink-0 shadow-sm border-2" style="background:${t.swatch}; border-color:${t.ring};"></span>
              <span class="flex-1 min-w-0">
                <span class="block text-xs font-bold text-slate-800 truncate">${t.name}</span>
                <span class="block text-[10px] text-slate-500 truncate">${t.desc}</span>
              </span>
              ${isActive ? '<span class="text-xs font-extrabold" style="color:' + t.swatch + '">✓</span>' : ''}
            </button>
          `;
        }).join('')}
      </div>
    `;
  }

  function closeThemePicker() {
    const pop = document.getElementById('theme-picker-popover');
    if (pop) pop.classList.add('hidden');
  }

  function toggleThemePicker(btnEl, evt) {
    if (evt) evt.stopPropagation();
    let pop = document.getElementById('theme-picker-popover');
    if (!pop) {
      pop = document.createElement('div');
      pop.id = 'theme-picker-popover';
      pop.className = 'hidden fixed z-[120] bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden';
      pop.addEventListener('click', e => e.stopPropagation());
      document.body.appendChild(pop);
      document.addEventListener('click', closeThemePicker);
      document.addEventListener('keydown', e => { if (e.key === 'Escape') closeThemePicker(); });
    }
    const isOpening = pop.classList.contains('hidden') || pop.dataset.anchorBtn !== String(btnEl ? btnEl.offsetLeft + '_' + btnEl.offsetTop : '');
    if (!isOpening) {
      pop.classList.add('hidden');
      return;
    }
    const activeId = document.documentElement.getAttribute('data-color-theme') || DEFAULT_COLOR_THEME;
    renderThemePickerItems(pop, activeId);
    pop.classList.remove('hidden');

    if (btnEl && btnEl.getBoundingClientRect) {
      const rect = btnEl.getBoundingClientRect();
      const popW = pop.offsetWidth || 250;
      const popH = pop.offsetHeight || 340;
      let left = rect.right - popW;
      if (left < 12) left = 12;
      if (left + popW > window.innerWidth - 12) left = window.innerWidth - popW - 12;
      let top = rect.bottom + 8;
      if (top + popH > window.innerHeight - 12) top = Math.max(12, rect.top - popH - 8);
      pop.style.left = left + 'px';
      pop.style.top = top + 'px';
      pop.dataset.anchorBtn = String(btnEl.offsetLeft + '_' + btnEl.offsetTop);
    }
  }

  (function initThemeOnLoad() {
    let saved = 'light';
    let savedColor = DEFAULT_COLOR_THEME;
    try {
      saved = localStorage.getItem('sys13SRYh_theme') || 'light';
      savedColor = localStorage.getItem('sys13SRYh_color_theme') || DEFAULT_COLOR_THEME;
    } catch (e) {}
    applyTheme(saved);
    applyColorTheme(savedColor);
  })();

  // ==========================================
  // 6. Custom Popup & Confirm Dialogs
  // ==========================================
  function showPopup(title, message, type = 'info', callback = null, imageUrl = '') {
    popupCallback = callback;
    const popup = document.getElementById('custom-popup');
    const content = document.getElementById('popup-content');
    document.getElementById('popup-title').innerText = title;
    document.getElementById('popup-message').innerHTML = message;
    
    const imgContainer = document.getElementById('popup-image-container');
    const imgEl = document.getElementById('popup-image');
    if (imageUrl && imageUrl.trim() !== '') {
      imgEl.onerror = () => { imgContainer.classList.add('hidden'); };
      imgEl.src = imageUrl;
      imgContainer.classList.remove('hidden');
    } else {
      imgEl.src = '';
      imgContainer.classList.add('hidden');
    }
    
    const iconEl = document.getElementById('popup-icon');
    const btn = document.getElementById('popup-btn');

    if (type === 'success') {
      iconEl.className = 'mx-auto flex items-center justify-center w-20 h-20 rounded-full mb-6 bg-green-100 text-green-500';
      iconEl.innerHTML = '<svg class="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>';
      btn.className = 'w-full text-white font-bold py-3.5 rounded-xl transition-all bg-gradient-to-r from-emerald-500 to-green-600 hover:shadow-lg hover:-translate-y-0.5 shadow-green-200';
    } else if (type === 'error') {
      iconEl.className = 'mx-auto flex items-center justify-center w-20 h-20 rounded-full mb-6 bg-red-100 text-red-500';
      iconEl.innerHTML = '<svg class="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>';
      btn.className = 'w-full text-white font-bold py-3.5 rounded-xl transition-all bg-gradient-to-r from-red-500 to-rose-600 hover:shadow-lg hover:-translate-y-0.5 shadow-red-200';
    } else if (type === 'warning') {
      iconEl.className = 'mx-auto flex items-center justify-center w-20 h-20 rounded-full mb-6 bg-amber-100 text-amber-500';
      iconEl.innerHTML = '<svg class="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>';
      btn.className = 'w-full text-white font-bold py-3.5 rounded-xl transition-all bg-gradient-to-r from-amber-500 to-orange-500 hover:shadow-lg hover:-translate-y-0.5 shadow-amber-200';
    } else {
      iconEl.className = 'mx-auto flex items-center justify-center w-20 h-20 rounded-full mb-6 bg-blue-100 text-blue-500';
      iconEl.innerHTML = '<svg class="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>';
      btn.className = 'w-full text-white font-bold py-3.5 rounded-xl transition-all bg-gradient-to-r from-blue-500 to-indigo-600 hover:shadow-lg hover:-translate-y-0.5 shadow-blue-200';
    }

    popup.classList.remove('hidden');
    setTimeout(() => {
      popup.classList.add('opacity-100');
      content.classList.remove('scale-95', 'opacity-0');
      content.classList.add('scale-100', 'opacity-100');
    }, 10);
  }

  function closePopup() {
    const popup = document.getElementById('custom-popup');
    const content = document.getElementById('popup-content');
    
    popup.classList.remove('opacity-100');
    content.classList.remove('scale-100', 'opacity-100');
    content.classList.add('scale-95', 'opacity-0');
    
    setTimeout(() => {
      popup.classList.add('hidden');
      if (typeof popupCallback === 'function') {
        const cb = popupCallback;
        popupCallback = null;
        cb();
      }
    }, 300);
  }

  function showFloatingToast(message, type = 'success') {
    let toast = document.getElementById('global-floating-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'global-floating-toast';
      document.body.appendChild(toast);
    }
    
    let bgClass = 'bg-emerald-600 text-white border-emerald-400 shadow-emerald-900/40';
    let icon = '✅';
    if (type === 'error') {
      bgClass = 'bg-rose-600 text-white border-rose-400 shadow-rose-900/40';
      icon = '❌';
    } else if (type === 'warning') {
      bgClass = 'bg-amber-600 text-white border-amber-400 shadow-amber-900/40';
      icon = '⚠️';
    } else if (type === 'info') {
      bgClass = 'bg-blue-600 text-white border-blue-400 shadow-blue-900/40';
      icon = 'ℹ️';
    }

    toast.className = `fixed top-6 right-6 z-[9999] max-w-md px-4 py-3 rounded-2xl shadow-2xl transition-all duration-300 transform translate-y-0 opacity-100 flex items-center gap-3 font-semibold text-sm pointer-events-auto border ${bgClass}`;
    toast.innerHTML = `<span>${icon}</span><span class="flex-1">${message}</span><button onclick="this.parentElement.classList.add('opacity-0', '-translate-y-5')" class="text-white/80 hover:text-white ml-2 text-base font-bold">✕</button>`;

    if (window._floatingToastTimer) clearTimeout(window._floatingToastTimer);
    window._floatingToastTimer = setTimeout(() => {
      if (toast) {
        toast.classList.remove('translate-y-0', 'opacity-100');
        toast.classList.add('-translate-y-5', 'opacity-0');
      }
    }, 3500);
  }

  let confirmCallback = null;
  let cancelCallback = null;

  window.showConfirmModal = function(title, message, onConfirm, type) {
    return showConfirm(title, message, onConfirm, null, 'ยืนยัน', 'ยกเลิก', type || 'warning');
  };
  function showConfirm(title, message, onConfirm, onCancel = null, confirmText = 'ยืนยัน', cancelText = 'ยกเลิก', type = 'warning') {
    confirmCallback = onConfirm;
    cancelCallback = onCancel;

    const modal = document.getElementById('custom-confirm-modal');
    const content = document.getElementById('confirm-content');
    document.getElementById('confirm-title').innerText = title;
    document.getElementById('confirm-message').innerText = message;
    
    const iconEl = document.getElementById('confirm-icon');
    const okBtn = document.getElementById('confirm-ok-btn');
    const cancelBtn = document.getElementById('confirm-cancel-btn');

    okBtn.innerText = confirmText;
    cancelBtn.innerText = cancelText;

    if (type === 'danger') {
      iconEl.className = 'mx-auto flex items-center justify-center w-16 h-16 sm:w-20 sm:h-20 rounded-full mb-4 sm:mb-6 bg-rose-100 text-rose-500';
      iconEl.innerHTML = '<svg class="w-8 h-8 sm:w-10 sm:h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>';
      okBtn.className = 'flex-1 text-white font-bold py-3 rounded-xl transition-all bg-gradient-to-r from-rose-500 to-red-600 hover:shadow-lg hover:-translate-y-0.5 shadow-rose-200 text-xs sm:text-sm';
    } else if (type === 'primary' || type === 'info') {
      iconEl.className = 'mx-auto flex items-center justify-center w-16 h-16 sm:w-20 sm:h-20 rounded-full mb-4 sm:mb-6 bg-blue-100 text-blue-500';
      iconEl.innerHTML = '<svg class="w-8 h-8 sm:w-10 sm:h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>';
      okBtn.className = 'flex-1 text-white font-bold py-3 rounded-xl transition-all bg-gradient-to-r from-blue-600 to-indigo-600 hover:shadow-lg hover:-translate-y-0.5 shadow-blue-200 text-xs sm:text-sm';
    } else {
      iconEl.className = 'mx-auto flex items-center justify-center w-16 h-16 sm:w-20 sm:h-20 rounded-full mb-4 sm:mb-6 bg-amber-100 text-amber-500';
      iconEl.innerHTML = '<svg class="w-8 h-8 sm:w-10 sm:h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>';
      okBtn.className = 'flex-1 text-white font-bold py-3 rounded-xl transition-all bg-gradient-to-r from-amber-500 to-orange-500 hover:shadow-lg hover:-translate-y-0.5 shadow-amber-200 text-xs sm:text-sm';
    }

    modal.classList.remove('hidden');
    setTimeout(() => {
      modal.classList.add('opacity-100');
      content.classList.remove('scale-95', 'opacity-0');
      content.classList.add('scale-100', 'opacity-100');
    }, 10);
  }

  function closeConfirmModal(isConfirmed) {
    const modal = document.getElementById('custom-confirm-modal');
    const content = document.getElementById('confirm-content');

    modal.classList.remove('opacity-100');
    content.classList.remove('scale-100', 'opacity-100');
    content.classList.add('scale-95', 'opacity-0');

    setTimeout(() => {
      modal.classList.add('hidden');
      if (isConfirmed && typeof confirmCallback === 'function') {
        const cb = confirmCallback;
        confirmCallback = null;
        cancelCallback = null;
        cb();
      } else if (!isConfirmed && typeof cancelCallback === 'function') {
        const cb = cancelCallback;
        confirmCallback = null;
        cancelCallback = null;
        cb();
      }
    }, 300);
  }

  // ==========================================
  // 7. Offline Backup & Draft Storage System
  // ==========================================
    function generateEncryptedBackupCode(payloadObj) {
    try {
      const jsonStr = JSON.stringify(payloadObj);
      let base64 = '';
      if (typeof TextEncoder !== 'undefined') {
        const utf8Bytes = new TextEncoder().encode(jsonStr);
        let binaryStr = '';
        for (let i = 0; i < utf8Bytes.length; i++) {
          binaryStr += String.fromCharCode(utf8Bytes[i]);
        }
        base64 = btoa(binaryStr);
      } else {
        base64 = btoa(unescape(encodeURIComponent(jsonStr)));
      }
      let hash = 0;
      for (let i = 0; i < jsonStr.length; i++) {
        hash = ((hash << 5) - hash) + jsonStr.charCodeAt(i);
        hash |= 0;
      }
      const checksum = Math.abs(hash).toString(36).toUpperCase();
      return `EXAM-${base64}.${checksum}`;
    } catch(e) {
      return '';
    }
  }

  let activeBackupCode = '';

  function showBackupModal(code) {
    activeBackupCode = code;
    const modal = document.getElementById('backup-submission-modal');
    const content = document.getElementById('backup-submission-content');
    const textarea = document.getElementById('backup-code-text');
    if (textarea) textarea.value = code;

    if (modal) {
      modal.classList.remove('hidden');
      setTimeout(() => {
        modal.classList.add('opacity-100');
        if (content) {
          content.classList.remove('scale-95', 'opacity-0');
          content.classList.add('scale-100', 'opacity-100');
        }
      }, 10);
    }
  }

  function closeBackupModal() {
    const modal = document.getElementById('backup-submission-modal');
    const content = document.getElementById('backup-submission-content');
    if (modal) {
      modal.classList.remove('opacity-100');
      if (content) {
        content.classList.remove('scale-100', 'opacity-100');
        content.classList.add('scale-95', 'opacity-0');
      }
      setTimeout(() => modal.classList.add('hidden'), 300);
    }
  }

  function copyBackupCode() {
    const textarea = document.getElementById('backup-code-text');
    if (textarea && textarea.value) {
      textarea.select();
      navigator.clipboard.writeText(textarea.value).then(() => {
        showPopup('คัดลอกสำเร็จ', 'คัดลอกรหัสผลสอบสำรองแล้ว สามารถนำไปวางส่งให้ครูทางแชทได้ทันที', 'success');
      }).catch(() => {
        showPopup('คัดลอกสำเร็จ', 'โปรดคัดลอกข้อความในช่องโดยตรง', 'info');
      });
    }
  }

  function downloadBackupFile() {
    if (!activeBackupCode) return;
    const blob = new Blob([activeBackupCode], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `ผลสอบสำรอง_${currentUser.name || 'นักเรียน'}_${currentLesson || 'วิชา'}.txt`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  function saveExamDraft(lesson, studentAnswers, remainingSeconds) {
    if (!currentUser || !currentUser.username || !lesson) return;
    const draftKey = `sys13SRYh_draft_${currentUser.username}_${lesson}`;
    const data = {
      studentInfo: currentUser,
      lesson: lesson,
      studentAnswers: studentAnswers,
      remainingSeconds: remainingSeconds,
      timestamp: Date.now()
    };
    localStorage.setItem(draftKey, JSON.stringify(data));
  }

  function clearExamDraft(lesson) {
    if (!currentUser || !currentUser.username || !lesson) return;
    localStorage.removeItem(`sys13SRYh_draft_${currentUser.username}_${lesson}`);
  }

  let pendingRetryInterval = null;

  function savePendingSubmission(payloadObj) {
    let list = [];
    try {
      list = JSON.parse(localStorage.getItem('sys13SRYh_pending_exam_submissions') || '[]');
    } catch(e){}
    const exists = list.some(item => item.lesson === payloadObj.lesson && item.studentInfo.username === payloadObj.studentInfo.username);
    if (!exists) {
      list.push(payloadObj);
      localStorage.setItem('sys13SRYh_pending_exam_submissions', JSON.stringify(list));
    }
    startBackgroundAutoRetry();
  }

  function removePendingSubmission(lesson, username) {
    let list = [];
    try {
      list = JSON.parse(localStorage.getItem('sys13SRYh_pending_exam_submissions') || '[]');
    } catch(e){}
    list = list.filter(item => !(item.lesson === lesson && item.studentInfo && item.studentInfo.username === username));
    if (list.length > 0) {
      localStorage.setItem('sys13SRYh_pending_exam_submissions', JSON.stringify(list));
    } else {
      localStorage.removeItem('sys13SRYh_pending_exam_submissions');
      if (pendingRetryInterval) {
        clearInterval(pendingRetryInterval);
        pendingRetryInterval = null;
      }
    }
  }

  function startBackgroundAutoRetry() {
    if (pendingRetryInterval) return;
    pendingRetryInterval = setInterval(() => {
      retryPendingSubmissions();
    }, 20000);
  }

  function retryPendingSubmissions() {
    let list = [];
    try {
      list = JSON.parse(localStorage.getItem('sys13SRYh_pending_exam_submissions') || '[]');
    } catch(e){}
    if (list.length === 0) {
      if (pendingRetryInterval) {
        clearInterval(pendingRetryInterval);
        pendingRetryInterval = null;
      }
      return;
    }

    const item = list[0];
    google.script.run.withSuccessHandler(res => {
      if (res && res.success) {
        list.shift();
        if (list.length > 0) {
          localStorage.setItem('sys13SRYh_pending_exam_submissions', JSON.stringify(list));
        } else {
          localStorage.removeItem('sys13SRYh_pending_exam_submissions');
          if (pendingRetryInterval) {
            clearInterval(pendingRetryInterval);
            pendingRetryInterval = null;
          }
        }
        if (typeof showPopup === 'function') {
          showPopup('ส่งคะแนนสำรองสำเร็จแล้ว!', `ระบบส่งคะแนนวิชา ${item.lesson} ไปยังเซิร์ฟเวอร์เรียบร้อยแล้ว`, 'success');
        }
        closeBackupModal();
      }
    }).withFailureHandler(() => {
      // ลองใหม่รอบถัดไป
    }).evaluateAndSubmitExam(item.studentInfo, item.lesson, item.studentAnswers, item.infractionInfo);
  }

  startBackgroundAutoRetry();
