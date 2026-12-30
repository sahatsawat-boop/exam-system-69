
  // ==========================================
  // 1. Teacher Authentication & Registration
  // ==========================================
  function handleTeacherLogin() {
    const user = document.getElementById('username').value;
    const pass = document.getElementById('password').value;
    
    if (!user || !pass) {
      showPopup('ข้อมูลไม่ครบถ้วน', 'กรุณากรอกชื่อผู้ใช้และรหัสผ่านให้ครบถ้วน', 'warning');
      return;
    }

    if (typeof google === 'undefined') {
      showPopup('ไม่สามารถเชื่อมต่อได้', 'กรุณาเปิดใช้งานระบบผ่านลิงก์ Web App ของ Google Apps Script เท่านั้น', 'error');
      return;
    }

    const btn = document.getElementById('btn-teacher-login');
    const originalText = btn.innerText;
    btn.innerText = 'กำลังตรวจสอบข้อมูล...';
    btn.classList.add('opacity-70', 'cursor-not-allowed');
    btn.disabled = true;

    google.script.run
      .withSuccessHandler(res => {
        btn.innerText = originalText;
        btn.classList.remove('opacity-70', 'cursor-not-allowed');
        btn.disabled = false;

        if(res.success && (res.role === 'teacher' || res.role === 'admin')) {
          currentUser = res;
          currentUser.password = pass;
          try {
            sessionStorage.setItem('sys13SRYh_active_session', JSON.stringify({
              role: res.role,
              username: res.username,
              password: pass,
              name: res.name || res.username
            }));
          } catch (e) {}
          const sbLabel = document.getElementById('sidebar-teacher-label');
          if (sbLabel) sbLabel.innerText = (res.name || res.username) + ' • ' + (res.role === 'admin' ? 'Admin' : 'Teacher');
          switchView('teacher-section');
          if (res.role === 'admin') {
            document.getElementById('admin-approval-btn').classList.remove('hidden');
          } else {
            document.getElementById('admin-approval-btn').classList.add('hidden');
          }
          loadTeacherDashboard();
        } else {
          showPopup('เข้าสู่ระบบไม่สำเร็จ', (res.role !== 'teacher' && res.role !== 'admin') && res.success ? 'สิทธิ์การใช้งานนี้สำหรับครูผู้สอนหรือผู้ดูแลระบบเท่านั้น' : res.message, 'error');
        }
      })
      .withFailureHandler(err => {
        btn.innerText = originalText;
        btn.classList.remove('opacity-70', 'cursor-not-allowed');
        btn.disabled = false;
        showPopup('ข้อผิดพลาดจากเซิร์ฟเวอร์', err.message || 'ไม่สามารถเชื่อมต่อฐานข้อมูลได้', 'error');
      })
      .verifyLogin(user, pass);
  }

  function restoreTeacherSession(sess) {
    if (typeof google === 'undefined') return;
    currentUser = {
      role: sess.role,
      username: sess.username,
      password: sess.password,
      name: sess.name || sess.username
    };
    const sbLabel = document.getElementById('sidebar-teacher-label');
    if (sbLabel) sbLabel.innerText = (currentUser.name || currentUser.username) + ' • ' + (currentUser.role === 'admin' ? 'Admin' : 'Teacher');
    switchView('teacher-section');
    if (currentUser.role === 'admin') {
      document.getElementById('admin-approval-btn').classList.remove('hidden');
    } else {
      document.getElementById('admin-approval-btn').classList.add('hidden');
    }
    // ตรวจสอบสิทธิ์ซ้ำแบบเบื้องหลัง (หากบัญชีถูกระงับหรือเปลี่ยนรหัสจะเด้งออกทันที)
    google.script.run.withSuccessHandler(res => {
      if (res && res.success && (res.role === 'teacher' || res.role === 'admin')) {
        currentUser = res;
        currentUser.password = sess.password;
        if (sbLabel) sbLabel.innerText = (res.name || res.username) + ' • ' + (res.role === 'admin' ? 'Admin' : 'Teacher');
        loadTeacherDashboard();
      } else {
        logout();
      }
    }).withFailureHandler(() => {
      logout();
    }).verifyLogin(sess.username, sess.password);
  }

  function handleTeacherRegister() {
    const fullname = document.getElementById('register-fullname').value.trim();
    const username = document.getElementById('register-username').value.trim();
    const password = document.getElementById('register-password').value;
    const confirmPassword = document.getElementById('register-confirm-password').value;

    if (!fullname || !username || !password || !confirmPassword) {
      return showPopup('ข้อมูลไม่ครบถ้วน', 'กรุณากรอกข้อมูลให้ครบทุกช่อง', 'warning');
    }
    if (password !== confirmPassword) {
      return showPopup('รหัสผ่านไม่ตรงกัน', 'กรุณากรอกรหัสผ่านและยืนยันรหัสผ่านให้ตรงกัน', 'warning');
    }
    if (password.length < 6) {
      return showPopup('รหัสผ่านสั้นเกินไป', 'รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร', 'warning');
    }

    const btn = document.getElementById('btn-teacher-register');
    const originalText = btn.innerText;
    btn.innerText = 'กำลังส่งคำขอ...';
    btn.disabled = true;

    google.script.run
      .withSuccessHandler(res => {
        btn.innerText = originalText;
        btn.disabled = false;
        if (res.success) {
          showPopup('ส่งคำขอสำเร็จ', 'คำขอลงทะเบียนของคุณถูกส่งแล้ว กรุณารอการอนุมัติจากผู้ดูแลระบบ', 'success', () => {
            document.getElementById('register-fullname').value = '';
            document.getElementById('register-username').value = '';
            document.getElementById('register-password').value = '';
            document.getElementById('register-confirm-password').value = '';
            if (typeof resetStudentLoginLookup === 'function') resetStudentLoginLookup();
    const adminBtn = document.getElementById('admin-approval-btn');
    if (adminBtn) adminBtn.classList.add('hidden');
    switchView('login-section');
          });
        } else {
          showPopup('เกิดข้อผิดพลาด', res.message, 'error');
        }
      })
      .withFailureHandler(err => {
        btn.innerText = originalText;
        btn.disabled = false;
        showPopup('ข้อผิดพลาดในการเชื่อมต่อ', err.message, 'error');
      })
      .requestTeacherRegistration(username, password, fullname);
  }

  function logout() {
    exitFullScreen();
    isTakingExam = false;
    clearInterval(countdownInterval);
    document.getElementById('timer-display').classList.add('hidden');
    const progWrap = document.getElementById('exam-top-progress-wrap');
    if (progWrap) progWrap.classList.add('hidden');
    const stuLogoutBtn = document.getElementById('student-header-logout-btn');
    if (stuLogoutBtn) stuLogoutBtn.classList.remove('hidden');
    document.getElementById('quiz-content-container').classList.add('hidden');
    document.getElementById('lesson-selection-container').classList.remove('hidden');
    const nav = document.getElementById('quiz-navigation');
    if (nav) nav.classList.add('hidden');
    try { sessionStorage.removeItem('sys13SRYh_active_session'); } catch (e) {}
    clearQuizCache();
    currentUser = {};
    
    tabSwitchCount = 0;
    fullscreenExitCount = 0;
    rightClickCount = 0;
    copyPasteCount = 0;
    devToolsShortcutCount = 0;

    if (document.getElementById('username')) document.getElementById('username').value = '';
    if (document.getElementById('password')) document.getElementById('password').value = '';
    if (document.getElementById('student-name-input')) document.getElementById('student-name-input').value = '';
    if (document.getElementById('student-id-input')) document.getElementById('student-id-input').value = '';
    if (document.getElementById('student-level-input')) document.getElementById('student-level-input').value = '';
    if (document.getElementById('student-room-input')) document.getElementById('student-room-input').value = '';
    if (document.getElementById('student-number-input')) document.getElementById('student-number-input').value = '';
    if (document.getElementById('register-fullname')) document.getElementById('register-fullname').value = '';
    if (document.getElementById('register-username')) document.getElementById('register-username').value = '';
    if (document.getElementById('register-password')) document.getElementById('register-password').value = '';
    if (document.getElementById('register-confirm-password')) document.getElementById('register-confirm-password').value = '';
    switchView('login-section');
  }

    // ==========================================
  // 2. Teacher Dashboard Stats & Sync
  // ==========================================
  function loadTeacherDashboard() {
    google.script.run.withSuccessHandler(questions => {
      if (questions && questions.error) {
        showPopup('ข้อผิดพลาดด้านสิทธิ์', questions.error, 'error');
        return;
      }
      allQuestions = questions || [];
      document.getElementById('stat-total-q').innerText = questions ? questions.length : 0;
      
      if (questions && questions.length > 0) {
        updateLessonDropdown('new', document.getElementById('new-grade-level').value);
      }
    }).getQuestions(currentUser.username, currentUser.password);
    
    google.script.run.withSuccessHandler(scores => {
      if (scores && scores.error) return;
      const validScores = (scores || []).filter(s => s && s.score !== '' && s.score !== null && !isNaN(parseFloat(s.score)));
      if (validScores.length > 0) {
         const uniqueStudents = new Set(validScores.map(s => s.username)).size;
         document.getElementById('stat-total-students').innerText = uniqueStudents;

         const totalScore = validScores.reduce((sum, s) => sum + parseFloat(s.score || 0), 0);
         document.getElementById('stat-avg-score').innerText = (totalScore / validScores.length).toFixed(1);
      } else {
         document.getElementById('stat-total-students').innerText = '0';
         document.getElementById('stat-avg-score').innerText = '0';
      }
    }).getScores(currentUser.username, currentUser.password);
  }

  function syncTeacherDashboard(btn) {
    const syncIcon = document.getElementById('sync-icon');
    if (syncIcon) {
      syncIcon.classList.add('animate-spin');
    }
    btn.disabled = true;
    clearQuizCache();

    // ล้างแคชเซิร์ฟเวอร์ก่อนดึงข้อมูลใหม่ เพื่อให้การแก้ไขใน Google Sheet โดยตรงแสดงผลทันที
    google.script.run.withSuccessHandler(() => {
      google.script.run.withSuccessHandler(questions => {
      if (questions && questions.error) {
        showPopup('ข้อผิดพลาด', questions.error, 'error');
        stopSync();
        return;
      }
      allQuestions = questions || [];
      document.getElementById('stat-total-q').innerText = questions ? questions.length : 0;
      
      if (questions && questions.length > 0) {
        updateLessonDropdown('new', document.getElementById('new-grade-level').value);
      }
      
      google.script.run.withSuccessHandler(scores => {
        stopSync();
        if (scores && scores.error) return;
        const validScores = (scores || []).filter(s => s && s.score !== '' && s.score !== null && !isNaN(parseFloat(s.score)));
        if (validScores.length > 0) {
          const uniqueStudents = new Set(validScores.map(s => s.username)).size;
          document.getElementById('stat-total-students').innerText = uniqueStudents;
          const totalScore = validScores.reduce((sum, s) => sum + parseFloat(s.score || 0), 0);
          document.getElementById('stat-avg-score').innerText = (totalScore / validScores.length).toFixed(1);
        } else {
          document.getElementById('stat-total-students').innerText = '0';
          document.getElementById('stat-avg-score').innerText = '0';
        }
        showPopup('ซิงค์สำเร็จ', 'ล้างแคชและดึงข้อมูลล่าสุดจาก Google Sheets เรียบร้อยแล้ว', 'success');
      }).getScores(currentUser.username, currentUser.password);
    }).withFailureHandler(err => {
      stopSync();
      handleServerError(err);
    }).getQuestions(currentUser.username, currentUser.password);
    }).withFailureHandler(err => {
      stopSync();
      handleServerError(err);
    }).forceClearServerCache(currentUser.username, currentUser.password);

    function stopSync() {
      btn.disabled = false;
      if (syncIcon) {
        syncIcon.classList.remove('animate-spin');
      }
    }
  }

  

  function isRunningOnGasHost_() {
    const h = String(window.location.hostname || '').toLowerCase();
    return h.includes('script.google.com') || h.includes('googleusercontent.com');
  }

  function openDashboardNewTab() {
    if (!isRunningOnGasHost_()) {
      window.open('./Dashboard.html', '_blank');
      return;
    }
    if (WEB_APP_URL && WEB_APP_URL.trim() !== '') {
      window.open(WEB_APP_URL + '?page=dashboard', '_blank');
    } else {
      const currentUrl = window.location.href.split('?')[0];
      window.open(currentUrl + '?page=dashboard', '_blank');
    }
  }

  // ==========================================
  // 3. Question Bank CRUD & Search
  // ==========================================
  function setQuestionType(prefix, type) {
    const types = ['choice4', 'choice5', 'truefalse', 'fill_in'];
    types.forEach(t => {
      const btn = document.getElementById(`type-btn-${prefix}-${t}`);
      if (btn) {
        if (t === type) {
          btn.className = `qtype-btn active py-2 px-2.5 rounded-xl transition-all text-center bg-white ${prefix === 'new' ? 'text-purple-700 border border-purple-200' : 'text-amber-700 border border-amber-200'} shadow-sm`;
        } else {
          btn.className = `qtype-btn py-2 px-2.5 rounded-xl transition-all text-center text-gray-600 hover:${prefix === 'new' ? 'text-purple-600' : 'text-amber-600'}`;
        }
      }
    });

    const hiddenType = document.getElementById(`${prefix}-type`);
    if (hiddenType) hiddenType.value = type;

    const choicesContainer = document.getElementById(`${prefix}-choices-container`);
    const choiceEContainer = document.getElementById(`${prefix}-choiceE-container`);
    const ansDropdown = document.getElementById(`${prefix}-ans`);
    const optE = document.getElementById(`${prefix}-ans-opt-e`);
    const trueFalseContainer = document.getElementById(`${prefix}-truefalse-container`);
    const fillinContainer = document.getElementById(`${prefix}-fillin-container`);

    if (type === 'choice4') {
      if (choicesContainer) choicesContainer.classList.remove('hidden');
      if (choiceEContainer) choiceEContainer.classList.add('hidden');
      if (optE) optE.classList.add('hidden');
      if (ansDropdown) {
        ansDropdown.parentElement.classList.remove('hidden');
        ansDropdown.classList.remove('hidden');
      }
      if (trueFalseContainer) trueFalseContainer.classList.add('hidden');
      if (fillinContainer) fillinContainer.classList.add('hidden');
    } else if (type === 'choice5') {
      if (choicesContainer) choicesContainer.classList.remove('hidden');
      if (choiceEContainer) choiceEContainer.classList.remove('hidden');
      if (optE) optE.classList.remove('hidden');
      if (ansDropdown) {
        ansDropdown.parentElement.classList.remove('hidden');
        ansDropdown.classList.remove('hidden');
      }
      if (trueFalseContainer) trueFalseContainer.classList.add('hidden');
      if (fillinContainer) fillinContainer.classList.add('hidden');
    } else if (type === 'truefalse') {
      if (choicesContainer) choicesContainer.classList.add('hidden');
      if (ansDropdown) ansDropdown.classList.add('hidden');
      if (trueFalseContainer) trueFalseContainer.classList.remove('hidden');
      if (fillinContainer) fillinContainer.classList.add('hidden');
    } else if (type === 'fill_in') {
      if (choicesContainer) choicesContainer.classList.add('hidden');
      if (ansDropdown) ansDropdown.classList.add('hidden');
      if (trueFalseContainer) trueFalseContainer.classList.add('hidden');
      if (fillinContainer) fillinContainer.classList.remove('hidden');
    }
  }

  function toggleChoiceImageBox(prefix, key) {
    const box = document.getElementById(`${prefix}-choice${key}-box`);
    if (box) {
      box.classList.toggle('hidden');
    }
  }

  function convertDriveUrl(url) {
    if (!url || typeof url !== 'string') return '';
    const trimmed = url.trim();
    const match1 = trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (match1 && match1[1]) return 'https://lh3.googleusercontent.com/d/' + match1[1];
    const match2 = trimmed.match(/id=([a-zA-Z0-9_-]+)/);
    if (match2 && match2[1]) return 'https://lh3.googleusercontent.com/d/' + match2[1];
    return trimmed;
  }

  function previewChoiceImage(prefix, key) {
    const fileInput = document.getElementById(`${prefix}-choice${key}-file`);
    const urlInput = document.getElementById(`${prefix}-choice${key}-url`);
    const previewContainer = document.getElementById(`${prefix}-choice${key}-preview-container`);
    const previewImg = document.getElementById(`${prefix}-choice${key}-preview`);
    
    if (fileInput && fileInput.files && fileInput.files[0]) {
      const reader = new FileReader();
      reader.onload = function(e) {
        if (previewImg) previewImg.src = e.target.result;
        if (previewContainer) previewContainer.classList.remove('hidden');
      };
      reader.readAsDataURL(fileInput.files[0]);
    } else if (urlInput && urlInput.value.trim() !== '') {
      const converted = convertDriveUrl(urlInput.value.trim());
      urlInput.value = converted;
      if (previewImg) previewImg.src = converted;
      if (previewContainer) previewContainer.classList.remove('hidden');
    } else {
      if (previewContainer) previewContainer.classList.add('hidden');
      if (previewImg) previewImg.src = '';
    }
  }

  let selectedTF = { new: 'TRUE', edit: 'TRUE' };
  function selectTFAnswer(prefix, val) {
    selectedTF[prefix] = val;
    const btnT = document.getElementById(`${prefix}-tf-btn-T`);
    const btnF = document.getElementById(`${prefix}-tf-btn-F`);
    if (val === 'TRUE') {
      if (btnT) {
        btnT.className = 'py-3 px-4 rounded-xl border-2 border-emerald-500 bg-white text-emerald-700 font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-sm ring-2 ring-emerald-200';
      }
      if (btnF) {
        btnF.className = 'py-3 px-4 rounded-xl border-2 border-gray-200 bg-white text-gray-600 font-bold text-sm sm:text-base flex items-center justify-center gap-2 hover:bg-rose-50 transition-all opacity-60';
      }
    } else {
      if (btnT) {
        btnT.className = 'py-3 px-4 rounded-xl border-2 border-gray-200 bg-white text-gray-600 font-bold text-sm sm:text-base flex items-center justify-center gap-2 hover:bg-emerald-50 transition-all opacity-60';
      }
      if (btnF) {
        btnF.className = 'py-3 px-4 rounded-xl border-2 border-rose-500 bg-white text-rose-700 font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-sm ring-2 ring-rose-200';
      }
    }
  }

  // Helper สำหรับย่อขนาดและบีบอัดรูปภาพฝั่งเบราว์เซอร์ก่อนอัปโหลด
  function compressImageFile(file, maxWidth, maxHeight, quality, callback) {
    if (!file || !file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = function(e) { callback(e.target.result); };
      reader.readAsDataURL(file);
      return;
    }

    const reader = new FileReader();
    reader.onload = function(e) {
      const img = new Image();
      img.onload = function() {
        let width = img.width;
        let height = img.height;
        const maxW = maxWidth || 1200;
        const maxH = maxHeight || 1200;

        if (width > maxW || height > maxH) {
          if (width / height > maxW / maxH) {
            height = Math.round((height * maxW) / width);
            width = maxW;
          } else {
            width = Math.round((width * maxH) / height);
            height = maxH;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        // บีบอัดเป็น JPEG ขนาดเล็ก (~80KB - 150KB) เพื่อให้ส่งผ่าน google.script.run ได้อย่างเสถียร
        const compressedDataUrl = canvas.toDataURL('image/jpeg', quality || 0.82);
        callback(compressedDataUrl);
      };
      img.onerror = function() {
        callback(e.target.result);
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  function isGradeMatch(g1, g2) {
    if (!g1 || !g2) return false;
    const s1 = String(g1).trim().toLowerCase();
    const s2 = String(g2).trim().toLowerCase();
    if (s1 === s2) return true;
    const num1 = s1.replace(/[^0-9]/g, '');
    const num2 = s2.replace(/[^0-9]/g, '');
    return (num1 !== '' && num2 !== '' && num1 === num2);
  }

  // ระบบดรอปดาวน์เลือกบทเรียนที่กรองตามระดับชั้นอัตโนมัติ
  function updateLessonDropdown(prefix, selectedGrade, currentLesson) {
    const selectEl = document.getElementById(`${prefix}-lesson-select`);
    if (!selectEl) return;
    
    let lessons = [];
    if (allQuestions && allQuestions.length > 0) {
      if (selectedGrade && selectedGrade.trim() !== '') {
        const filteredQ = allQuestions.filter(q => isGradeMatch(q.gradeLevel, selectedGrade));
        lessons = [...new Set(filteredQ.map(q => q.lesson).filter(Boolean))].sort();
      } else {
        lessons = [...new Set(allQuestions.map(q => q.lesson).filter(Boolean))].sort();
      }
    }
    
    let optionsHtml = '';
    if (selectedGrade && selectedGrade.trim() !== '') {
      optionsHtml = `<option value="">-- เลือกบทเรียน (${escapeHTML(selectedGrade)}) --</option>`;
    } else {
      optionsHtml = '<option value="">-- เลือกบทเรียน (ทุกระดับชั้น) --</option>';
    }

    lessons.forEach(l => {
      optionsHtml += `<option value="${escapeHTML(l)}">${escapeHTML(l)}</option>`;
    });
    optionsHtml += '<option value="__NEW__">➕ พิมพ์เพิ่มบทเรียนใหม่...</option>';
    selectEl.innerHTML = optionsHtml;
    
    const customBox = document.getElementById(`${prefix}-custom-lesson-box`);
    const customInput = document.getElementById(`${prefix}-custom-lesson`);
    
    if (currentLesson && currentLesson.trim() !== '') {
      if (lessons.includes(currentLesson)) {
        selectEl.value = currentLesson;
        if (customBox) customBox.classList.add('hidden');
        if (customInput) customInput.value = '';
      } else {
        selectEl.value = '__NEW__';
        if (customBox) customBox.classList.remove('hidden');
        if (customInput) customInput.value = currentLesson;
      }
    } else {
      selectEl.value = '';
      if (customBox) customBox.classList.add('hidden');
      if (customInput) customInput.value = '';
    }
  }

  function onGradeLevelChange(prefix) {
    const grade = document.getElementById(`${prefix}-grade-level`).value;
    updateLessonDropdown(prefix, grade);
  }

  function handleLessonSelectChange(prefix) {
    const selectEl = document.getElementById(`${prefix}-lesson-select`);
    const customBox = document.getElementById(`${prefix}-custom-lesson-box`);
    const customInput = document.getElementById(`${prefix}-custom-lesson`);
    
    if (selectEl.value === '__NEW__') {
      if (customBox) customBox.classList.remove('hidden');
      if (customInput) {
        customInput.focus();
      }
    } else {
      if (customBox) customBox.classList.add('hidden');
      if (customInput) customInput.value = '';
    }
  }

  function cancelCustomLesson(prefix) {
    const selectEl = document.getElementById(`${prefix}-lesson-select`);
    const customBox = document.getElementById(`${prefix}-custom-lesson-box`);
    const customInput = document.getElementById(`${prefix}-custom-lesson`);
    if (customInput) customInput.value = '';
    if (customBox) customBox.classList.add('hidden');
    if (selectEl) selectEl.value = '';
  }

  function getSelectedLesson(prefix) {
    const selectEl = document.getElementById(`${prefix}-lesson-select`);
    const customBox = document.getElementById(`${prefix}-custom-lesson-box`);
    const customInput = document.getElementById(`${prefix}-custom-lesson`);
    
    if (selectEl && selectEl.value === '__NEW__') {
      return customInput ? customInput.value.trim() : '';
    }
    return selectEl ? selectEl.value.trim() : '';
  }

  function uploadFormImages(prefix, onDone, onProgress) {
    const uploadTasks = [];
    
    // 1. Question prompt image
    const mainFileInput = document.getElementById(`${prefix}-image-file`);
    if (mainFileInput && mainFileInput.files && mainFileInput.files[0]) {
      uploadTasks.push({ field: 'imageUrl', file: mainFileInput.files[0] });
    }

    // 2. Choice A-E images
    const keys = ['A', 'B', 'C', 'D', 'E'];
    keys.forEach(k => {
      const cFileInput = document.getElementById(`${prefix}-choice${k}-file`);
      if (cFileInput && cFileInput.files && cFileInput.files[0]) {
        uploadTasks.push({ field: `choice${k}_img`, file: cFileInput.files[0] });
      }
    });

    if (uploadTasks.length === 0) {
      return onDone({});
    }

    const uploadedUrls = {};

    const processNext = (taskIndex) => {
      if (taskIndex >= uploadTasks.length) {
        return onDone(uploadedUrls);
      }

      const task = uploadTasks[taskIndex];
      if (onProgress) onProgress(`กำลังบีบอัดและอัปโหลดรูปภาพ (${taskIndex + 1}/${uploadTasks.length})...`);
      
      compressImageFile(task.file, 1200, 1200, 0.82, function(base64Data) {
        google.script.run
          .withSuccessHandler(res => {
            if (res && res.success) {
              uploadedUrls[task.field] = res.url;
              processNext(taskIndex + 1);
            } else {
              showPopup('เกิดข้อผิดพลาดในการอัปโหลดรูป', (res && res.error) || 'ไม่สามารถอัปโหลดรูปภาพได้', 'error');
              onDone(null);
            }
          })
          .withFailureHandler(err => {
            showPopup('สิทธิ์เข้าถึงล้มเหลว', 
              'เกิดข้อผิดพลาดในการอัปโหลดรูปภาพ: ' + (err.message || 'Failed to fetch') + 
              '<br><br><b>💡 คำแนะนำ:</b> หากเพิ่งใช้งานระบบอัปโหลดเป็นครั้งแรก ครูต้องเปิดหน้าต่าง Google Apps Script แล้วกดยอมรับสิทธิ์ (Authorize) เข้าถึง Google Drive ก่อนครับ หรือสามารถใช้วิธีวางลิงก์รูป (URL) แทนได้ทันที', 
              'error');
            onDone(null);
          })
          .uploadImageToDrive(currentUser.username, currentUser.password, base64Data, task.file.name);
      });
    };

    processNext(0);
  }

  function saveNewQuestion() {
    const qType = document.getElementById('new-type').value || 'choice4';
    const gradeLevel = document.getElementById('new-grade-level').value;
    const lesson = getSelectedLesson('new');
    const question = document.getElementById('new-q').value;
    const a = document.getElementById('new-a').value;
    const b = document.getElementById('new-b').value;
    const c = document.getElementById('new-c').value;
    const d = document.getElementById('new-d').value;
    const e = document.getElementById('new-e').value;
    
    let answer = '';
    if (qType === 'choice4' || qType === 'choice5') {
      answer = document.getElementById('new-ans').value;
    } else if (qType === 'truefalse') {
      answer = selectedTF.new;
    } else if (qType === 'fill_in') {
      answer = document.getElementById('new-fillin-ans').value.trim();
    }

    const imageUrl = document.getElementById('new-image-url').value.trim();
    const choiceA_img = document.getElementById('new-choiceA-url').value.trim();
    const choiceB_img = document.getElementById('new-choiceB-url').value.trim();
    const choiceC_img = document.getElementById('new-choiceC-url').value.trim();
    const choiceD_img = document.getElementById('new-choiceD-url').value.trim();
    const choiceE_img = document.getElementById('new-choiceE-url').value.trim();
    
    if (!gradeLevel || !lesson || !question || !answer) {
      return showPopup('ข้อมูลไม่ครบถ้วน', 'กรุณาเลือกระดับชั้น กรอกบทเรียน โจทย์ และกำหนดเฉลยคำตอบให้ครบถ้วน', 'error');
    }

    if (qType === 'choice4' && (!a || !b || !c || !d)) {
      return showPopup('ข้อมูลไม่ครบถ้วน', 'กรุณากรอกตัวเลือก A, B, C, D ให้ครบถ้วน', 'error');
    }
    if (qType === 'choice5' && (!a || !b || !c || !d || !e)) {
      return showPopup('ข้อมูลไม่ครบถ้วน', 'กรุณากรอกตัวเลือก A, B, C, D, E ให้ครบถ้วน', 'error');
    }

    const systemSheets = ['users', 'questions', 'lessons', 'settings', 'infractionlogs', 'registrationrequests'];
    if (systemSheets.indexOf(lesson.trim().toLowerCase()) !== -1) {
      return showPopup('ชื่อบทเรียนไม่ถูกต้อง', 'ไม่สามารถใช้ชื่อบทเรียนนี้ได้เนื่องจากเป็นคำสงวนของระบบ (' + lesson + ')', 'error');
    }

    const qData = {
      gradeLevel: gradeLevel,
      lesson: lesson,
      type: qType,
      question: question,
      a: a,
      b: b,
      c: c,
      d: d,
      e: e,
      answer: answer,
      imageUrl: imageUrl,
      choiceA_img: choiceA_img,
      choiceB_img: choiceB_img,
      choiceC_img: choiceC_img,
      choiceD_img: choiceD_img,
      choiceE_img: choiceE_img
    };

    const saveBtn = document.querySelector('button[onclick="saveNewQuestion()"]');
    const originalText = saveBtn.innerHTML;
    saveBtn.disabled = true;
    saveBtn.innerText = 'กำลังประมวลผล...';

    const executeSave = (finalQData) => {
      google.script.run
        .withSuccessHandler(msg => {
          saveBtn.disabled = false;
          saveBtn.innerHTML = originalText;
          if (msg && msg.error) {
            showPopup('ข้อผิดพลาดด้านสิทธิ์', msg.error, 'error');
            return;
          }
          showPopup('สำเร็จ', msg, 'success');
          document.getElementById('new-grade-level').value = '';
          cancelCustomLesson('new');
          updateLessonDropdown('new');
          document.getElementById('new-q').value = '';
          ['a','b','c','d','e'].forEach(ch => {
            const el = document.getElementById(`new-${ch}`);
            if (el) el.value = '';
            const urlEl = document.getElementById(`new-choice${ch.toUpperCase()}-url`);
            if (urlEl) urlEl.value = '';
            const fileEl = document.getElementById(`new-choice${ch.toUpperCase()}-file`);
            if (fileEl) fileEl.value = '';
            const prevEl = document.getElementById(`new-choice${ch.toUpperCase()}-preview-container`);
            if (prevEl) prevEl.classList.add('hidden');
          });
          document.getElementById('new-ans').value = '';
          document.getElementById('new-fillin-ans').value = '';
          document.getElementById('new-image-url').value = '';
          document.getElementById('new-image-file').value = '';
          document.getElementById('new-image-preview-container').classList.add('hidden');
          setQuestionType('new', 'choice4');
          loadTeacherDashboard();
        })
        .withFailureHandler(err => {
          saveBtn.disabled = false;
          saveBtn.innerHTML = originalText;
          showPopup('เกิดข้อผิดพลาด', err.message || 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์เพื่อบันทึกข้อสอบได้', 'error');
        })
        .addQuestion(currentUser.username, currentUser.password, finalQData);
    };

    uploadFormImages('new', uploadedUrls => {
      if (uploadedUrls === null) {
        saveBtn.disabled = false;
        saveBtn.innerHTML = originalText;
        return;
      }
      if (uploadedUrls.imageUrl) qData.imageUrl = uploadedUrls.imageUrl;
      if (uploadedUrls.choiceA_img) qData.choiceA_img = uploadedUrls.choiceA_img;
      if (uploadedUrls.choiceB_img) qData.choiceB_img = uploadedUrls.choiceB_img;
      if (uploadedUrls.choiceC_img) qData.choiceC_img = uploadedUrls.choiceC_img;
      if (uploadedUrls.choiceD_img) qData.choiceD_img = uploadedUrls.choiceD_img;
      if (uploadedUrls.choiceE_img) qData.choiceE_img = uploadedUrls.choiceE_img;
      executeSave(qData);
    }, progressMsg => {
      saveBtn.innerText = progressMsg;
    });
  }

  function openQuestionBank() {
    const modal = document.getElementById('question-bank-modal');
    const content = document.getElementById('question-bank-content');
    const list = document.getElementById('question-bank-list');
    
    list.innerHTML = `
      <div class="flex justify-center items-center py-10">
        <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span class="ml-3 text-gray-500">กำลังโหลดข้อสอบ...</span>
      </div>
    `;
    
    modal.classList.remove('hidden');
    setTimeout(() => {
      modal.classList.add('opacity-100');
      content.classList.remove('scale-95', 'opacity-0');
      content.classList.add('scale-100', 'opacity-100');
    }, 10);

    google.script.run.withSuccessHandler(questions => {
      if (questions && questions.error) {
        list.innerHTML = `<p class="text-center text-red-500 py-10">${questions.error}</p>`;
        return;
      }
      allQuestions = questions || [];
      
      const lessonFilter = document.getElementById('qbank-filter-lesson');
      lessonFilter.innerHTML = '<option value="">บทเรียนทั้งหมด</option>';
      const uniqueLessons = [...new Set(allQuestions.map(q => q.lesson).filter(Boolean))].sort();
      uniqueLessons.forEach(l => {
        const opt = document.createElement('option');
        opt.value = l;
        opt.innerText = l;
        lessonFilter.appendChild(opt);
      });

      document.getElementById('qbank-filter-grade').value = '';
      document.getElementById('qbank-filter-lesson').value = '';
      const typeSel = document.getElementById('qbank-filter-type');
      if (typeSel) typeSel.value = '';
      document.getElementById('qbank-search').value = '';

      qbankSelectedKeys.clear();
      setQuestionBankViewMode('compact', true);
      filterQuestionBankList();
    }).getQuestions(currentUser.username, currentUser.password);
  }

  let qbankViewMode = 'compact';
  let qbankSelectedKeys = new Set();
  let qbankCurrentFiltered = [];

  function getQBankItemKey(q) {
    return String(q.sheetName || 'Questions') + '::' + String(q.row);
  }

  function setQuestionBankViewMode(mode, skipRender) {
    qbankViewMode = (mode === 'detailed') ? 'detailed' : 'compact';
    const compactBtn = document.getElementById('qbank-view-compact-btn');
    const detailBtn = document.getElementById('qbank-view-detail-btn');
    const activeCls = 'px-3 py-1 rounded-lg bg-white text-blue-700 shadow-sm transition-all';
    const inactiveCls = 'px-3 py-1 rounded-lg text-slate-500 hover:text-slate-800 transition-all';
    if (compactBtn) compactBtn.className = (qbankViewMode === 'compact') ? activeCls : inactiveCls;
    if (detailBtn) detailBtn.className = (qbankViewMode === 'detailed') ? activeCls : inactiveCls;
    if (!skipRender) filterQuestionBankList();
  }

  function parseGradeNumbersFromSpec(spec) {
    const raw = String(spec || '').trim();
    if (!raw) return [];
    if (/ทุกระดับ|ทุกชั้น|all/i.test(raw)) return [1, 2, 3, 4, 5, 6];
    const nums = new Set();
    if (/ม\.?\s*ต้น/i.test(raw)) [1, 2, 3].forEach(n => nums.add(n));
    if (/ม\.?\s*ปลาย/i.test(raw)) [4, 5, 6].forEach(n => nums.add(n));
    // รองรับช่วง เช่น ม.1-ม.3 หรือ ม.4–ม.6
    const rangeRe = /ม\.?\s*([1-6])\s*[-–—]\s*ม?\.?\s*([1-6])/g;
    let rm;
    while ((rm = rangeRe.exec(raw)) !== null) {
      const a = Math.min(parseInt(rm[1], 10), parseInt(rm[2], 10));
      const b = Math.max(parseInt(rm[1], 10), parseInt(rm[2], 10));
      for (let g = a; g <= b; g++) nums.add(g);
    }
    // รองรับเลขเดี่ยว เช่น ม.5 หรือ ม.4, ม.5
    const singleRe = /ม\.?\s*([1-6])/g;
    let sm;
    while ((sm = singleRe.exec(raw)) !== null) {
      nums.add(parseInt(sm[1], 10));
    }
    return Array.from(nums);
  }

  function matchesQBankGradeFilter(qGrade, filterVal) {
    if (!filterVal) return true;
    const rawQ = String(qGrade || '').trim();
    if (rawQ === filterVal) return true;
    const qNums = parseGradeNumbersFromSpec(rawQ);
    if (qNums.length === 0) return false;
    if (filterVal === 'ทุกระดับชั้น') return qNums.length === 6;
    if (filterVal === 'ม.ต้น') return [1, 2, 3].some(n => qNums.includes(n));
    if (filterVal === 'ม.ปลาย') return [4, 5, 6].some(n => qNums.includes(n));
    const targetNums = parseGradeNumbersFromSpec(filterVal);
    return targetNums.some(n => qNums.includes(n));
  }

  function updateQBankBulkBar() {
    const bar = document.getElementById('qbank-bulk-bar');
    const countEl = document.getElementById('qbank-selected-count');
    const selectAllCb = document.getElementById('qbank-select-all');
    const count = qbankSelectedKeys.size;
    if (countEl) countEl.innerText = String(count);
    if (bar) bar.classList.toggle('hidden', count === 0);

    if (selectAllCb) {
      if (qbankCurrentFiltered.length === 0) {
        selectAllCb.checked = false;
        selectAllCb.indeterminate = false;
      } else {
        const selectedInFiltered = qbankCurrentFiltered.filter(q => qbankSelectedKeys.has(getQBankItemKey(q))).length;
        selectAllCb.checked = (selectedInFiltered === qbankCurrentFiltered.length);
        selectAllCb.indeterminate = (selectedInFiltered > 0 && selectedInFiltered < qbankCurrentFiltered.length);
      }
    }
  }

  function toggleQBankItemSelect(key, checked) {
    if (checked) qbankSelectedKeys.add(key);
    else qbankSelectedKeys.delete(key);
    updateQBankBulkBar();
  }

  function toggleSelectAllQuestionBank(checked) {
    qbankCurrentFiltered.forEach(q => {
      const key = getQBankItemKey(q);
      if (checked) qbankSelectedKeys.add(key);
      else qbankSelectedKeys.delete(key);
    });
    document.querySelectorAll('.qbank-item-cb').forEach(cb => {
      cb.checked = checked;
    });
    updateQBankBulkBar();
  }

  function clearQuestionBankSelection() {
    qbankSelectedKeys.clear();
    document.querySelectorAll('.qbank-item-cb').forEach(cb => { cb.checked = false; });
    updateQBankBulkBar();
  }

  function getSelectedQBankItemsPayload() {
    const items = [];
    allQuestions.forEach(q => {
      if (qbankSelectedKeys.has(getQBankItemKey(q))) {
        items.push({ row: q.row, sheetName: q.sheetName || 'Questions' });
      }
    });
    return items;
  }

  function reloadQuestionBankKeepingFilters() {
    const prevGrade = document.getElementById('qbank-filter-grade')?.value || '';
    const prevLesson = document.getElementById('qbank-filter-lesson')?.value || '';
    const prevType = document.getElementById('qbank-filter-type')?.value || '';
    const prevSearch = document.getElementById('qbank-search')?.value || '';

    google.script.run.withSuccessHandler(questions => {
      if (questions && questions.error) return;
      allQuestions = questions || [];
      qbankSelectedKeys.clear();

      const lessonFilter = document.getElementById('qbank-filter-lesson');
      if (lessonFilter) {
        lessonFilter.innerHTML = '<option value="">บทเรียนทั้งหมด</option>';
        const uniqueLessons = [...new Set(allQuestions.map(q => q.lesson).filter(Boolean))].sort();
        uniqueLessons.forEach(l => {
          const opt = document.createElement('option');
          opt.value = l;
          opt.innerText = l;
          lessonFilter.appendChild(opt);
        });
        if (uniqueLessons.includes(prevLesson)) lessonFilter.value = prevLesson;
      }
      if (document.getElementById('qbank-filter-grade')) document.getElementById('qbank-filter-grade').value = prevGrade;
      if (document.getElementById('qbank-filter-type')) document.getElementById('qbank-filter-type').value = prevType;
      if (document.getElementById('qbank-search')) document.getElementById('qbank-search').value = prevSearch;

      filterQuestionBankList();
      if (typeof loadTeacherDashboard === 'function') loadTeacherDashboard();
    }).getQuestions(currentUser.username, currentUser.password);
  }

  function duplicateQuestionByIndex(origIndex, btnEl) {
    const q = allQuestions[origIndex];
    if (!q) return;
    const origHtml = btnEl ? btnEl.innerHTML : '';
    if (btnEl) {
      btnEl.disabled = true;
      btnEl.innerHTML = '⏳...';
    }
    google.script.run.withSuccessHandler(res => {
      if (btnEl) {
        btnEl.disabled = false;
        btnEl.innerHTML = origHtml;
      }
      if (res && res.success) {
        reloadQuestionBankKeepingFilters();
      } else {
        showPopup('ทำสำเนาไม่สำเร็จ', (res && res.message) ? res.message : 'เกิดข้อผิดพลาด', 'error');
      }
    }).withFailureHandler(err => {
      if (btnEl) {
        btnEl.disabled = false;
        btnEl.innerHTML = origHtml;
      }
      showPopup('ข้อผิดพลาด', (err && err.message) ? err.message : 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้', 'error');
    }).duplicateQuestion(currentUser.username, currentUser.password, q.row, q.sheetName || 'Questions');
  }

  function confirmBulkDeleteQuestions() {
    const items = getSelectedQBankItemsPayload();
    if (items.length === 0) return;

    showConfirm(
      'ยืนยันการลบข้อสอบหลายข้อ',
      `คุณต้องการลบข้อสอบที่เลือกทั้งหมด ${items.length} ข้อ ออกจากคลังถาวรใช่หรือไม่?\n\nการลบนี้ไม่สามารถย้อนกลับได้`,
      () => {
        showPopup('กำลังลบข้อสอบ...', `กำลังลบข้อสอบจำนวน ${items.length} ข้อ โปรดรอสักครู่`, 'info');
        google.script.run.withSuccessHandler(res => {
          if (res && res.success) {
            showPopup('ลบสำเร็จ', res.message, 'success', () => {
              reloadQuestionBankKeepingFilters();
            });
          } else {
            showPopup('ลบไม่สำเร็จ', (res && res.message) ? res.message : 'เกิดข้อผิดพลาดในการลบข้อสอบ', 'error');
          }
        }).withFailureHandler(err => {
          showPopup('ข้อผิดพลาด', (err && err.message) ? err.message : 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้', 'error');
        }).bulkDeleteQuestions(currentUser.username, currentUser.password, items);
      },
      null,
      `ลบ ${items.length} ข้อ`,
      'ยกเลิก',
      'danger'
    );
  }

  function openQBankMoveCopyModal() {
    const items = getSelectedQBankItemsPayload();
    if (items.length === 0) return;
    document.getElementById('mc-selected-count').innerText = String(items.length);
    setQBankMoveCopyMode('copy');
    document.getElementById('mc-target-grade').value = '';

    const sel = document.getElementById('mc-target-lesson-select');
    const customInput = document.getElementById('mc-target-lesson-custom');
    const uniqueLessons = [...new Set(allQuestions.map(q => q.lesson).filter(Boolean))].sort();
    sel.innerHTML = '<option value="">-- เลือกบทเรียนปลายทาง --</option>' +
      uniqueLessons.map(l => `<option value="${escapeHTML(l)}">${escapeHTML(l)}</option>`).join('') +
      '<option value="__NEW__">➕ พิมพ์ชื่อบทเรียน / ชุดข้อสอบใหม่...</option>';
    customInput.value = '';
    customInput.classList.add('hidden');

    const modal = document.getElementById('qbank-move-copy-modal');
    const content = document.getElementById('qbank-move-copy-content');
    modal.classList.remove('hidden');
    setTimeout(() => {
      modal.classList.add('opacity-100');
      content.classList.remove('scale-95', 'opacity-0');
      content.classList.add('scale-100', 'opacity-100');
    }, 10);
  }

  function closeQBankMoveCopyModal() {
    const modal = document.getElementById('qbank-move-copy-modal');
    const content = document.getElementById('qbank-move-copy-content');
    modal.classList.remove('opacity-100');
    content.classList.remove('scale-100', 'opacity-100');
    content.classList.add('scale-95', 'opacity-0');
    setTimeout(() => modal.classList.add('hidden'), 250);
  }

  function setQBankMoveCopyMode(mode) {
    const val = (mode === 'move') ? 'move' : 'copy';
    document.getElementById('mc-mode-value').value = val;
    const copyBtn = document.getElementById('mc-mode-copy-btn');
    const moveBtn = document.getElementById('mc-mode-move-btn');
    const submitBtn = document.getElementById('mc-submit-btn');
    const activeCls = 'py-2 px-3 rounded-xl bg-white text-indigo-700 shadow-sm transition-all';
    const inactiveCls = 'py-2 px-3 rounded-xl text-slate-500 hover:text-slate-800 transition-all';
    if (copyBtn) copyBtn.className = (val === 'copy') ? activeCls : inactiveCls;
    if (moveBtn) moveBtn.className = (val === 'move') ? 'py-2 px-3 rounded-xl bg-white text-amber-700 shadow-sm transition-all' : inactiveCls;
    if (submitBtn) submitBtn.innerText = (val === 'move') ? 'ยืนยันย้ายข้อสอบ' : 'ยืนยันคัดลอกข้อสอบ';
  }

  function onMoveCopyLessonSelectChange() {
    const sel = document.getElementById('mc-target-lesson-select');
    const customInput = document.getElementById('mc-target-lesson-custom');
    if (sel.value === '__NEW__') {
      customInput.classList.remove('hidden');
      customInput.focus();
    } else {
      customInput.classList.add('hidden');
    }
  }

  function submitQBankMoveCopy() {
    const items = getSelectedQBankItemsPayload();
    if (items.length === 0) return;

    const mode = document.getElementById('mc-mode-value').value || 'copy';
    const targetGrade = document.getElementById('mc-target-grade').value || '';
    const selLesson = document.getElementById('mc-target-lesson-select').value;
    const targetLesson = (selLesson === '__NEW__')
      ? document.getElementById('mc-target-lesson-custom').value.trim()
      : selLesson.trim();

    if (!targetLesson) {
      return showPopup('กรุณาระบุบทเรียนปลายทาง', 'กรุณาเลือกบทเรียนที่มีอยู่ หรือพิมพ์ชื่อบทเรียนใหม่', 'warning');
    }

    const btn = document.getElementById('mc-submit-btn');
    const origText = btn.innerText;
    btn.disabled = true;
    btn.innerText = '⏳ กำลังดำเนินการ...';

    google.script.run.withSuccessHandler(res => {
      btn.disabled = false;
      btn.innerText = origText;
      if (res && res.success) {
        closeQBankMoveCopyModal();
        showPopup('ดำเนินการสำเร็จ', res.message, 'success', () => {
          reloadQuestionBankKeepingFilters();
        });
      } else {
        showPopup('ไม่สำเร็จ', (res && res.message) ? res.message : 'เกิดข้อผิดพลาดในการดำเนินการ', 'error');
      }
    }).withFailureHandler(err => {
      btn.disabled = false;
      btn.innerText = origText;
      showPopup('ข้อผิดพลาด', (err && err.message) ? err.message : 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้', 'error');
    }).bulkMoveOrCopyQuestions(currentUser.username, currentUser.password, items, targetGrade, targetLesson, mode);
  }

  function filterQuestionBankList() {
    const gradeFilter = document.getElementById('qbank-filter-grade').value;
    const lessonFilter = document.getElementById('qbank-filter-lesson').value;
    const typeFilter = document.getElementById('qbank-filter-type') ? document.getElementById('qbank-filter-type').value : '';
    const searchQuery = document.getElementById('qbank-search').value.toLowerCase().trim();
    const list = document.getElementById('question-bank-list');

    const filtered = allQuestions.filter(q => {
      const qType = q.type || 'choice4';
      const matchesGrade = matchesQBankGradeFilter(q.gradeLevel, gradeFilter);
      const matchesLesson = !lessonFilter || String(q.lesson).trim() === lessonFilter;
      const matchesType = !typeFilter || qType === typeFilter;
      const matchesSearch = !searchQuery || String(q.question).toLowerCase().includes(searchQuery) ||
                            String(q.answer || '').toLowerCase().includes(searchQuery) ||
                            String(q.choices ? q.choices.A : '').toLowerCase().includes(searchQuery) ||
                            String(q.choices ? q.choices.B : '').toLowerCase().includes(searchQuery) ||
                            String(q.choices ? q.choices.C : '').toLowerCase().includes(searchQuery) ||
                            String(q.choices ? q.choices.D : '').toLowerCase().includes(searchQuery) ||
                            String(q.choices ? q.choices.E : '').toLowerCase().includes(searchQuery);
      return matchesGrade && matchesLesson && matchesType && matchesSearch;
    });

    qbankCurrentFiltered = filtered;

    // อัปเดตแถบสรุปจำนวนข้อแยกตามประเภท
    const summaryEl = document.getElementById('qbank-summary-counts');
    if (summaryEl) {
      let cChoice = 0, cTf = 0, cFill = 0;
      filtered.forEach(q => {
        const t = q.type || 'choice4';
        if (t === 'truefalse') cTf++;
        else if (t === 'fill_in') cFill++;
        else cChoice++;
      });
      summaryEl.innerHTML = `
        <span class="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 border border-slate-200">ทั้งหมด ${filtered.length} ข้อ</span>
        ${cChoice > 0 ? `<span class="px-2 py-0.5 rounded-lg bg-blue-50 text-blue-700 border border-blue-200">ปรนัย ${cChoice}</span>` : ''}
        ${cTf > 0 ? `<span class="px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">ถูก/ผิด ${cTf}</span>` : ''}
        ${cFill > 0 ? `<span class="px-2 py-0.5 rounded-lg bg-cyan-50 text-cyan-700 border border-cyan-200">เติมคำ ${cFill}</span>` : ''}
      `;
    }

    updateQBankBulkBar();

    if (filtered.length === 0) {
      list.innerHTML = '<div class="text-center py-14 text-gray-400 font-medium">ไม่พบข้อสอบที่ตรงกับการกรอง/ค้นหาของคุณ</div>';
      return;
    }

    let html = '';
    filtered.forEach((q, displayIdx) => {
      const origIndex = allQuestions.indexOf(q);
      const itemKey = getQBankItemKey(q);
      const isChecked = qbankSelectedKeys.has(itemKey);
      const gradeBadge = q.gradeLevel ? `<span class="text-[10px] bg-amber-50 text-amber-700 border border-amber-200 px-1.5 py-0.5 rounded-md font-bold">${escapeHTML(q.gradeLevel)}</span>` : '';
      const lessonBadge = q.lesson ? `<span class="text-[10px] bg-indigo-50 text-indigo-700 border border-indigo-200 px-1.5 py-0.5 rounded-md font-bold max-w-[180px] truncate inline-block align-bottom" title="${escapeHTML(q.lesson)}">${escapeHTML(q.lesson)}</span>` : '';
      
      const qType = q.type || 'choice4';
      let typeBadge = '';
      if (qType === 'choice4') {
        typeBadge = '<span class="text-[10px] bg-blue-50 text-blue-700 border border-blue-200 px-1.5 py-0.5 rounded-md font-bold">4 ตัวเลือก</span>';
      } else if (qType === 'choice5') {
        typeBadge = '<span class="text-[10px] bg-purple-50 text-purple-700 border border-purple-200 px-1.5 py-0.5 rounded-md font-bold">5 ตัวเลือก</span>';
      } else if (qType === 'truefalse') {
        typeBadge = '<span class="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-1.5 py-0.5 rounded-md font-bold">ถูก / ผิด</span>';
      } else if (qType === 'fill_in') {
        typeBadge = '<span class="text-[10px] bg-cyan-50 text-cyan-700 border border-cyan-200 px-1.5 py-0.5 rounded-md font-bold">เติมคำตอบ</span>';
      }

      const actionButtons = `
        <button type="button" onclick="duplicateQuestionByIndex(${origIndex}, this)" class="text-indigo-600 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200/70 px-2 py-1 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1" title="ทำสำเนาข้อสอบข้อนี้">
          <span>📋</span><span class="hidden sm:inline">สำเนา</span>
        </button>
        <button type="button" onclick="openEditQuestion(${origIndex})" class="text-amber-600 bg-amber-50 hover:bg-amber-100 border border-amber-200/70 px-2 py-1 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1" title="แก้ไขข้อสอบ">
          <span>✏️</span><span class="hidden sm:inline">แก้ไข</span>
        </button>
        <button type="button" onclick="deleteQuestion(${origIndex})" class="text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200/70 px-2 py-1 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1" title="ลบข้อสอบ">
          <span>🗑️</span><span class="hidden sm:inline">ลบ</span>
        </button>
      `;

      // มุมมองกระชับ (Compact View)
      if (qbankViewMode === 'compact') {
        let shortAns = escapeHTML(q.answer || '-');
        if (qType === 'truefalse') {
          const isT = (String(q.answer).toUpperCase() === 'TRUE' || q.answer === 'T' || q.answer === 'ถูก' || q.answer === 'ใช่');
          shortAns = isT ? 'ถูก (TRUE)' : 'ผิด (FALSE)';
        }
        const hasImgIcon = (q.imageUrl && q.imageUrl !== '') ? '<span class="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded-md font-semibold">🖼️ รูป</span>' : '';

        html += `
          <div class="bg-slate-50/70 hover:bg-white px-3.5 py-2.5 rounded-xl border ${isChecked ? 'border-indigo-400 ring-1 ring-indigo-300 bg-indigo-50/30' : 'border-slate-200 hover:border-blue-300'} transition-all flex items-start sm:items-center gap-3">
            <input type="checkbox" class="qbank-item-cb w-4 h-4 mt-1 sm:mt-0 rounded accent-indigo-600 cursor-pointer flex-shrink-0" ${isChecked ? 'checked' : ''} onchange="toggleQBankItemSelect('${escapeHTML(itemKey).replace(/'/g, "\\'")}', this.checked)">
            <div class="flex-1 min-w-0">
              <div class="flex flex-wrap items-center gap-1.5 mb-1">
                <span class="text-xs font-extrabold text-blue-600">ข้อ ${displayIdx + 1}</span>
                ${gradeBadge}${lessonBadge}${typeBadge}${hasImgIcon}
                <span class="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-md">เฉลย: ${shortAns}</span>
              </div>
              <p class="text-xs sm:text-sm font-semibold text-slate-800 whitespace-pre-wrap line-clamp-2 leading-snug">${escapeHTML(q.question)}</p>
            </div>
            <div class="flex items-center gap-1 flex-shrink-0">
              ${actionButtons}
            </div>
          </div>
        `;
        return;
      }

      // มุมมองละเอียด (Detailed View)
      let choicesDisplay = '';
      if (qType === 'choice4' || qType === 'choice5') {
        const keys = (qType === 'choice5') ? ['A', 'B', 'C', 'D', 'E'] : ['A', 'B', 'C', 'D'];
        choicesDisplay = '<div class="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs sm:text-sm">';
        keys.forEach(k => {
          const isAns = (String(q.answer).toUpperCase() === k);
          const cText = q.choices ? (q.choices[k] || '') : '';
          const cImg = q.choiceImages ? (q.choiceImages[k] || '') : '';
          choicesDisplay += `
            <div class="p-3 rounded-xl flex flex-col gap-1.5 ${isAns ? 'bg-emerald-50 text-emerald-800 font-bold border border-emerald-300 shadow-sm' : 'bg-white border border-slate-200 text-slate-700'}">
              <div class="flex items-start gap-2">
                <span class="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 ${isAns ? 'bg-emerald-500 text-white font-extrabold shadow' : 'bg-slate-100 text-slate-600 font-bold'}">${k}</span>
                <span class="whitespace-pre-wrap leading-relaxed">${escapeHTML(cText)}</span>
              </div>
              ${cImg ? `<div class="mt-1 flex justify-center bg-gray-50 p-1.5 rounded-lg border border-gray-200"><img src="${escapeHTML(cImg)}" class="max-h-20 object-contain rounded"></div>` : ''}
            </div>
          `;
        });
        choicesDisplay += '</div>';
      } else if (qType === 'truefalse') {
        const isTrue = (String(q.answer).toUpperCase() === 'TRUE' || q.answer === 'T' || q.answer === 'ถูก' || q.answer === 'ใช่');
        choicesDisplay = `
          <div class="flex gap-3 text-xs sm:text-sm font-bold">
            <div class="flex-1 p-2.5 rounded-xl border flex items-center justify-center gap-2 ${isTrue ? 'bg-emerald-50 border-emerald-400 text-emerald-800 shadow-sm ring-1 ring-emerald-300' : 'bg-white border-slate-200 text-slate-400 opacity-60'}">
              <span>🟢</span> ถูก / ใช่ (TRUE) ${isTrue ? '✓' : ''}
            </div>
            <div class="flex-1 p-2.5 rounded-xl border flex items-center justify-center gap-2 ${!isTrue ? 'bg-rose-50 border-rose-400 text-rose-800 shadow-sm ring-1 ring-rose-300' : 'bg-white border-slate-200 text-slate-400 opacity-60'}">
              <span>🔴</span> ผิด / ไม่ใช่ (FALSE) ${!isTrue ? '✓' : ''}
            </div>
          </div>
        `;
      } else if (qType === 'fill_in') {
        choicesDisplay = `
          <div class="p-3 bg-blue-50/50 border border-blue-200 rounded-xl text-xs sm:text-sm">
            <span class="font-bold text-blue-900">เฉลยคำตอบ:</span> <span class="font-mono text-indigo-700 bg-white px-2 py-1 rounded border border-blue-100 font-semibold">${escapeHTML(q.answer)}</span>
          </div>
        `;
      }
      
      html += `
        <div class="bg-slate-50/60 p-4 sm:p-5 rounded-2xl border ${isChecked ? 'border-indigo-400 ring-1 ring-indigo-300 bg-indigo-50/20' : 'border-slate-200 hover:border-blue-200 hover:bg-white'} hover:shadow-md transition-all duration-200">
          ${q.imageUrl && q.imageUrl !== '' ? `<div class="mb-3.5 flex justify-center bg-gray-50/50 p-2.5 rounded-xl border border-gray-100"><img src="${escapeHTML(q.imageUrl)}" class="max-h-28 object-contain rounded-lg" alt="รูปประกอบ"></div>` : ''}
          <div class="flex justify-between items-start mb-3.5 gap-3">
            <div class="flex items-start gap-2.5 flex-1 min-w-0">
              <input type="checkbox" class="qbank-item-cb w-4 h-4 mt-1 rounded accent-indigo-600 cursor-pointer flex-shrink-0" ${isChecked ? 'checked' : ''} onchange="toggleQBankItemSelect('${escapeHTML(itemKey).replace(/'/g, "\\'")}', this.checked)">
              <div class="flex-1 min-w-0">
                <div class="flex flex-wrap items-center gap-1.5 mb-1.5">
                  <span class="text-xs font-extrabold text-blue-600">ข้อ ${displayIdx + 1}</span>
                  ${gradeBadge}${lessonBadge}${typeBadge}
                </div>
                <p class="font-bold text-slate-800 text-sm sm:text-base leading-relaxed whitespace-pre-wrap">${escapeHTML(q.question)}</p>
              </div>
            </div>
            <div class="flex gap-1.5 shrink-0">
              ${actionButtons}
            </div>
          </div>
          ${choicesDisplay}
        </div>
      `;
    });
    list.innerHTML = html;
  }

  function closeQuestionBank() {
    const modal = document.getElementById('question-bank-modal');
    const content = document.getElementById('question-bank-content');
    
    modal.classList.remove('opacity-100');
    content.classList.remove('scale-100', 'opacity-100');
    content.classList.add('scale-95', 'opacity-0');
    
    setTimeout(() => {
      modal.classList.add('hidden');
    }, 300);
  }

  let editingSheetName = '';

  function openEditQuestion(index) {
    editingIndex = index;
    editingRow = allQuestions[index].row;
    editingSheetName = allQuestions[index].sheetName || '';
    const q = allQuestions[index];
    const qType = q.type || 'choice4';
    
    setQuestionType('edit', qType);

    document.getElementById('edit-grade-level').value = q.gradeLevel || '';
    updateLessonDropdown('edit', q.gradeLevel || '', q.lesson || '');
    document.getElementById('edit-q').value = q.question || '';
    
    const choices = q.choices || {};
    const choiceImages = q.choiceImages || {};
    ['a', 'b', 'c', 'd', 'e'].forEach(k => {
      const upper = k.toUpperCase();
      const el = document.getElementById(`edit-${k}`);
      if (el) el.value = choices[upper] || '';
      const urlEl = document.getElementById(`edit-choice${upper}-url`);
      if (urlEl) urlEl.value = choiceImages[upper] || '';
      const fileEl = document.getElementById(`edit-choice${upper}-file`);
      if (fileEl) fileEl.value = '';
      
      const prevContainer = document.getElementById(`edit-choice${upper}-preview-container`);
      const prevImg = document.getElementById(`edit-choice${upper}-preview`);
      if (choiceImages[upper] && choiceImages[upper] !== '') {
        if (prevImg) prevImg.src = choiceImages[upper];
        if (prevContainer) prevContainer.classList.remove('hidden');
      } else {
        if (prevContainer) prevContainer.classList.add('hidden');
        if (prevImg) prevImg.src = '';
      }
    });

    if (qType === 'choice4' || qType === 'choice5') {
      document.getElementById('edit-ans').value = q.answer || '';
    } else if (qType === 'truefalse') {
      selectTFAnswer('edit', q.answer || 'TRUE');
    } else if (qType === 'fill_in') {
      document.getElementById('edit-fillin-ans').value = q.answer || '';
    }

    document.getElementById('edit-image-url').value = q.imageUrl || '';
    document.getElementById('edit-image-file').value = '';
    
    const previewContainer = document.getElementById('edit-image-preview-container');
    const previewImg = document.getElementById('edit-image-preview');
    if (q.imageUrl && q.imageUrl !== '') {
      previewImg.src = q.imageUrl;
      previewContainer.classList.remove('hidden');
    } else {
      previewContainer.classList.add('hidden');
      previewImg.src = '';
    }
    
    const modal = document.getElementById('edit-question-modal');
    const content = document.getElementById('edit-question-content');
    
    modal.classList.remove('hidden');
    setTimeout(() => {
      modal.classList.add('opacity-100');
      content.classList.remove('scale-95', 'opacity-0');
      content.classList.add('scale-100', 'opacity-100');
    }, 10);
  }

  function closeEditQuestion() {
    const modal = document.getElementById('edit-question-modal');
    const content = document.getElementById('edit-question-content');
    
    modal.classList.remove('opacity-100');
    content.classList.remove('scale-100', 'opacity-100');
    content.classList.add('scale-95', 'opacity-0');
    
    setTimeout(() => {
      modal.classList.add('hidden');
      editingIndex = -1;
      editingRow = -1;
    }, 300);
  }

  function updateQuestion() {
    const qType = document.getElementById('edit-type').value || 'choice4';
    const gradeLevel = document.getElementById('edit-grade-level').value;
    const lesson = getSelectedLesson('edit');
    const question = document.getElementById('edit-q').value;
    const a = document.getElementById('edit-a').value;
    const b = document.getElementById('edit-b').value;
    const c = document.getElementById('edit-c').value;
    const d = document.getElementById('edit-d').value;
    const e = document.getElementById('edit-e').value;
    
    let answer = '';
    if (qType === 'choice4' || qType === 'choice5') {
      answer = document.getElementById('edit-ans').value;
    } else if (qType === 'truefalse') {
      answer = selectedTF.edit;
    } else if (qType === 'fill_in') {
      answer = document.getElementById('edit-fillin-ans').value.trim();
    }

    const imageUrl = document.getElementById('edit-image-url').value.trim();
    const choiceA_img = document.getElementById('edit-choiceA-url').value.trim();
    const choiceB_img = document.getElementById('edit-choiceB-url').value.trim();
    const choiceC_img = document.getElementById('edit-choiceC-url').value.trim();
    const choiceD_img = document.getElementById('edit-choiceD-url').value.trim();
    const choiceE_img = document.getElementById('edit-choiceE-url').value.trim();
    
    if (!gradeLevel || !lesson || !question || !answer) {
      return showPopup('ข้อมูลไม่ครบถ้วน', 'กรุณาเลือกระดับชั้น กรอกบทเรียน โจทย์ และกำหนดเฉลยให้ครบถ้วน', 'error');
    }

    if (qType === 'choice4' && (!a || !b || !c || !d)) {
      return showPopup('ข้อมูลไม่ครบถ้วน', 'กรุณากรอกตัวเลือก A, B, C, D ให้ครบถ้วน', 'error');
    }
    if (qType === 'choice5' && (!a || !b || !c || !d || !e)) {
      return showPopup('ข้อมูลไม่ครบถ้วน', 'กรุณากรอกตัวเลือก A, B, C, D, E ให้ครบถ้วน', 'error');
    }

    const systemSheets = ['users', 'questions', 'lessons', 'settings', 'infractionlogs', 'registrationrequests'];
    if (systemSheets.indexOf(lesson.trim().toLowerCase()) !== -1) {
      return showPopup('ชื่อบทเรียนไม่ถูกต้อง', 'ไม่สามารถใช้ชื่อบทเรียนนี้ได้เนื่องจากเป็นคำสงวนของระบบ (' + lesson + ')', 'error');
    }

    const qData = {
      index: editingIndex,
      row: editingRow,
      sheetName: editingSheetName,
      gradeLevel: gradeLevel,
      lesson: lesson,
      type: qType,
      question: question,
      a: a,
      b: b,
      c: c,
      d: d,
      e: e,
      answer: answer,
      imageUrl: imageUrl,
      choiceA_img: choiceA_img,
      choiceB_img: choiceB_img,
      choiceC_img: choiceC_img,
      choiceD_img: choiceD_img,
      choiceE_img: choiceE_img
    };

    const updateBtn = document.querySelector('button[onclick="updateQuestion()"]');
    const originalText = updateBtn.innerHTML;
    updateBtn.disabled = true;
    updateBtn.innerText = 'กำลังบันทึก...';

    const executeUpdate = (finalQData) => {
      google.script.run
        .withSuccessHandler(msg => {
          updateBtn.disabled = false;
          updateBtn.innerHTML = originalText;
          if (msg && msg.error) {
            showPopup('ข้อผิดพลาดด้านสิทธิ์', msg.error, 'error');
            return;
          }

          // อัปเดตข้อมูลในหน่วยความจำ (In-Place Update) ทันที
          if (editingIndex >= 0 && editingIndex < allQuestions.length) {
            allQuestions[editingIndex] = {
              ...allQuestions[editingIndex],
              gradeLevel: finalQData.gradeLevel,
              lesson: finalQData.lesson,
              type: finalQData.type,
              question: finalQData.question,
              choices: {
                A: finalQData.a || '',
                B: finalQData.b || '',
                C: finalQData.c || '',
                D: finalQData.d || '',
                E: finalQData.e || ''
              },
              choiceImages: {
                A: finalQData.choiceA_img || '',
                B: finalQData.choiceB_img || '',
                C: finalQData.choiceC_img || '',
                D: finalQData.choiceD_img || '',
                E: finalQData.choiceE_img || ''
              },
              answer: finalQData.answer,
              imageUrl: finalQData.imageUrl
            };
          }

          closeEditQuestion();
          filterQuestionBankList();
          showFloatingToast(msg || 'บันทึกการแก้ไขข้อสอบเรียบร้อยแล้ว ✅', 'success');
          loadTeacherDashboard();
        })
        .withFailureHandler(err => {
          updateBtn.disabled = false;
          updateBtn.innerHTML = originalText;
          showPopup('เกิดข้อผิดพลาด', err.message || 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์เพื่ออัปเดตข้อสอบได้', 'error');
        })
        .updateQuestion(currentUser.username, currentUser.password, finalQData);
    };

    uploadFormImages('edit', uploadedUrls => {
      if (uploadedUrls === null) {
        updateBtn.disabled = false;
        updateBtn.innerHTML = originalText;
        return;
      }
      if (uploadedUrls.imageUrl) qData.imageUrl = uploadedUrls.imageUrl;
      if (uploadedUrls.choiceA_img) qData.choiceA_img = uploadedUrls.choiceA_img;
      if (uploadedUrls.choiceB_img) qData.choiceB_img = uploadedUrls.choiceB_img;
      if (uploadedUrls.choiceC_img) qData.choiceC_img = uploadedUrls.choiceC_img;
      if (uploadedUrls.choiceD_img) qData.choiceD_img = uploadedUrls.choiceD_img;
      if (uploadedUrls.choiceE_img) qData.choiceE_img = uploadedUrls.choiceE_img;
      executeUpdate(qData);
    }, progressMsg => {
      updateBtn.innerText = progressMsg;
    });
  }

  function deleteQuestion(index) {
    showConfirm(
      'ลบข้อสอบ',
      'คุณต้องการลบข้อสอบข้อนี้ใช่หรือไม่?\n\nการกระทำนี้ไม่สามารถย้อนกลับได้',
      () => {
        const q = allQuestions[index];
        const list = document.getElementById('question-bank-list');
        const originalHtml = list.innerHTML;
        
        showFloatingToast('กำลังลบข้อสอบ...', 'info');
        
        google.script.run.withSuccessHandler(res => {
          if (res.error) {
            showPopup('ข้อผิดพลาดด้านสิทธิ์', res.error, 'error');
          } else if (res.success) {
            // ลบออกจากหน่วยความจำและรีเฟรชเฉพาะลิสต์ทันที
            allQuestions.splice(index, 1);
            filterQuestionBankList();
            showFloatingToast(res.message || 'ลบข้อสอบเรียบร้อยแล้ว ✅', 'success');
            loadTeacherDashboard();
          } else {
            showPopup('เกิดข้อผิดพลาด', res.message, 'error');
          }
        }).deleteQuestion(currentUser.username, currentUser.password, q.row, q.sheetName || '');
      },
      null,
      'ลบข้อสอบ',
      'ยกเลิก',
      'danger'
    );
  }

  function previewImage(prefix) {
    const fileInput = document.getElementById(`${prefix}-image-file`);
    const urlInput = document.getElementById(`${prefix}-image-url`);
    const previewContainer = document.getElementById(`${prefix}-image-preview-container`);
    const previewImg = document.getElementById(`${prefix}-image-preview`);
    
    if (fileInput && fileInput.files && fileInput.files[0]) {
      const reader = new FileReader();
      reader.onload = function(e) {
        previewImg.src = e.target.result;
        previewContainer.classList.remove('hidden');
        urlInput.value = '';
      };
      reader.readAsDataURL(fileInput.files[0]);
    } else {
      if (urlInput.value.trim() !== '') {
        const converted = convertDriveUrl(urlInput.value.trim());
        urlInput.value = converted;
        previewImg.src = converted;
        previewContainer.classList.remove('hidden');
      } else {
        previewContainer.classList.add('hidden');
        previewImg.src = '';
      }
    }
  }

  // ==========================================
  // 4. Lesson Settings & Lock Configuration
  // ==========================================
  function openLessonSettings() {
    const modal = document.getElementById('lesson-settings-modal');
    const content = document.getElementById('lesson-settings-content');
    const list = document.getElementById('lesson-settings-list');
    
    list.innerHTML = `<div class="flex justify-center items-center py-10"><div class="animate-spin rounded-full h-8 w-8 border-b-2 border-amber-600"></div><span class="ml-3 text-gray-500">กำลังโหลดข้อมูล...</span></div>`;
    
    modal.classList.remove('hidden');
    setTimeout(() => {
      modal.classList.add('opacity-100');
      content.classList.remove('scale-95', 'opacity-0');
      content.classList.add('scale-100', 'opacity-100');
    }, 10);

    google.script.run.withSuccessHandler(results => {
      const [timeSettings, lockStatus, passcodes, passingScores, owners, targetRooms, lessonModes, randomConfigs] = results;
      lessonSettings = timeSettings || {};
      lessonLockStatus = lockStatus || {};
      const activePassingScores = passingScores || {};
      const activeTargetRooms = targetRooms || {};
      const activeLessonModes = lessonModes || {};
      const activeRandomConfigs = randomConfigs || {};

      const lessonsMap = {};
      allQuestions.forEach(q => {
        const key = (q.gradeLevel || 'ทั่วไป') + '_' + (q.lesson || 'ทั่วไป (ไม่ระบุบทเรียน)');
        if (!lessonsMap[key]) {
          lessonsMap[key] = {
            gradeLevel: q.gradeLevel || 'ทั่วไป',
            lessonName: q.lesson || 'ทั่วไป (ไม่ระบุบทเรียน)',
            totalQuestions: 0
          };
        }
        lessonsMap[key].totalQuestions++;
      });
      // รวมบทเรียนที่อาจยังค้างชื่อเดิมอยู่ในชีต Lessons (0 ข้อ) เพื่อให้ครูเห็นและกดเปลี่ยนชื่อได้
      Object.keys(lessonSettings).forEach(key => {
        if (!lessonsMap[key]) {
          const sepIdx = key.indexOf('_');
          if (sepIdx > 0) {
            lessonsMap[key] = {
              gradeLevel: key.substring(0, sepIdx),
              lessonName: key.substring(sepIdx + 1),
              totalQuestions: 0
            };
          }
        }
      });
      const uniqueLessons = Object.values(lessonsMap).sort((a, b) => {
        if (a.gradeLevel !== b.gradeLevel) return a.gradeLevel.localeCompare(b.gradeLevel);
        return a.lessonName.localeCompare(b.lessonName);
      });

      if (uniqueLessons.length === 0) {
        list.innerHTML = '<p class="text-center text-gray-500 py-10">ยังไม่มีบทเรียนในระบบ (กรุณาเพิ่มข้อสอบก่อน)</p>';
        return;
      }

      let html = '<div class="space-y-4">';
      uniqueLessons.forEach((item, idx) => {
        const lesson = item.lessonName;
        const grade = item.gradeLevel;
        const totalQ = item.totalQuestions || 0;
        const key = grade + '_' + lesson;
        
        const currentLimit = lessonSettings[key] || 10;
        const rawPassScore = activePassingScores[key];
        const passingScore = (rawPassScore !== undefined && rawPassScore !== null && rawPassScore !== '' && !isNaN(Number(rawPassScore))) ? Number(rawPassScore) : 5;
        const currentRooms = activeTargetRooms[key] || '*';
        const currentMode = activeLessonModes[key] || 'exam';
        const rCfg = activeRandomConfigs[key] || { randomCount: 0, shuffleQuestions: true, shuffleChoices: false };
        const isLocked = lessonLockStatus[key] === true;
        const passcode = passcodes ? (passcodes[key] || '') : '';
        const lessonId = `lesson-control-${idx}`;
        html += `
          <div class="p-4 bg-gray-50 rounded-2xl border border-gray-200 space-y-3 overflow-hidden">
            <!-- แถวหัวข้อ + สวิตช์เปิด/ล็อกบทเรียน -->
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div class="flex-1 min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="text-xs bg-amber-100 text-amber-800 font-bold px-2.5 py-0.5 rounded-full border border-amber-200 flex-shrink-0">${escapeHTML(grade)}</span>
                  <p class="font-bold text-gray-800 text-sm sm:text-base break-words leading-snug">${escapeHTML(lesson)}</p>
                  <span class="text-xs font-semibold ${totalQ === 0 ? 'text-rose-600' : 'text-slate-500'} flex-shrink-0">${totalQ === 0 ? '(0 ข้อ — ชื่อค้างใน Lessons)' : `(${totalQ} ข้อในคลัง)`}</span>
                  <button type="button" onclick="toggleRenameLessonBox('${lessonId}')" class="px-2 py-0.5 rounded-lg bg-slate-100 hover:bg-amber-100 text-slate-600 hover:text-amber-800 border border-slate-200 text-[11px] font-bold transition-colors flex-shrink-0" title="เปลี่ยนชื่อบทเรียนพร้อมกันทุกชีต">✏️ เปลี่ยนชื่อ</button>
                  <button type="button" onclick="confirmDeleteLessonConfig('${grade.replace(/'/g, "\\'")}', '${lesson.replace(/'/g, "\\'")}', ${totalQ})" class="px-2 py-0.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold transition-colors flex-shrink-0" title="ลบบทเรียนนี้ออก">🗑️ ลบ</button>
                </div>
                <!-- กล่องเปลี่ยนชื่อบทเรียนแบบอินไลน์ -->
                <div id="rename-lesson-box-${lessonId}" class="hidden mt-2 flex flex-wrap items-center gap-2 p-2.5 bg-amber-50/70 border border-amber-200 rounded-xl text-xs">
                  <input type="text" id="rename-lesson-input-${lessonId}" value="${escapeHTML(lesson)}" placeholder="พิมพ์ชื่อบทเรียนใหม่..." class="flex-1 min-w-[180px] px-3 py-1.5 rounded-lg border border-amber-300 bg-white font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500">
                  <button type="button" onclick="submitRenameLesson('${grade.replace(/'/g, "\\'")}', '${lesson.replace(/'/g, "\\'")}', '${lessonId}', this)" class="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold shadow-sm">บันทึกชื่อใหม่</button>
                  <button type="button" onclick="toggleRenameLessonBox('${lessonId}')" class="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold">ยกเลิก</button>
                </div>
              </div>
              <div class="flex flex-wrap items-center gap-2 flex-shrink-0">
                <div class="flex items-center gap-2">
                  <span id="lock-label-${lessonId}" class="text-xs sm:text-sm font-bold ${isLocked ? 'text-rose-600' : 'text-emerald-600'}">${isLocked ? 'ล็อค' : 'เปิด'}</span>
                  <label class="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" ${!isLocked ? 'checked' : ''} onchange="toggleLessonLock('${lesson.replace(/'/g, "\\'")}', this, '${grade.replace(/'/g, "\\'")}', '${lessonId}')" class="sr-only peer">
                    <div class="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-500"></div>
                  </label>
                </div>
                <div id="passcode-box-${lessonId}" class="${isLocked ? '' : 'hidden'} flex items-center gap-1.5 bg-rose-50 border border-rose-200 rounded-xl px-2 py-1">
                  <input type="text" id="passcode-input-${lessonId}" value="${escapeHTML(passcode)}" placeholder="รหัส 4+ หลัก" class="w-24 px-2 py-0.5 border border-rose-300 rounded-lg text-center text-xs font-mono font-bold focus:outline-none focus:ring-1 focus:ring-rose-500">
                  <button type="button" onclick="savePasscode('${lesson.replace(/'/g, "\\'")}', '${lessonId}', this, '${grade.replace(/'/g, "\\'")}')" class="bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold px-2.5 py-0.5 rounded-lg transition-colors flex-shrink-0">บันทึกรหัส</button>
                </div>
              </div>
            </div>

            <!-- แถวตั้งค่าทั่วไป: โหมด / เวลา / เกณฑ์ผ่าน / ห้องเรียน -->
            <div class="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs pt-2 border-t border-gray-200/80">
              <div class="flex items-center gap-1.5 max-w-full">
                <span class="text-gray-600 font-semibold flex-shrink-0">โหมด:</span>
                <select id="lesson-mode-${lessonId}" onchange="updateLessonModeSelectStyle(this)" class="max-w-full px-2 py-1 border border-gray-300 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-amber-500 font-semibold ${currentMode === 'practice' ? 'text-indigo-700 bg-indigo-50 border-indigo-200' : 'text-rose-700 bg-rose-50 border-rose-200'}">
                  <option value="exam" ${currentMode === 'exam' ? 'selected' : ''}>🔒 โหมดสอบจริง (กันทุจริต/ห้ามทำซ้ำ)</option>
                  <option value="practice" ${currentMode === 'practice' ? 'selected' : ''}>🔄 โหมดฝึกฝน/ทบทวน (ทำซ้ำได้)</option>
                </select>
              </div>
              <div class="flex items-center gap-1">
                <span class="text-gray-600 font-semibold">เวลา:</span>
                <input type="number" id="time-limit-${lessonId}" value="${currentLimit}" min="1" class="w-14 px-1.5 py-1 border border-gray-300 rounded-lg text-center focus:outline-none focus:ring-1 focus:ring-amber-500">
                <span class="text-[11px] text-gray-500">นาที</span>
              </div>
              <div class="flex items-center gap-1">
                <span class="text-gray-600 font-semibold">เกณฑ์ผ่าน:</span>
                <input type="number" id="passing-score-${lessonId}" value="${passingScore}" min="0" class="w-14 px-1.5 py-1 border border-gray-300 rounded-lg text-center focus:outline-none focus:ring-1 focus:ring-amber-500">
                <span class="text-[11px] text-gray-500">คะแนน</span>
              </div>
              <div class="flex items-center gap-1">
                <span class="text-gray-600 font-semibold">ห้องเรียน:</span>
                <input type="text" id="target-rooms-${lessonId}" value="${escapeHTML(currentRooms)}" placeholder="4/1, 4/2 หรือ *" class="w-28 px-2 py-1 border border-gray-300 rounded-lg text-center focus:outline-none focus:ring-1 focus:ring-amber-500">
              </div>
            </div>

            <!-- แถวตั้งค่าการสุ่มขั้นสูง + ปุ่มบันทึก -->
            <div class="flex flex-wrap items-center gap-x-3 gap-y-2 pt-2 border-t border-gray-200/80 text-xs">
              <div class="flex items-center gap-1" title="ใส่ 0 เพื่อออกสอบทั้งหมดในคลัง">
                <span class="text-teal-700 font-bold">🎲 สุ่มออกสอบ:</span>
                <input type="number" id="random-count-${lessonId}" value="${rCfg.randomCount || 0}" min="0" max="${Math.max(999, totalQ)}" class="w-14 px-1.5 py-1 border border-teal-300 bg-white rounded-lg text-center font-bold text-teal-800 focus:outline-none focus:ring-1 focus:ring-teal-500">
                <span class="text-[11px] text-gray-500">ข้อ (0=ทั้งหมด)</span>
              </div>
              <label class="inline-flex items-center gap-1.5 cursor-pointer select-none text-gray-700 font-semibold">
                <input type="checkbox" id="shuffle-q-${lessonId}" ${rCfg.shuffleQuestions !== false ? 'checked' : ''} class="rounded text-teal-600 focus:ring-teal-500">
                <span>สลับลำดับข้อ</span>
              </label>
              <label class="inline-flex items-center gap-1.5 cursor-pointer select-none text-gray-700 font-semibold">
                <input type="checkbox" id="shuffle-c-${lessonId}" ${rCfg.shuffleChoices === true ? 'checked' : ''} class="rounded text-teal-600 focus:ring-teal-500">
                <span>สลับตัวเลือก A-E</span>
              </label>
              <button type="button" onclick="saveLessonConfig('${lesson.replace(/'/g, "\\'")}', '${lessonId}', this, '${grade.replace(/'/g, "\\'")}')" class="ml-auto bg-amber-600 hover:bg-amber-700 text-white font-bold px-4 py-1.5 rounded-xl transition-colors flex-shrink-0 shadow-sm">บันทึก</button>
            </div>
          </div>
        `;
      });
      html += '</div>';
      list.innerHTML = html;
    }).withFailureHandler(err => {
      list.innerHTML = `<div class="p-6 text-center text-rose-600 font-semibold">ไม่สามารถโหลดข้อมูลตั้งค่าบทเรียนได้: ${escapeHTML((err && err.message) || 'การเชื่อมต่อขัดข้อง')}</div>`;
    }).getAllLessonSettings(currentUser.username, currentUser.password);
  }

  function updateLessonModeSelectStyle(selectEl) {
    if (!selectEl) return;
    if (selectEl.value === 'practice') {
      selectEl.className = 'max-w-full px-2 py-1 border border-indigo-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-amber-500 font-semibold text-indigo-700 bg-indigo-50';
    } else {
      selectEl.className = 'max-w-full px-2 py-1 border border-rose-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-amber-500 font-semibold text-rose-700 bg-rose-50';
    }
  }

  function closeLessonSettings() {
    const modal = document.getElementById('lesson-settings-modal');
    const content = document.getElementById('lesson-settings-content');
    modal.classList.remove('opacity-100');
    content.classList.remove('scale-100', 'opacity-100');
    content.classList.add('scale-95', 'opacity-0');
    setTimeout(() => modal.classList.add('hidden'), 300);
  }

  function saveLessonConfig(lesson, lessonId, btnElement, gradeLevel) {
    const minutes = parseInt(document.getElementById(`time-limit-${lessonId}`).value);
    const passingScore = parseInt(document.getElementById(`passing-score-${lessonId}`).value);
    const targetRooms = document.getElementById(`target-rooms-${lessonId}`).value.trim();
    const lessonMode = document.getElementById(`lesson-mode-${lessonId}`) ? document.getElementById(`lesson-mode-${lessonId}`).value : 'exam';
    const randomCount = document.getElementById(`random-count-${lessonId}`) ? Math.max(0, parseInt(document.getElementById(`random-count-${lessonId}`).value) || 0) : 0;
    const shuffleQuestions = document.getElementById(`shuffle-q-${lessonId}`) ? document.getElementById(`shuffle-q-${lessonId}`).checked : true;
    const shuffleChoices = document.getElementById(`shuffle-c-${lessonId}`) ? document.getElementById(`shuffle-c-${lessonId}`).checked : false;
    if (isNaN(minutes) || minutes < 1) return showPopup('ข้อมูลไม่ถูกต้อง', 'กรุณาระบุเวลาเป็นตัวเลขมากกว่า 0 นาที', 'warning');
    if (isNaN(passingScore) || passingScore < 0) return showPopup('ข้อมูลไม่ถูกต้อง', 'กรุณาระบุเกณฑ์คะแนนผ่านเป็นตัวเลขไม่ติดลบ', 'warning');
    
    const originalText = btnElement.innerText;
    btnElement.innerText = '...';
    btnElement.disabled = true;

    google.script.run.withSuccessHandler(res => {
      btnElement.innerText = originalText;
      btnElement.disabled = false;
      if (res && res.error) {
        showPopup('ข้อผิดพลาดด้านสิทธิ์', res.error, 'error');
        return;
      }
      const key = gradeLevel + '_' + lesson;
      lessonSettings[key] = minutes;
      clearQuizCache();
      showPopup('สำเร็จ', (res && res.message) || 'บันทึกการตั้งค่าวิชาเรียบร้อยแล้ว', 'success');
    }).withFailureHandler(err => {
      btnElement.innerText = originalText;
      btnElement.disabled = false;
      handleServerError(err);
    }).saveLessonConfig(currentUser.username, currentUser.password, lesson, minutes, passingScore, gradeLevel, targetRooms, lessonMode, randomCount, shuffleQuestions, shuffleChoices);
  }

  function toggleRenameLessonBox(lessonId) {
    const box = document.getElementById(`rename-lesson-box-${lessonId}`);
    if (box) {
      box.classList.toggle('hidden');
      if (!box.classList.contains('hidden')) {
        const input = document.getElementById(`rename-lesson-input-${lessonId}`);
        if (input) { input.focus(); input.select(); }
      }
    }
  }

  function submitRenameLesson(gradeLevel, oldLessonName, lessonId, btnElement) {
    const input = document.getElementById(`rename-lesson-input-${lessonId}`);
    const newLessonName = input ? input.value.trim() : '';
    if (!newLessonName) return showPopup('ข้อมูลไม่ครบ', 'กรุณาระบุชื่อบทเรียนใหม่', 'warning');
    if (newLessonName === oldLessonName) return toggleRenameLessonBox(lessonId);

    const orig = btnElement.innerText;
    btnElement.disabled = true;
    btnElement.innerText = 'กำลังอัปเดต...';

    google.script.run.withSuccessHandler(res => {
      btnElement.disabled = false;
      btnElement.innerText = orig;
      if (res && res.success) {
        clearQuizCache();
        showFloatingToast(res.message || 'เปลี่ยนชื่อบทเรียนสำเร็จ', 'success');
        loadTeacherDashboard();
        setTimeout(() => openLessonSettings(), 500);
      } else {
        showPopup('เปลี่ยนชื่อไม่สำเร็จ', (res && res.message) || 'เกิดข้อผิดพลาด', 'error');
      }
    }).withFailureHandler(err => {
      btnElement.disabled = false;
      btnElement.innerText = orig;
      handleServerError(err);
    }).renameLesson(currentUser.username, currentUser.password, gradeLevel, oldLessonName, newLessonName);
  }

  function confirmDeleteLessonConfig(gradeLevel, lessonName, totalQuestions) {
    const hasQuestions = (totalQuestions > 0);
    const title = hasQuestions ? 'ยืนยันลบบทเรียนและข้อสอบทั้งหมด' : 'ยืนยันลบรายการที่ค้างอยู่ใน Lessons';
    const msg = hasQuestions
      ? `ต้องการลบบทเรียน "${lessonName}" (${gradeLevel}) พร้อมข้อสอบทั้งหมด ${totalQuestions} ข้อ ออกจากคลังใช่หรือไม่?\n\nหมายเหตุ: ประวัติคะแนนสอบของนักเรียนจะยังคงเก็บไว้ไม่ถูกลบ`
      : `ต้องการลบรายการตั้งค่า "${lessonName}" (${gradeLevel}) ที่ค้างอยู่ในชีต Lessons (0 ข้อ) ออกใช่หรือไม่?`;

    showConfirm(title, msg, 'danger', () => {
      google.script.run.withSuccessHandler(res => {
        if (res && res.success) {
          clearQuizCache();
          showFloatingToast(res.message || 'ลบข้อมูลเรียบร้อยแล้ว', 'success');
          loadTeacherDashboard();
          setTimeout(() => openLessonSettings(), 500);
        } else {
          showPopup('ลบข้อมูลไม่สำเร็จ', (res && res.message) || 'เกิดข้อผิดพลาด', 'error');
        }
      }).withFailureHandler(handleServerError).deleteLessonConfig(currentUser.username, currentUser.password, gradeLevel, lessonName, hasQuestions);
    });
  }

  function toggleLessonLock(lesson, checkbox, gradeLevel, lessonId) {
    const isEnabled = checkbox.checked;
    const isLocked = !isEnabled;
    checkbox.disabled = true;

    google.script.run.withSuccessHandler(res => {
      checkbox.disabled = false;
      if (res && res.error) {
        showPopup('ข้อผิดพลาด', res.error, 'error');
        checkbox.checked = !isEnabled;
      } else {
        const key = gradeLevel + '_' + lesson;
        lessonLockStatus[key] = isLocked;
        clearQuizCache();
        // อัปเดตป้ายสถานะและกล่องรหัสปลดล็อกเฉพาะการ์ดนี้ ไม่รีโหลดทั้งหน้าต่าง (กันค่าที่แก้ค้างไว้หาย)
        if (lessonId) {
          const lbl = document.getElementById(`lock-label-${lessonId}`);
          const passBox = document.getElementById(`passcode-box-${lessonId}`);
          const passInput = document.getElementById(`passcode-input-${lessonId}`);
          if (lbl) {
            lbl.innerText = isLocked ? 'ล็อค' : 'เปิด';
            lbl.className = `text-xs sm:text-sm font-bold ${isLocked ? 'text-rose-600' : 'text-emerald-600'}`;
          }
          if (passBox) {
            passBox.classList.toggle('hidden', !isLocked);
          }
          if (passInput && res && res.passcode && !passInput.value) {
            passInput.value = res.passcode;
          }
          if (isLocked && passInput && !passInput.value.trim()) {
            passInput.focus();
          }
        }
        showFloatingToast(`บทเรียน "${lesson}" ถูก${isLocked ? 'ล็อค' : 'ปลดล็อค'}แล้ว`, 'success');
      }
    }).withFailureHandler(err => {
      checkbox.disabled = false;
      checkbox.checked = !isEnabled;
      handleServerError(err);
    }).setLessonLockStatus(currentUser.username, currentUser.password, lesson, isLocked, gradeLevel);
  }

  function savePasscode(lessonName, lessonId, btn, gradeLevel) {
    const passcode = document.getElementById(`passcode-input-${lessonId}`).value.trim();
    if (passcode.length < 4) {
      return showPopup('ข้อมูลไม่ถูกต้อง', 'กรุณากรอกรหัสปลดล็อกอย่างน้อย 4 หลัก (เพื่อตรงกับหน้าปลดล็อกของนักเรียน)', 'warning');
    }
    
    const originalText = btn.innerText;
    btn.innerText = '...';
    btn.disabled = true;
    
    google.script.run.withSuccessHandler(res => {
      btn.innerText = originalText;
      btn.disabled = false;
      if (res && res.success) {
        clearQuizCache();
        showPopup('สำเร็จ', res.message || 'บันทึกรหัสปลดล็อกเรียบร้อยแล้ว', 'success');
      } else {
        showPopup('เกิดข้อผิดพลาด', (res && (res.message || res.error)) || 'ไม่สามารถบันทึกรหัสผ่านได้', 'error');
      }
    }).withFailureHandler(err => {
      btn.innerText = originalText;
      btn.disabled = false;
      handleServerError(err);
    }).saveLessonPasscode(currentUser.username, currentUser.password, lessonName, passcode, gradeLevel);
  }

  // ==========================================
  // 5. Score Reports & Detailed Answers
  // ==========================================
  function getStatusBadge(status, remarks) {
    status = status || "ปกติ";
    remarks = remarks || "";
    
    let badgeClass = "bg-green-50 text-green-700 border-green-200 shadow-sm";
    let statusText = "ปกติ";
    
    if (status.includes("ทุจริต") || status.includes("ผิดกฎ") || status.includes("ส่งอัตโนมัติ (ผิดกฎ)")) {
      badgeClass = "bg-red-50 text-red-700 border-red-200 shadow-sm";
      statusText = "ผิดกฎการสอบ";
    } else if (status.includes("ปกติ (มีเตือน)")) {
      badgeClass = "bg-amber-50 text-amber-700 border-amber-200 shadow-sm";
      statusText = "มีคำเตือน";
    } else if (status.includes("หมดเวลา")) {
      badgeClass = "bg-blue-50 text-blue-700 border-blue-200 shadow-sm";
      statusText = "หมดเวลา";
    }
    
    let titleAttr = remarks ? `title="${escapeHTML(remarks)}"` : "";
    
    return `
      <div class="flex flex-col items-center justify-center">
        <span ${titleAttr} class="inline-flex items-center px-2 py-1 rounded-md text-xs font-semibold border ${badgeClass} cursor-help transition-all hover:scale-105">
          ${escapeHTML(statusText)}
        </span>
        ${remarks ? `<span class="text-[10px] text-gray-400 mt-0.5 max-w-[150px] truncate block" title="${escapeHTML(remarks)}">${escapeHTML(remarks)}</span>` : ""}
      </div>
    `;
  }

  // ==========================================
  // 5. Score Reports & Analytics
  // ==========================================
  let scoreReportViewMode = 'latest';

  let scoreReportPassingMap = {};
  let scoreReportRoster = [];
  let currentMissingStudents = [];
  let scorePassFilter = 'all'; // 'all' | 'pass' | 'fail'

  function updatePassFilterUI() {
    const allBtn = document.getElementById('score-pass-all-btn');
    const passBtn = document.getElementById('score-pass-pass-btn');
    const failBtn = document.getElementById('score-pass-fail-btn');
    const cardTotal = document.getElementById('card-kpi-total');
    const cardPass = document.getElementById('card-kpi-pass');
    const cardFail = document.getElementById('card-kpi-fail');

    if (allBtn) {
      allBtn.className = scorePassFilter === 'all'
        ? 'px-2.5 py-1.5 rounded-lg bg-white shadow-sm text-slate-800 font-bold transition-all'
        : 'px-2.5 py-1.5 rounded-lg text-gray-500 hover:text-gray-700 transition-all';
    }
    if (passBtn) {
      passBtn.className = scorePassFilter === 'pass'
        ? 'px-2.5 py-1.5 rounded-lg bg-emerald-600 shadow-sm text-white font-bold transition-all'
        : 'px-2.5 py-1.5 rounded-lg text-emerald-700 hover:bg-emerald-50 transition-all';
    }
    if (failBtn) {
      failBtn.className = scorePassFilter === 'fail'
        ? 'px-2.5 py-1.5 rounded-lg bg-rose-600 shadow-sm text-white font-bold transition-all'
        : 'px-2.5 py-1.5 rounded-lg text-rose-700 hover:bg-rose-50 transition-all';
    }
    if (cardTotal) cardTotal.classList.toggle('ring-2', scorePassFilter === 'all');
    if (cardTotal) cardTotal.classList.toggle('ring-blue-400', scorePassFilter === 'all');
    if (cardPass) cardPass.classList.toggle('ring-2', scorePassFilter === 'pass');
    if (cardPass) cardPass.classList.toggle('ring-emerald-500', scorePassFilter === 'pass');
    if (cardFail) cardFail.classList.toggle('ring-2', scorePassFilter === 'fail');
    if (cardFail) cardFail.classList.toggle('ring-rose-500', scorePassFilter === 'fail');
  }

  function setScorePassFilter(mode) {
    scorePassFilter = (mode === 'pass' || mode === 'fail') ? mode : 'all';
    if (scoreReportViewMode === 'missing' && scorePassFilter !== 'all') {
      setScoreViewMode('latest');
      return;
    }
    updatePassFilterUI();
    filterScores();
  }

  function toggleScorePassFilter(mode) {
    if (scorePassFilter === mode) {
      setScorePassFilter('all');
    } else {
      setScorePassFilter(mode);
    }
  }

  function evaluateScorePassState(s) {
    const scoreNum = parseFloat(s.score);
    const passLimit = getPassingThresholdForScore(s.classroom, s.lesson);
    if (passLimit === null || isNaN(scoreNum)) {
      return { passLimit, scoreNum, state: 'unknown', label: 'ยังไม่ตั้งเกณฑ์' };
    }
    const passed = scoreNum >= passLimit;
    return {
      passLimit,
      scoreNum,
      state: passed ? 'pass' : 'fail',
      label: passed ? 'ผ่านเกณฑ์' : 'ไม่ผ่านเกณฑ์'
    };
  }

  function setScoreViewMode(mode) {
    scoreReportViewMode = mode;
    const latestBtn = document.getElementById('score-view-latest-btn');
    const allBtn = document.getElementById('score-view-all-btn');
    const missingBtn = document.getElementById('score-view-missing-btn');
    const scoreWrap = document.getElementById('score-table-wrap');
    const missingWrap = document.getElementById('missing-students-wrap');

    const inactiveCls = 'px-2.5 py-1.5 rounded-lg text-gray-500 hover:text-gray-700 transition-all';
    if (latestBtn) latestBtn.className = (mode === 'latest') ? 'px-2.5 py-1.5 rounded-lg bg-white shadow-sm text-emerald-700 font-bold transition-all' : inactiveCls;
    if (allBtn) allBtn.className = (mode === 'all') ? 'px-2.5 py-1.5 rounded-lg bg-white shadow-sm text-indigo-700 font-bold transition-all' : inactiveCls;
    if (missingBtn) missingBtn.className = (mode === 'missing') ? 'px-2.5 py-1.5 rounded-lg bg-white shadow-sm text-amber-700 font-bold transition-all' : inactiveCls;

    if (scoreWrap && missingWrap) {
      if (mode === 'missing') {
        scoreWrap.classList.add('hidden');
        missingWrap.classList.remove('hidden');
      } else {
        missingWrap.classList.add('hidden');
        scoreWrap.classList.remove('hidden');
      }
    }
    filterScores();
  }

  function getPassingThresholdForScore(classroom, lesson) {
    if (!scoreReportPassingMap || !lesson) return null;
    const cleanLesson = String(lesson).trim();
    const gradeNum = String(classroom || '').replace(/^ม\./i, '').split('/')[0].replace(/[^0-9]/g, '');
    const exactKey = (gradeNum ? ('ม.' + gradeNum) : '') + '_' + cleanLesson;
    if (scoreReportPassingMap[exactKey] !== undefined && scoreReportPassingMap[exactKey] !== '' && !isNaN(Number(scoreReportPassingMap[exactKey])) && Number(scoreReportPassingMap[exactKey]) >= 0) {
      return Number(scoreReportPassingMap[exactKey]);
    }
    const keys = Object.keys(scoreReportPassingMap);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (k.endsWith('_' + cleanLesson) && scoreReportPassingMap[k] !== undefined && scoreReportPassingMap[k] !== '' && !isNaN(Number(scoreReportPassingMap[k])) && Number(scoreReportPassingMap[k]) >= 0) {
        return Number(scoreReportPassingMap[k]);
      }
    }
    return null;
  }

  function normalizeRoomStr(r) {
    return String(r || '').trim().replace(/^ม\./i, '');
  }

  function openScoreReport() {
    const modal = document.getElementById('score-report-modal');
    const content = document.getElementById('score-report-content');
    const list = document.getElementById('score-report-list');
    
    document.getElementById('filter-classroom').innerHTML = '<option value="">-- ห้องเรียนทั้งหมด --</option>';
    document.getElementById('filter-lesson').innerHTML = '<option value="">-- บทเรียนทั้งหมด --</option>';
    document.getElementById('search-student').value = '';
    scorePassFilter = 'all';
    updatePassFilterUI();
    
    document.getElementById('dash-total-students').innerText = '0';
    const passEl = document.getElementById('dash-pass-count');
    const passRateEl = document.getElementById('dash-pass-rate');
    const failEl = document.getElementById('dash-fail-count');
    const failRateEl = document.getElementById('dash-fail-rate');
    if (passEl) passEl.innerText = '0';
    if (passRateEl) passRateEl.innerText = '(0%)';
    if (failEl) failEl.innerText = '0';
    if (failRateEl) failRateEl.innerText = '(0%)';
    document.getElementById('dash-avg-score').innerText = '0.00';
    document.getElementById('dash-total-infractions').innerText = '0';
    document.getElementById('dash-total-lessons').innerText = '0';
    
    list.innerHTML = `<tr><td colspan="7" class="text-center py-10 text-gray-500"><div class="flex justify-center items-center"><div class="animate-spin rounded-full h-6 w-6 border-b-2 border-emerald-600 mr-2"></div>กำลังโหลดข้อมูล...</div></td></tr>`;
    
    modal.classList.remove('hidden');
    setTimeout(() => {
      modal.classList.add('opacity-100');
      content.classList.remove('scale-95', 'opacity-0');
      content.classList.add('scale-100', 'opacity-100');
    }, 10);

    // โหลดเกณฑ์คะแนนผ่านของแต่ละบทเรียนแบบเบื้องหลัง
    google.script.run.withSuccessHandler(settingsRes => {
      if (Array.isArray(settingsRes) && settingsRes[3]) {
        scoreReportPassingMap = settingsRes[3] || {};
        if (rawScores.length > 0) filterScores();
      }
    }).getAllLessonSettings(currentUser.username, currentUser.password);

    // โหลดรายชื่อนักเรียนทั้งหมดเพื่อเทียบหาคนยังไม่สอบ
    google.script.run.withSuccessHandler(rosterRes => {
      if (rosterRes && Array.isArray(rosterRes.students)) {
        scoreReportRoster = rosterRes.students;
      } else if (Array.isArray(rosterRes)) {
        scoreReportRoster = rosterRes;
      }
      // เติมห้องเรียนจาก Roster ลงในตัวกรองเผื่อบางห้องยังไม่มีใครส่งเลย
      const classroomFilter = document.getElementById('filter-classroom');
      if (classroomFilter && scoreReportRoster.length > 0) {
        const existingOpts = new Set(Array.from(classroomFilter.options).map(o => o.value));
        const rosterRooms = [...new Set(scoreReportRoster.filter(s => !isClientInactiveStatus(s.status)).map(s => normalizeRoomStr(s.classroom || s.className)))].filter(Boolean).sort();
        rosterRooms.forEach(c => {
          if (!existingOpts.has(c)) {
            const opt = document.createElement('option');
            opt.value = c;
            opt.innerText = `ม.${c}`;
            classroomFilter.appendChild(opt);
            existingOpts.add(c);
          }
        });
      }
      updateMissingStudentsView();
    }).getAllStudentsRoster(currentUser.username, currentUser.password);

    google.script.run.withSuccessHandler(scores => {
      if (scores && scores.error) {
        list.innerHTML = `<tr><td colspan="7" class="text-center py-10 text-red-500">${escapeHTML(scores.error)}</td></tr>`;
        return;
      }
      
      rawScores = scores || [];
      
      if (rawScores.length === 0) {
        list.innerHTML = '<tr><td colspan="7" class="text-center py-10 text-gray-500">ยังไม่มีข้อมูลการสอบ</td></tr>';
        updateMissingStudentsView();
        return;
      }

      const classroomFilter = document.getElementById('filter-classroom');
      const existingOpts = new Set(Array.from(classroomFilter.options).map(o => o.value));
      const uniqueClassrooms = [...new Set(rawScores.map(s => normalizeRoomStr(s.classroom)))].filter(Boolean).sort();
      uniqueClassrooms.forEach(c => {
        if (!existingOpts.has(c)) {
          const opt = document.createElement('option');
          opt.value = c;
          opt.innerText = `ม.${c}`;
          classroomFilter.appendChild(opt);
          existingOpts.add(c);
        }
      });

      const uniqueLessons = [...new Set(rawScores.map(s => String(s.lesson).trim()))].filter(Boolean).sort();
      const lessonFilter = document.getElementById('filter-lesson');
      uniqueLessons.forEach(l => {
        const opt = document.createElement('option');
        opt.value = l;
        opt.innerText = l;
        lessonFilter.appendChild(opt);
      });

      filterScores();
    }).getScores(currentUser.username, currentUser.password);
  }

  function updateMissingStudentsView() {
    const classFilter = document.getElementById('filter-classroom')?.value || '';
    const lessonFilter = document.getElementById('filter-lesson')?.value || '';
    const searchQuery = (document.getElementById('search-student')?.value || '').toLowerCase().trim();
    const countEl = document.getElementById('score-missing-count');
    const summaryEl = document.getElementById('missing-students-summary');
    const tbody = document.getElementById('missing-students-list');

    if (!scoreReportRoster || scoreReportRoster.length === 0) {
      currentMissingStudents = [];
      if (countEl) countEl.innerText = '0';
      if (summaryEl) summaryEl.innerText = 'ยังไม่มีฐานข้อมูลรายชื่อนักเรียน (Students) สำหรับเปรียบเทียบ';
      if (tbody) tbody.innerHTML = '<tr><td colspan="5" class="text-center py-10 text-gray-400">กรุณานำเข้ารายชื่อนักเรียนในเมนู "ฐานข้อมูลรายชื่อนักเรียน" ก่อนใช้งาน</td></tr>';
      return;
    }

    // ถ้าไม่ได้เลือกบทเรียน แต่มีบทเรียนเดียวในผลคะแนน ให้ใช้บทเรียนนั้นอัตโนมัติ
    const uniqueLessonsInScores = [...new Set(rawScores.map(s => String(s.lesson || '').trim()).filter(Boolean))];
    const effectiveLesson = lessonFilter || (uniqueLessonsInScores.length === 1 ? uniqueLessonsInScores[0] : '');

    if (!effectiveLesson) {
      currentMissingStudents = [];
      if (countEl) countEl.innerText = '-';
      if (summaryEl) summaryEl.innerText = 'กรุณาเลือก "บทเรียน / ชุดข้อสอบ" ด้านบน เพื่อตรวจสอบรายชื่อนักเรียนที่ยังไม่สอบ';
      if (tbody) tbody.innerHTML = '<tr><td colspan="5" class="text-center py-12 text-amber-600 font-semibold">☝️ เลือกบทเรียนจากช่องตัวกรองด้านบนเพื่อเทียบรายชื่อนักเรียนที่ยังไม่สอบ</td></tr>';
      return;
    }

    // ชุดรหัสนักเรียนที่ส่งข้อสอบบทเรียนนี้แล้ว
    const submittedIds = new Set();
    const submittedRooms = new Set();
    rawScores.forEach(s => {
      if (String(s.lesson || '').trim() === effectiveLesson) {
        submittedIds.add(String(s.username || '').trim().toUpperCase());
        const rm = normalizeRoomStr(s.classroom);
        if (rm) submittedRooms.add(rm);
      }
    });

    const missing = scoreReportRoster.filter(stu => {
      if (isClientInactiveStatus(stu.status)) return false;
      const stuId = String(stu.studentId || stu.id || stu.username || '').trim().toUpperCase();
      if (!stuId || submittedIds.has(stuId)) return false;
      const stuRoom = normalizeRoomStr(stu.classroom || stu.className);
      if (classFilter) {
        if (stuRoom !== normalizeRoomStr(classFilter)) return false;
      } else if (submittedRooms.size > 0) {
        if (!submittedRooms.has(stuRoom)) return false;
      }
      if (searchQuery) {
        const fullName = String(stu.fullName || stu.name || `${stu.prefix || ''}${stu.firstName || ''} ${stu.lastName || ''}`).toLowerCase();
        if (!fullName.includes(searchQuery) && !stuId.toLowerCase().includes(searchQuery)) return false;
      }
      return true;
    });

    missing.sort((a, b) => {
      const rA = normalizeRoomStr(a.classroom || a.className);
      const rB = normalizeRoomStr(b.classroom || b.className);
      if (rA !== rB) return rA.localeCompare(rB, 'th', { numeric: true });
      return (parseInt(a.number, 10) || 999) - (parseInt(b.number, 10) || 999);
    });

    currentMissingStudents = missing;
    if (countEl) countEl.innerText = String(missing.length);

    const scopeText = classFilter ? `ห้อง ม.${classFilter}` : (submittedRooms.size > 0 ? `ห้องที่เปิดสอบ (${submittedRooms.size} ห้อง)` : 'ทุกห้องเรียน');
    if (summaryEl) {
      summaryEl.innerText = `วิชา "${effectiveLesson}" • ${scopeText} — ยังไม่สอบ ${missing.length} คน`;
    }

    if (!tbody) return;
    if (missing.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="text-center py-12 text-emerald-600 font-bold">🎉 นักเรียนทุกคนเข้าสอบครบแล้ว!</td></tr>';
      return;
    }

    tbody.innerHTML = missing.map(stu => {
      const stuRoom = normalizeRoomStr(stu.classroom || stu.className);
      const stuId = String(stu.studentId || stu.id || stu.username || '').trim();
      const fullName = String(stu.fullName || stu.name || `${stu.prefix || ''}${stu.firstName || ''} ${stu.lastName || ''}`).trim();
      return `
        <tr class="hover:bg-gray-50 transition-colors">
          <td class="px-3 py-2.5 text-center font-semibold text-gray-700 whitespace-nowrap">ม.${escapeHTML(stuRoom || '-')}</td>
          <td class="px-3 py-2.5 text-center font-bold text-amber-700 whitespace-nowrap">${escapeHTML(stu.number || '-')}</td>
          <td class="px-3 py-2.5 font-semibold text-gray-800">${escapeHTML(fullName)}</td>
          <td class="px-3 py-2.5 font-mono text-xs text-gray-500 whitespace-nowrap">${escapeHTML(stuId)}</td>
          <td class="px-3 py-2.5 text-center whitespace-nowrap">
            <span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200">⏳ ยังไม่สอบ</span>
          </td>
        </tr>
      `;
    }).join('');
  }

  function copyMissingStudentsForLine() {
    if (!currentMissingStudents || currentMissingStudents.length === 0) {
      return showPopup('ไม่มีรายชื่อให้คัดลอก', 'ไม่พบนักเรียนที่ยังไม่สอบตามตัวกรองปัจจุบัน', 'info');
    }
    const lessonFilter = document.getElementById('filter-lesson')?.value || '';
    const uniqueLessonsInScores = [...new Set(rawScores.map(s => String(s.lesson || '').trim()).filter(Boolean))];
    const effectiveLesson = lessonFilter || (uniqueLessonsInScores.length === 1 ? uniqueLessonsInScores[0] : 'แบบทดสอบ');

    // จัดกลุ่มตามห้องเรียน
    const byRoom = {};
    currentMissingStudents.forEach(stu => {
      const rm = normalizeRoomStr(stu.classroom || stu.className) || 'ไม่ระบุห้อง';
      if (!byRoom[rm]) byRoom[rm] = [];
      const fullName = String(stu.fullName || stu.name || `${stu.prefix || ''}${stu.firstName || ''} ${stu.lastName || ''}`).trim();
      byRoom[rm].push({ number: stu.number || '-', name: fullName });
    });

    const lines = [`📋 รายชื่อนักเรียนที่ยังไม่สอบ วิชา ${effectiveLesson}`];
    Object.keys(byRoom).sort((a, b) => a.localeCompare(b, 'th', { numeric: true })).forEach(rm => {
      const arr = byRoom[rm];
      lines.push(`\nห้อง ม.${rm} (${arr.length} คน)`);
      arr.forEach(item => {
        lines.push(`- เลขที่ ${item.number} ${item.name}`);
      });
    });

    const text = lines.join('\n');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        showPopup('คัดลอกสำเร็จ', `คัดลอกรายชื่อนักเรียนที่ยังไม่สอบ (${currentMissingStudents.length} คน) แล้ว สามารถกดวางใน LINE ได้เลย`, 'success');
      }).catch(() => fallbackCopyText(text));
    } else {
      fallbackCopyText(text);
    }
  }

  function fallbackCopyText(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showPopup('คัดลอกสำเร็จ', `คัดลอกรายชื่อนักเรียนที่ยังไม่สอบ (${currentMissingStudents.length} คน) แล้ว`, 'success');
    } catch (e) {
      showPopup('ไม่สามารถคัดลอกอัตโนมัติ', 'กรุณาคัดลอกจากตารางด้วยตนเอง', 'warning');
    }
    document.body.removeChild(ta);
  }

  function exportMissingStudentsCSV() {
    if (!currentMissingStudents || currentMissingStudents.length === 0) {
      return showPopup('ไม่มีข้อมูล', 'ไม่พบรายชื่อนักเรียนที่ยังไม่สอบสำหรับส่งออก', 'info');
    }
    const lessonFilter = document.getElementById('filter-lesson')?.value || 'all';
    let csv = '\uFEFFห้องเรียน,เลขที่,รหัสนักเรียน,ชื่อ - นามสกุล,สถานะ\n';
    currentMissingStudents.forEach(stu => {
      const rm = 'ม.' + normalizeRoomStr(stu.classroom || stu.className);
      const id = String(stu.studentId || stu.id || stu.username || '').trim();
      const name = String(stu.fullName || stu.name || `${stu.prefix || ''}${stu.firstName || ''} ${stu.lastName || ''}`).trim().replace(/"/g, '""');
      csv += `"${rm}","${stu.number || '-'}","${id}","${name}","ยังไม่สอบ"\n`;
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `รายชื่อยังไม่สอบ_${lessonFilter}_${new Date().toISOString().slice(0,10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function filterScores() {
    const classFilter = document.getElementById('filter-classroom').value;
    const lessonFilter = document.getElementById('filter-lesson').value;
    const searchQuery = document.getElementById('search-student').value.toLowerCase().trim();
    const list = document.getElementById('score-report-list');

    updateMissingStudentsView();

    const archiveBtn = document.getElementById('btn-archive-scores');
    if (archiveBtn) {
      if (lessonFilter) {
        archiveBtn.disabled = false;
        archiveBtn.classList.remove('hidden');
      } else {
        archiveBtn.disabled = true;
        archiveBtn.classList.add('hidden');
      }
    }

    let baseList = rawScores;
    if (scoreReportViewMode !== 'all') {
      const latestMap = {};
      rawScores.forEach(s => {
        const key = String(s.username || '').trim() + '_' + String(s.lesson || '').trim();
        if (!latestMap[key]) {
          latestMap[key] = s;
        }
      });
      baseList = Object.values(latestMap);
    }

    const prePassFiltered = baseList.filter(s => {
      const matchesClass = !classFilter || normalizeRoomStr(s.classroom) === normalizeRoomStr(classFilter);
      const matchesLesson = !lessonFilter || String(s.lesson).trim() === lessonFilter;
      const matchesName = !searchQuery || String(s.name).toLowerCase().includes(searchQuery) || String(s.username || '').toLowerCase().includes(searchQuery);
      return matchesClass && matchesLesson && matchesName;
    });

    const totalStudents = prePassFiltered.length;
    let sumScore = 0;
    let totalInfractions = 0;
    let passCount = 0;
    let failCount = 0;
    const lessonsSet = new Set();

    prePassFiltered.forEach(s => {
      sumScore += parseFloat(s.score) || 0;
      const ps = evaluateScorePassState(s);
      if (ps.state === 'pass') passCount++;
      else if (ps.state === 'fail') failCount++;
      if (s.status && (s.status.includes('ผิดกฎ') || s.status.includes('ทุจริต'))) {
        totalInfractions++;
      }
      if (s.lesson) {
        lessonsSet.add(s.lesson);
      }
    });

    const avgScore = totalStudents > 0 ? (sumScore / totalStudents).toFixed(2) : '0.00';
    const passPct = totalStudents > 0 ? ((passCount / totalStudents) * 100).toFixed(1) : '0.0';
    const failPct = totalStudents > 0 ? ((failCount / totalStudents) * 100).toFixed(1) : '0.0';

    document.getElementById('dash-total-students').innerText = totalStudents;
    document.getElementById('dash-avg-score').innerText = avgScore;
    document.getElementById('dash-total-infractions').innerText = totalInfractions;
    document.getElementById('dash-total-lessons').innerText = lessonsSet.size;

    const passCountEl = document.getElementById('dash-pass-count');
    const passRateEl = document.getElementById('dash-pass-rate');
    const failCountEl = document.getElementById('dash-fail-count');
    const failRateEl = document.getElementById('dash-fail-rate');
    const passPillEl = document.getElementById('score-pass-pill-count');
    const failPillEl = document.getElementById('score-fail-pill-count');
    if (passCountEl) passCountEl.innerText = String(passCount);
    if (passRateEl) passRateEl.innerText = `(${passPct}%)`;
    if (failCountEl) failCountEl.innerText = String(failCount);
    if (failRateEl) failRateEl.innerText = `(${failPct}%)`;
    if (passPillEl) passPillEl.innerText = String(passCount);
    if (failPillEl) failPillEl.innerText = String(failCount);

    const filtered = prePassFiltered.filter(s => {
      if (scorePassFilter === 'all') return true;
      return evaluateScorePassState(s).state === scorePassFilter;
    });

    window.currentPrePassScores = prePassFiltered;
    window.currentFilteredScores = filtered;
    updatePassFilterUI();

    if (filtered.length === 0) {
      const emptyMsg = scorePassFilter === 'pass'
        ? 'ไม่พบนักเรียนที่ผ่านเกณฑ์ตามตัวกรองนี้'
        : (scorePassFilter === 'fail' ? '🎉 ไม่พบนักเรียนที่ไม่ผ่านเกณฑ์ตามตัวกรองนี้' : 'ไม่พบข้อมูลที่ตรงกับตัวกรอง');
      list.innerHTML = `<tr><td colspan="7" class="text-center py-10 text-gray-500">${emptyMsg}</td></tr>`;
      return;
    }

    list.innerHTML = filtered.map((s, idx) => {
      const ps = evaluateScorePassState(s);
      const passLimit = ps.passLimit;
      let passBadge = '';
      if (ps.state === 'pass') {
        passBadge = `<span class="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-700 border border-emerald-200" title="เกณฑ์ผ่าน ${passLimit} คะแนน">✓ ผ่าน</span>`;
      } else if (ps.state === 'fail') {
        passBadge = `<span class="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-rose-100 text-rose-700 border border-rose-200" title="เกณฑ์ผ่าน ${passLimit} คะแนน">✗ ไม่ผ่าน</span>`;
      }
      const scoreColor = ps.state === 'fail' ? 'text-rose-600' : 'text-emerald-600';

      return `
      <tr class="hover:bg-gray-50 transition-colors">
        <td class="px-2.5 py-3 text-gray-500 whitespace-nowrap">
          <div class="text-xs font-medium">${escapeHTML(s.timestamp)}</div>
          <div class="text-[11px] text-purple-600 font-mono mt-0.5">⏱️ ${escapeHTML(s.timeSpent || '-')}</div>
        </td>
        <td class="px-2.5 py-3">
          <div class="font-semibold text-gray-800 leading-snug">${escapeHTML(s.name)}</div>
          <div class="text-[11px] text-gray-500 font-mono">${escapeHTML(s.username) || '-'}</div>
        </td>
        <td class="px-2.5 py-3 text-center text-gray-700 font-semibold whitespace-nowrap">${String(s.classroom || '').startsWith('ม.') ? escapeHTML(s.classroom) : ('ม.' + escapeHTML(s.classroom || '-'))}${s.number ? (' / ' + escapeHTML(s.number)) : ''}</td>
        <td class="px-2.5 py-3 text-blue-600"><span class="inline-block bg-blue-50 px-2 py-0.5 rounded-md text-[11px] font-semibold border border-blue-100 max-w-[170px] truncate" title="${escapeHTML(s.lesson) || 'ทั่วไป'}">${escapeHTML(s.lesson) || 'ทั่วไป'}</span></td>
        <td class="px-2.5 py-3 text-center">
          <div class="flex items-center justify-center gap-1.5">
            <span class="font-extrabold ${scoreColor} text-base sm:text-lg">${escapeHTML(s.score)}</span>
            ${passBadge}
          </div>
          ${passLimit !== null ? `<div class="text-[10px] text-gray-400 font-medium mt-0.5">เกณฑ์ ≥ ${passLimit}</div>` : ''}
          ${s.breakdown ? `
            <div class="flex flex-wrap justify-center gap-1 mt-1 text-[10px] font-bold">
              ${s.breakdown.choiceTotal > 0 ? `<span class="px-1.5 py-0.5 rounded bg-teal-50 text-teal-700 border border-teal-200 whitespace-nowrap">ปรนัย ${s.breakdown.choiceScore}/${s.breakdown.choiceTotal}</span>` : ''}
              ${s.breakdown.tfTotal > 0 ? `<span class="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap">ถูก/ผิด ${s.breakdown.tfScore}/${s.breakdown.tfTotal}</span>` : ''}
              ${s.breakdown.fillTotal > 0 ? `<span class="px-1.5 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200 whitespace-nowrap">เติมคำ ${s.breakdown.fillScore}/${s.breakdown.fillTotal}</span>` : ''}
            </div>
          ` : ''}
        </td>
        <td class="px-2.5 py-3 text-center">
          ${getStatusBadge(s.status, s.remarks)}
        </td>
        <td class="px-2.5 py-3 text-center whitespace-nowrap">
          <div class="inline-flex items-center justify-center gap-1.5">
            ${s.answerDetails ? `
              <button onclick="viewStudentAnswersByIndex(${idx})" class="px-2.5 py-1.5 border border-blue-200 bg-blue-50/70 hover:bg-blue-100 hover:border-blue-300 text-blue-600 font-bold rounded-xl text-xs transition-all inline-flex items-center gap-1 shadow-sm" title="ดูรายละเอียดและปรับคะแนนรายข้อ">
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
                ดูคำตอบ
              </button>
            ` : `
              <span class="text-xs text-gray-300 font-medium px-2">-</span>
            `}
            <button onclick="confirmDeleteStudentScore('${escapeHTML(s.lesson).replace(/'/g, "\\'")}', '${escapeHTML(s.username).replace(/'/g, "\\'")}', '${escapeHTML(s.timestamp).replace(/'/g, "\\'")}')" class="text-red-500 hover:text-red-700 p-1.5 rounded-lg hover:bg-red-50 border border-transparent hover:border-red-200 transition-colors" title="ลบประวัติการสอบเพื่อให้สอบใหม่ได้">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
            </button>
          </div>
        </td>
      </tr>
    `;
    }).join('');
  }

  function archiveCurrentLessonScores() {
    const lessonFilter = document.getElementById('filter-lesson').value;
    if (!lessonFilter) {
      return showPopup('ข้อผิดพลาด', 'กรุณาเลือกบทเรียนที่ต้องการย้ายลงคลังประวัติก่อน', 'warning');
    }

    showConfirm(
      'ย้ายคะแนนลงคลังประวัติ',
      `คุณต้องการย้ายคะแนนสอบทั้งหมดของบทเรียน "${lessonFilter}" ลงคลังประวัติใช่หรือไม่?\n\n• คะแนนสอบปัจจุบันในระบบของวิชานี้จะถูกเคลียร์และเริ่มรอบใหม่\n• ข้อมูลเดิมจะไม่หายไปไหน แต่จะถูกย้ายไปซ่อนไว้ในสเปรดชีตสำรอง`,
      () => {
        const btn = document.getElementById('btn-archive-scores');
        const originalText = btn.innerHTML;
        btn.disabled = true;
        btn.innerText = 'กำลังย้ายประวัติ...';

        google.script.run.withSuccessHandler(res => {
          btn.disabled = false;
          btn.innerHTML = originalText;
          if (res.success) {
            showPopup('สำเร็จ', res.message, 'success', () => {
              openScoreReport();
            });
          } else {
            showPopup('ไม่สำเร็จ', res.message || 'เกิดข้อผิดพลาดในการย้ายคลังประวัติ', 'error');
          }
        }).archiveLessonScores(currentUser.username, currentUser.password, lessonFilter);
      },
      null,
      'ย้ายลงคลัง',
      'ยกเลิก',
      'warning'
    );
  }

  function confirmDeleteStudentScore(lesson, studentUsername, timestamp) {
    showConfirm(
      'ลบประวัติคะแนนสอบ',
      `คุณต้องการลบประวัติคะแนนสอบของรหัส ${studentUsername} ในวิชา "${lesson}" ใช่หรือไม่?\n\n• ข้อมูลคะแนนบรรทัดนี้จะถูกลบออกจากสเปรดชีตถาวร\n• นักเรียนคนนี้จะสามารถกลับเข้าทำข้อสอบวิชานี้ใหม่ได้ทันที`,
      () => {
        google.script.run.withSuccessHandler(res => {
          if (res.success) {
            showPopup('ลบสำเร็จ', res.message, 'success', () => {
              openScoreReport();
              loadTeacherDashboard();
            });
          } else {
            showPopup('ไม่สำเร็จ', res.message || 'เกิดข้อผิดพลาดในการลบข้อมูล', 'error');
          }
        }).deleteStudentScore(currentUser.username, currentUser.password, lesson, studentUsername, timestamp);
      },
      null,
      'ลบข้อมูล',
      'ยกเลิก',
      'danger'
    );
  }

  let activeAnswerScoreRecord = null;

  function viewStudentAnswersByIndex(idx) {
    const s = window.currentFilteredScores ? window.currentFilteredScores[idx] : null;
    if (!s) return;
    activeAnswerScoreRecord = s;
    viewStudentAnswers(s.name, s.lesson, s.answerDetails, s.username, s.classroom, s.number, s.score);
  }

  function viewStudentAnswers(studentName, lessonName, answerDetailsStr, studentUsername, studentClassroom, studentNumber, scoreVal, keepScroll) {
    document.getElementById('answer-details-student-name').innerText = studentName;
    document.getElementById('answer-details-student-class').innerText = `ม.${studentClassroom} (เลขที่ ${studentNumber})`;
    document.getElementById('answer-details-student-id').innerText = studentUsername;
    document.getElementById('answer-details-score').innerText = `${scoreVal} คะแนน`;
    document.getElementById('answer-details-lesson').innerText = lessonName;
    
    const listContainer = document.getElementById('answer-details-list');
    const prevScrollTop = keepScroll ? listContainer.scrollTop : 0;
    listContainer.innerHTML = '';
    
    if (!answerDetailsStr || answerDetailsStr.trim() === '') {
      listContainer.innerHTML = `<div class="text-center py-12 text-gray-400 font-medium">ไม่พบรายละเอียดคำตอบ (ส่งก่อนมีระบบเก็บคำตอบละเอียด)</div>`;
    } else {
      try {
        const details = JSON.parse(answerDetailsStr);
        let html = '';
        details.forEach((item, idx) => {
          const isCorrect = item.isCorrect;
          const bgBorder = isCorrect ? 'bg-emerald-50/20 border-emerald-200' : 'bg-rose-50/10 border-rose-200';
          
          const badge = isCorrect 
            ? '<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-700 text-xs font-semibold"><svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4.5 12.75l6 6 9-13.5"></path></svg> ถูกต้อง</span>'
            : '<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-100 text-rose-700 text-xs font-semibold"><svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"></path></svg> ไม่ถูกต้อง</span>';

          let choicesHtml = '';
          const qType = item.type || (item.choices && item.choices.E ? 'choice5' : (item.choices ? 'choice4' : (item.answer === 'TRUE' || item.answer === 'FALSE' ? 'truefalse' : 'fill_in')));

          if (qType === 'choice4' || qType === 'choice5') {
            const keys = (qType === 'choice5') ? ['A', 'B', 'C', 'D', 'E'] : ['A', 'B', 'C', 'D'];
            choicesHtml = '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">';
            keys.forEach(key => {
              const text = item.choices ? item.choices[key] || '' : '';
              const cImg = item.choiceImages ? item.choiceImages[key] || '' : '';
              const isSelected = (String(item.answer).toUpperCase() === key);
              const isCorrectChoice = (String(item.correct).toUpperCase() === key);
              
              let borderClass = 'border-gray-200';
              let bgClass = 'bg-white';
              let textClass = 'text-gray-700';
              let circleBg = 'bg-gray-100 text-gray-600';
              
              if (item.isCorrect) {
                if (isSelected) {
                  borderClass = 'border-emerald-500 ring-2 ring-emerald-500/20';
                  bgClass = 'bg-emerald-50';
                  textClass = 'text-emerald-800 font-semibold';
                  circleBg = 'bg-emerald-500 text-white';
                }
              } else {
                if (isSelected) {
                  borderClass = 'border-rose-500 ring-2 ring-rose-500/20';
                  bgClass = 'bg-rose-50';
                  textClass = 'text-rose-800 font-semibold';
                  circleBg = 'bg-rose-500 text-white';
                } else if (isCorrectChoice) {
                  borderClass = 'border-emerald-500';
                  bgClass = 'bg-emerald-50/50';
                  textClass = 'text-emerald-800 font-semibold';
                  circleBg = 'bg-emerald-500 text-white';
                }
              }
              
              choicesHtml += `
                <div class="p-3 border rounded-2xl flex flex-col gap-2 ${borderClass} ${bgClass} transition-all">
                  <div class="flex items-center gap-3">
                    <span class="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${circleBg} flex-shrink-0">${key}</span>
                    <span class="text-xs sm:text-sm ${textClass}">${escapeHTML(text)}</span>
                  </div>
                  ${cImg ? `<div class="flex justify-center bg-white/80 p-1.5 rounded-xl border border-gray-200"><img src="${escapeHTML(cImg)}" class="max-h-20 object-contain rounded"></div>` : ''}
                </div>
              `;
            });
            choicesHtml += '</div>';
          } else if (qType === 'truefalse') {
            const studentAns = String(item.answer || '').toUpperCase();
            const correctAns = String(item.correct || '').toUpperCase();
            const isStudentTrue = (studentAns === 'TRUE' || studentAns === 'T' || studentAns === 'ถูก' || studentAns === 'ใช่');
            const isCorrectTrue = (correctAns === 'TRUE' || correctAns === 'T' || correctAns === 'ถูก' || correctAns === 'ใช่');

            choicesHtml = `
              <div class="grid grid-cols-2 gap-3 mt-3">
                <div class="p-3.5 rounded-2xl border flex items-center justify-center gap-2 text-xs sm:text-sm font-bold ${isStudentTrue ? (isCorrect ? 'bg-emerald-50 border-emerald-500 text-emerald-800 ring-2 ring-emerald-200' : 'bg-rose-50 border-rose-500 text-rose-800 ring-2 ring-rose-200') : (isCorrectTrue ? 'bg-emerald-50/50 border-emerald-400 text-emerald-700' : 'bg-white border-gray-200 text-gray-400 opacity-60')}">
                  <span>🟢 ถูก / ใช่ (TRUE)</span>
                  ${isStudentTrue ? '<span class="text-xs bg-white px-2 py-0.5 rounded-full border shadow-sm">(นร.เลือก)</span>' : ''}
                  ${!isStudentTrue && isCorrectTrue ? '<span class="text-xs text-emerald-600">(เฉลย)</span>' : ''}
                </div>
                <div class="p-3.5 rounded-2xl border flex items-center justify-center gap-2 text-xs sm:text-sm font-bold ${!isStudentTrue ? (isCorrect ? 'bg-emerald-50 border-emerald-500 text-emerald-800 ring-2 ring-emerald-200' : 'bg-rose-50 border-rose-500 text-rose-800 ring-2 ring-rose-200') : (!isCorrectTrue ? 'bg-emerald-50/50 border-emerald-400 text-emerald-700' : 'bg-white border-gray-200 text-gray-400 opacity-60')}">
                  <span>🔴 ผิด / ไม่ใช่ (FALSE)</span>
                  ${!isStudentTrue ? '<span class="text-xs bg-white px-2 py-0.5 rounded-full border shadow-sm">(นร.เลือก)</span>' : ''}
                  ${isStudentTrue && !isCorrectTrue ? '<span class="text-xs text-emerald-600">(เฉลย)</span>' : ''}
                </div>
              </div>
            `;
          } else if (qType === 'fill_in') {
            choicesHtml = `
              <div class="mt-3 p-4 rounded-2xl border ${isCorrect ? 'bg-emerald-50/40 border-emerald-200' : 'bg-rose-50/40 border-rose-200'} space-y-2 text-xs sm:text-sm">
                <div class="flex items-center gap-2">
                  <span class="font-bold text-gray-700">คำตอบของนักเรียน:</span>
                  <span class="font-mono px-3 py-1 rounded-xl font-bold ${isCorrect ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}">${escapeHTML(item.answer || '(ไม่ได้ตอบ)')}</span>
                </div>
                <div class="flex items-center gap-2">
                  <span class="font-bold text-gray-700">เฉลยที่ยอมรับ:</span>
                  <span class="font-mono bg-white px-3 py-1 rounded-xl border border-gray-200 font-semibold text-blue-700">${escapeHTML(item.correct)}</span>
                </div>
              </div>
            `;
          }

          const questionNumber = item.num || (idx + 1);
          const manualTag = item.manualOverride
            ? `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-100 text-amber-800 border border-amber-300 text-[11px] font-bold" title="ปรับคะแนนโดย ${escapeHTML(item.overriddenBy || 'ครูผู้สอน')}">✏️ ปรับโดยครู</span>`
            : '';
          const toggleBtn = activeAnswerScoreRecord
            ? (isCorrect
                ? `<button type="button" onclick="toggleTeacherAnswerGrade(${idx}, false, this)" class="px-2.5 py-1 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition-colors cursor-pointer" title="ปรับข้อนี้เป็นผิด (-1 คะแนน)">✗ ปรับเป็นผิด (-1)</button>`
                : `<button type="button" onclick="toggleTeacherAnswerGrade(${idx}, true, this)" class="px-2.5 py-1 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold transition-colors cursor-pointer" title="ปรับข้อนี้เป็นถูก (+1 คะแนน)">✓ ให้ถูก (+1)</button>`)
            : '';

          html += `
            <div class="p-5 border rounded-3xl shadow-sm ${bgBorder} bg-white flex flex-col gap-2">
              <div class="flex flex-wrap justify-between items-start gap-2.5">
                <p class="font-bold text-slate-800 text-sm sm:text-base leading-relaxed flex-1 min-w-[200px] whitespace-pre-wrap"><span class="text-blue-500 mr-1">${questionNumber}.</span>${escapeHTML(item.question)}</p>
                <div class="flex flex-wrap items-center gap-1.5 flex-shrink-0">
                  ${manualTag}
                  ${badge}
                  ${toggleBtn}
                </div>
              </div>
              ${item.imageUrl && item.imageUrl !== '' ? `<div class="mt-3 flex justify-center bg-gray-50 p-2 rounded-2xl border border-gray-100"><img src="${escapeHTML(item.imageUrl)}" class="max-h-36 object-contain rounded-xl" alt="รูปประกอบ"></div>` : ''}
              ${choicesHtml}
            </div>
          `;
        });
        listContainer.innerHTML = html;
        if (keepScroll) listContainer.scrollTop = prevScrollTop;
      } catch (e) {
        console.error("JSON parse failed for answers:", e);
        listContainer.innerHTML = `<div class="text-center py-12 text-gray-400 font-medium">ไม่สามารถโหลดรายละเอียดข้อมูลกระดาษคำตอบรูปแบบใหม่ได้ (${escapeHTML(e.message)})</div>`;
      }
    }
    
    const modal = document.getElementById('answer-details-modal');
    const content = document.getElementById('answer-details-content');
    if (modal.classList.contains('hidden')) {
      modal.classList.remove('hidden');
      setTimeout(() => {
        modal.classList.add('opacity-100');
        content.classList.remove('scale-95', 'opacity-0');
        content.classList.add('scale-100', 'opacity-100');
      }, 10);
    }
  }

  function toggleTeacherAnswerGrade(qIdx, newIsCorrect, btnEl) {
    if (!activeAnswerScoreRecord || !currentUser) return;
    const origText = btnEl ? btnEl.innerHTML : '';
    if (btnEl) {
      btnEl.disabled = true;
      btnEl.classList.add('opacity-60', 'cursor-wait');
      btnEl.innerHTML = '⏳ กำลังบันทึก...';
    }

    const rec = activeAnswerScoreRecord;
    google.script.run.withSuccessHandler(res => {
      if (!res || !res.success) {
        if (btnEl) {
          btnEl.disabled = false;
          btnEl.classList.remove('opacity-60', 'cursor-wait');
          btnEl.innerHTML = origText;
        }
        showPopup('ปรับคะแนนไม่สำเร็จ', (res && res.message) ? res.message : 'เกิดข้อผิดพลาดในการบันทึก', 'error');
        return;
      }

      // อัปเดตข้อมูลในหน่วยความจำทั้ง rec และ rawScores
      rec.score = String(res.newScore);
      rec.breakdown = res.breakdown;
      rec.answerDetails = res.answerDetails;
      rec.remarks = res.remarks;

      if (typeof rawScores !== 'undefined' && Array.isArray(rawScores)) {
        rawScores.forEach(item => {
          if (String(item.username).trim() === String(rec.username).trim() && String(item.timestamp).trim() === String(rec.timestamp).trim()) {
            item.score = String(res.newScore);
            item.breakdown = res.breakdown;
            item.answerDetails = res.answerDetails;
            item.remarks = res.remarks;
          }
        });
      }

      // อัปเดตหน้าต่างคำตอบ (คงตำแหน่งสกรอลล์) และอัปเดตตารางคะแนนด้านหลังทันที
      viewStudentAnswers(rec.name, rec.lesson, rec.answerDetails, rec.username, rec.classroom, rec.number, rec.score, true);
      if (typeof filterScores === 'function') filterScores();
    }).withFailureHandler(err => {
      if (btnEl) {
        btnEl.disabled = false;
        btnEl.classList.remove('opacity-60', 'cursor-wait');
        btnEl.innerHTML = origText;
      }
      showPopup('ข้อผิดพลาด', (err && err.message) ? err.message : 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้', 'error');
    }).updateStudentAnswerGrade(
      currentUser.username,
      currentUser.password,
      rec.lesson,
      rec.username,
      rec.timestamp,
      qIdx,
      newIsCorrect
    );
  }
  
  function closeAnswerDetailsModal() {
    const modal = document.getElementById('answer-details-modal');
    const content = document.getElementById('answer-details-content');
    modal.classList.remove('opacity-100');
    content.classList.remove('scale-100', 'opacity-100');
    content.classList.add('scale-95', 'opacity-0');
    setTimeout(() => {
      modal.classList.add('hidden');
    }, 300);
  }

  // ===== ระบบออกรายงานผลผ่าน / ไม่ผ่านเกณฑ์ (LINE / พิมพ์-PDF / Google Sheets / CSV) =====
  function buildPassFailReportData() {
    const classFilter = document.getElementById('filter-classroom')?.value || '';
    const lessonFilter = document.getElementById('filter-lesson')?.value || '';
    const uniqueLessonsInScores = [...new Set(rawScores.map(s => String(s.lesson || '').trim()).filter(Boolean))];
    const effectiveLesson = lessonFilter || (uniqueLessonsInScores.length === 1 ? uniqueLessonsInScores[0] : 'ทุกบทเรียน');

    const prePassList = Array.isArray(window.currentPrePassScores) ? window.currentPrePassScores : [];
    const filteredList = Array.isArray(window.currentFilteredScores) ? window.currentFilteredScores : prePassList;
    const includeMissing = (scorePassFilter === 'all' && scoreReportViewMode !== 'all');
    const missingList = includeMissing && Array.isArray(currentMissingStudents) ? currentMissingStudents : [];

    const sortByRoomAndNo = (a, b) => {
      const rA = String(a.room || '');
      const rB = String(b.room || '');
      if (rA !== rB) return rA.localeCompare(rB, 'th', { numeric: true });
      const nA = parseInt(a.number, 10);
      const nB = parseInt(b.number, 10);
      if (!isNaN(nA) && !isNaN(nB) && nA !== nB) return nA - nB;
      return String(a.name || '').localeCompare(String(b.name || ''), 'th');
    };

    const scoreRows = filteredList.map(s => {
      const ps = evaluateScorePassState(s);
      return {
        room: normalizeRoomStr(s.classroom) || 'ไม่ระบุห้อง',
        number: s.number || '-',
        studentId: String(s.username || '').trim() || '-',
        name: String(s.name || '').trim() || '-',
        lesson: String(s.lesson || effectiveLesson).trim(),
        score: s.score,
        passLimit: ps.passLimit !== null ? ps.passLimit : '-',
        state: ps.state,
        resultStatus: ps.label,
        note: `${s.timestamp || '-'}${s.status && s.status !== 'ปกติ' ? ' (' + s.status + ')' : ''}`
      };
    }).sort(sortByRoomAndNo);

    const missingRows = missingList.map(stu => ({
      room: normalizeRoomStr(stu.classroom || stu.className) || 'ไม่ระบุห้อง',
      number: stu.number || '-',
      studentId: String(stu.studentId || stu.id || stu.username || '').trim() || '-',
      name: String(stu.fullName || stu.name || `${stu.prefix || ''}${stu.firstName || ''} ${stu.lastName || ''}`).trim() || '-',
      lesson: effectiveLesson,
      score: '-',
      passLimit: '-',
      state: 'missing',
      resultStatus: 'ยังไม่สอบ',
      note: 'ยังไม่ได้ส่งข้อสอบ'
    })).sort(sortByRoomAndNo);

    // สถิติสรุปภาพรวม (คำนวณจากชุดข้อมูลของห้อง/บทเรียนที่เลือก)
    let passedTotal = 0;
    let failedTotal = 0;
    let scoreSum = 0;
    const roomMap = {};
    const ensureRoom = (rm) => {
      const key = rm || 'ไม่ระบุห้อง';
      if (!roomMap[key]) roomMap[key] = { room: key, tested: 0, passed: 0, failed: 0, missing: 0, sumScore: 0 };
      return roomMap[key];
    };

    prePassList.forEach(s => {
      const rm = normalizeRoomStr(s.classroom) || 'ไม่ระบุห้อง';
      const bucket = ensureRoom(rm);
      const val = parseFloat(s.score) || 0;
      const ps = evaluateScorePassState(s);
      bucket.tested++;
      bucket.sumScore += val;
      scoreSum += val;
      if (ps.state === 'pass') { bucket.passed++; passedTotal++; }
      else if (ps.state === 'fail') { bucket.failed++; failedTotal++; }
    });

    if (Array.isArray(currentMissingStudents)) {
      currentMissingStudents.forEach(stu => {
        const rm = normalizeRoomStr(stu.classroom || stu.className) || 'ไม่ระบุห้อง';
        ensureRoom(rm).missing++;
      });
    }

    const roomStats = Object.values(roomMap)
      .sort((a, b) => a.room.localeCompare(b.room, 'th', { numeric: true }))
      .map(r => ({
        room: r.room,
        tested: r.tested,
        passed: r.passed,
        failed: r.failed,
        missing: r.missing,
        passRate: r.tested > 0 ? ((r.passed / r.tested) * 100).toFixed(1) : '0.0',
        avgScore: r.tested > 0 ? (r.sumScore / r.tested).toFixed(2) : '0.00'
      }));

    const filterLabelMap = {
      all: 'ทั้งหมด (ผ่าน / ไม่ผ่าน / ยังไม่สอบ)',
      pass: 'เฉพาะผู้ผ่านเกณฑ์',
      fail: 'เฉพาะผู้ไม่ผ่านเกณฑ์'
    };

    const allRows = scorePassFilter === 'all' ? [...scoreRows, ...missingRows].sort(sortByRoomAndNo) : scoreRows;
    const testedTotal = prePassList.length;

    return {
      lessonLabel: effectiveLesson,
      classroomLabel: classFilter,
      passFilter: scorePassFilter,
      filterLabel: filterLabelMap[scorePassFilter] || 'ทั้งหมด',
      summary: {
        tested: testedTotal,
        passed: passedTotal,
        failed: failedTotal,
        missing: Array.isArray(currentMissingStudents) ? currentMissingStudents.length : 0,
        passRate: testedTotal > 0 ? ((passedTotal / testedTotal) * 100).toFixed(1) : '0.0',
        failRate: testedTotal > 0 ? ((failedTotal / testedTotal) * 100).toFixed(1) : '0.0',
        avgScore: testedTotal > 0 ? (scoreSum / testedTotal).toFixed(2) : '0.00'
      },
      roomStats,
      scoreRows,
      missingRows,
      rows: allRows
    };
  }

  function copyPassFailReportForLine() {
    const report = buildPassFailReportData();
    if (report.rows.length === 0) {
      return showPopup('ไม่มีข้อมูลสำหรับรายงาน', 'ไม่พบรายชื่อนักเรียนตามตัวกรองปัจจุบัน', 'info');
    }

    const scopeRoom = report.classroomLabel ? `ห้อง ม.${normalizeRoomStr(report.classroomLabel)}` : 'ทุกห้องเรียน';
    const nowStr = new Date().toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' });
    const lines = [
      `📊 รายงานผลคะแนนสอบ วิชา ${report.lessonLabel}`,
      `🏫 ${scopeRoom} | 🔎 ${report.filterLabel}`,
      `🕒 ข้อมูล ณ ${nowStr}`,
      `━━━━━━━━━━━━━━`,
      `✅ ผ่านเกณฑ์: ${report.summary.passed} คน (${report.summary.passRate}%)`,
      `❌ ไม่ผ่านเกณฑ์: ${report.summary.failed} คน (${report.summary.failRate}%)`,
      `📝 เข้าสอบแล้ว: ${report.summary.tested} คน | เฉลี่ย ${report.summary.avgScore} คะแนน`
    ];
    if (report.summary.missing > 0 && report.passFilter === 'all') {
      lines.push(`⏳ ยังไม่สอบ: ${report.summary.missing} คน`);
    }

    // จัดกลุ่มตามห้องเรียน
    const byRoom = {};
    report.rows.forEach(item => {
      if (!byRoom[item.room]) byRoom[item.room] = { pass: [], fail: [], missing: [], unknown: [] };
      if (item.state === 'pass') byRoom[item.room].pass.push(item);
      else if (item.state === 'fail') byRoom[item.room].fail.push(item);
      else if (item.state === 'missing') byRoom[item.room].missing.push(item);
      else byRoom[item.room].unknown.push(item);
    });

    Object.keys(byRoom).sort((a, b) => a.localeCompare(b, 'th', { numeric: true })).forEach(rm => {
      const grp = byRoom[rm];
      lines.push(`\n📌 ห้อง ม.${rm}`);
      if (grp.pass.length > 0 && (report.passFilter === 'all' || report.passFilter === 'pass')) {
        lines.push(`✅ ผ่านเกณฑ์ (${grp.pass.length} คน)`);
        grp.pass.forEach(it => lines.push(`  - เลขที่ ${it.number} ${it.name} (${it.score} คะแนน)`));
      }
      if (grp.fail.length > 0 && (report.passFilter === 'all' || report.passFilter === 'fail')) {
        lines.push(`❌ ไม่ผ่านเกณฑ์ (${grp.fail.length} คน)`);
        grp.fail.forEach(it => lines.push(`  - เลขที่ ${it.number} ${it.name} (${it.score}/${it.passLimit} คะแนน)`));
      }
      if (grp.unknown.length > 0 && report.passFilter === 'all') {
        lines.push(`📝 สอบแล้ว-ยังไม่ตั้งเกณฑ์ (${grp.unknown.length} คน)`);
        grp.unknown.forEach(it => lines.push(`  - เลขที่ ${it.number} ${it.name} (${it.score} คะแนน)`));
      }
      if (grp.missing.length > 0 && report.passFilter === 'all') {
        lines.push(`⏳ ยังไม่สอบ (${grp.missing.length} คน)`);
        grp.missing.forEach(it => lines.push(`  - เลขที่ ${it.number} ${it.name}`));
      }
    });

    const text = lines.join('\n');
    const doneMsg = `คัดลอกรายงานผล (${report.rows.length} รายการ) เรียบร้อยแล้ว สามารถนำไปวางใน LINE ได้เลย`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        showPopup('คัดลอกรายงานสำเร็จ', doneMsg, 'success');
      }).catch(() => {
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        try {
          document.execCommand('copy');
          showPopup('คัดลอกรายงานสำเร็จ', doneMsg, 'success');
        } catch (e) {
          showPopup('ไม่สามารถคัดลอกอัตโนมัติ', 'เบราว์เซอร์ไม่อนุญาตให้คัดลอก กรุณาลองใช้ปุ่มพิมพ์หรือส่งออก CSV แทน', 'warning');
        }
        document.body.removeChild(ta);
      });
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        showPopup('คัดลอกรายงานสำเร็จ', doneMsg, 'success');
      } catch (e) {
        showPopup('ไม่สามารถคัดลอกอัตโนมัติ', 'กรุณาลองใช้ปุ่มพิมพ์หรือส่งออก CSV แทน', 'warning');
      }
      document.body.removeChild(ta);
    }
  }

  function printPassFailReport() {
    const report = buildPassFailReportData();
    if (report.rows.length === 0) {
      return showPopup('ไม่มีข้อมูลสำหรับพิมพ์', 'ไม่พบรายชื่อนักเรียนตามตัวกรองปัจจุบัน', 'info');
    }

    const scopeRoom = report.classroomLabel ? `ห้อง ม.${normalizeRoomStr(report.classroomLabel)}` : 'ทุกห้องเรียน';
    const nowStr = new Date().toLocaleString('th-TH', { dateStyle: 'long', timeStyle: 'short' });

    const roomRowsHtml = report.roomStats.map(r => `
      <tr>
        <td style="text-align:center;font-weight:700;">ม.${escapeHTML(r.room)}</td>
        <td style="text-align:center;">${r.tested}</td>
        <td style="text-align:center;color:#15803d;font-weight:700;">${r.passed}</td>
        <td style="text-align:center;color:#b91c1c;font-weight:700;">${r.failed}</td>
        <td style="text-align:center;color:#b45309;font-weight:700;">${r.missing}</td>
        <td style="text-align:center;font-weight:700;">${r.passRate}%</td>
        <td style="text-align:center;">${r.avgScore}</td>
      </tr>
    `).join('');

    const detailRowsHtml = report.rows.map((it, i) => {
      let badgeBg = '#f1f5f9', badgeColor = '#334155', rowBg = '#ffffff';
      if (it.state === 'pass') { badgeBg = '#dcfce7'; badgeColor = '#166534'; rowBg = '#f0fdf4'; }
      else if (it.state === 'fail') { badgeBg = '#fee2e2'; badgeColor = '#991b1b'; rowBg = '#fef2f2'; }
      else if (it.state === 'missing') { badgeBg = '#fef3c7'; badgeColor = '#92400e'; rowBg = '#fffbeb'; }
      return `
        <tr style="background:${rowBg};">
          <td style="text-align:center;">${i + 1}</td>
          <td style="text-align:center;font-weight:600;">ม.${escapeHTML(it.room)}</td>
          <td style="text-align:center;">${escapeHTML(it.number)}</td>
          <td style="text-align:center;font-family:monospace;">${escapeHTML(it.studentId)}</td>
          <td style="font-weight:600;">${escapeHTML(it.name)}</td>
          <td>${escapeHTML(it.lesson)}</td>
          <td style="text-align:center;font-weight:700;">${escapeHTML(it.score)}</td>
          <td style="text-align:center;">${escapeHTML(it.passLimit)}</td>
          <td style="text-align:center;"><span style="display:inline-block;padding:2px 8px;border-radius:999px;background:${badgeBg};color:${badgeColor};font-weight:700;font-size:11px;">${escapeHTML(it.resultStatus)}</span></td>
        </tr>
      `;
    }).join('');

    const htmlDoc = `<!DOCTYPE html>
<html lang="th">
<head>
<meta charset="UTF-8">
<title>รายงานผลคะแนนสอบ - ${escapeHTML(report.lessonLabel)}</title>
<link href="https://fonts.googleapis.com/css2?family=Sarabun:wght@400;600;700;800&display=swap" rel="stylesheet">
<style>
  body { font-family: 'Sarabun', sans-serif; color: #0f172a; margin: 0; padding: 24px; background: #fff; font-size: 13px; }
  .toolbar { display:flex; justify-content:space-between; align-items:center; margin-bottom:18px; padding:12px 16px; background:#0f172a; color:#fff; border-radius:12px; }
  .btn-print { background:#10b981; color:#fff; border:none; padding:8px 18px; border-radius:8px; font-weight:700; cursor:pointer; font-family:inherit; font-size:14px; }
  .btn-print:hover { background:#059669; }
  h1 { margin: 0 0 4px; font-size: 20px; }
  .meta { color: #475569; margin-bottom: 14px; font-size: 13px; }
  .kpis { display:grid; grid-template-columns: repeat(5, 1fr); gap:10px; margin-bottom:18px; }
  .kpi { border:1px solid #cbd5e1; border-radius:10px; padding:10px; text-align:center; }
  .kpi .lbl { font-size:11px; color:#475569; font-weight:700; }
  .kpi .val { font-size:20px; font-weight:800; margin-top:2px; }
  h2 { font-size: 15px; margin: 18px 0 8px; padding-bottom:4px; border-bottom:2px solid #e2e8f0; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
  th, td { border: 1px solid #cbd5e1; padding: 6px 8px; }
  th { background: #1e293b; color: #fff; font-weight: 700; font-size: 12px; }
  @media print {
    body { padding: 0; }
    .no-print { display: none !important; }
    tr { page-break-inside: avoid; }
  }
</style>
</head>
<body>
  <div class="toolbar no-print">
    <div><strong>ตัวอย่างก่อนพิมพ์ / บันทึกเป็น PDF</strong> (เลือกปลายทางเป็น Save as PDF เพื่อบันทึกไฟล์)</div>
    <button class="btn-print" onclick="window.print()">🖨️ พิมพ์ / บันทึกเป็น PDF</button>
  </div>
  <h1>📊 รายงานผลการสอบ (ผ่าน / ไม่ผ่านเกณฑ์)</h1>
  <div class="meta">
    <strong>บทเรียน:</strong> ${escapeHTML(report.lessonLabel)} &nbsp;|&nbsp;
    <strong>ขอบเขต:</strong> ${escapeHTML(scopeRoom)} &nbsp;|&nbsp;
    <strong>ตัวกรอง:</strong> ${escapeHTML(report.filterLabel)} &nbsp;|&nbsp;
    <strong>วันที่ออกรายงาน:</strong> ${escapeHTML(nowStr)}
  </div>
  <div class="kpis">
    <div class="kpi"><div class="lbl">เข้าสอบแล้ว</div><div class="val">${report.summary.tested} คน</div></div>
    <div class="kpi" style="background:#f0fdf4;border-color:#86efac;"><div class="lbl" style="color:#166534;">✓ ผ่านเกณฑ์</div><div class="val" style="color:#15803d;">${report.summary.passed} (${report.summary.passRate}%)</div></div>
    <div class="kpi" style="background:#fef2f2;border-color:#fca5a5;"><div class="lbl" style="color:#991b1b;">✗ ไม่ผ่านเกณฑ์</div><div class="val" style="color:#b91c1c;">${report.summary.failed} (${report.summary.failRate}%)</div></div>
    <div class="kpi" style="background:#fffbeb;border-color:#fcd34d;"><div class="lbl" style="color:#92400e;">⏳ ยังไม่สอบ</div><div class="val" style="color:#b45309;">${report.summary.missing} คน</div></div>
    <div class="kpi"><div class="lbl">คะแนนเฉลี่ย</div><div class="val">${report.summary.avgScore}</div></div>
  </div>
  ${report.roomStats.length > 0 ? `
    <h2>สรุปสถิติรายห้องเรียน</h2>
    <table>
      <thead>
        <tr><th>ห้องเรียน</th><th>เข้าสอบ</th><th>ผ่านเกณฑ์</th><th>ไม่ผ่านเกณฑ์</th><th>ยังไม่สอบ</th><th>อัตราผ่าน</th><th>คะแนนเฉลี่ย</th></tr>
      </thead>
      <tbody>${roomRowsHtml}</tbody>
    </table>
  ` : ''}
  <h2>รายชื่อนักเรียนและผลการประเมิน (${report.rows.length} รายการ)</h2>
  <table>
    <thead>
      <tr>
        <th style="width:42px;">ลำดับ</th>
        <th style="width:68px;">ห้อง</th>
        <th style="width:52px;">เลขที่</th>
        <th style="width:92px;">รหัสนักเรียน</th>
        <th>ชื่อ - นามสกุล</th>
        <th>บทเรียน</th>
        <th style="width:64px;">คะแนน</th>
        <th style="width:64px;">เกณฑ์ผ่าน</th>
        <th style="width:96px;">ผลการประเมิน</th>
      </tr>
    </thead>
    <tbody>${detailRowsHtml}</tbody>
  </table>
</body>
</html>`;

    const win = window.open('', '_blank');
    if (win) {
      win.document.open();
      win.document.write(htmlDoc);
      win.document.close();
      setTimeout(() => { try { win.focus(); win.print(); } catch (e) {} }, 450);
    } else {
      // Fallback กรณีเบราว์เซอร์บล็อก Pop-up: ดาวน์โหลดเป็นไฟล์ HTML พร้อมพิมพ์
      const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `รายงานผลสอบ_${report.lessonLabel.replace(/[\\/:*?"<>|]/g, '-')}.html`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showPopup('ดาวน์โหลดหน้าพิมพ์แล้ว', 'เบราว์เซอร์บล็อกหน้าต่างป๊อปอัป ระบบจึงดาวน์โหลดไฟล์รายงาน (.html) ให้แทน สามารถเปิดไฟล์แล้วกดพิมพ์/บันทึกเป็น PDF ได้เลยครับ', 'info');
    }
  }

  function exportPassFailReportToGoogleSheet() {
    const report = buildPassFailReportData();
    if (report.rows.length === 0) {
      return showPopup('ไม่มีข้อมูลสำหรับบันทึก', 'ไม่พบรายชื่อนักเรียนตามตัวกรองปัจจุบัน', 'info');
    }

    const btn = document.getElementById('btn-export-report-sheet');
    const origHtml = btn ? btn.innerHTML : '';
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<span>⏳</span><span>กำลังบันทึกลงชีต...</span>';
    }

    google.script.run
      .withSuccessHandler(res => {
        if (btn) { btn.disabled = false; btn.innerHTML = origHtml; }
        if (res && res.success) {
          showPopup(
            'บันทึกรายงานลง Google Sheets สำเร็จ',
            `${res.message}\n\nสามารถเปิดดูได้ในแท็บ "${res.sheetName}" ของไฟล์ Google Sheets ทันที (อัปเดตทับข้อมูลเดิมอัตโนมัติ)`,
            'success'
          );
        } else {
          showPopup('บันทึกไม่สำเร็จ', (res && res.message) || 'ไม่สามารถสร้างแท็บรายงานใน Google Sheets ได้', 'error');
        }
      })
      .withFailureHandler(err => {
        if (btn) { btn.disabled = false; btn.innerHTML = origHtml; }
        handleServerError(err);
      })
      .exportPassFailReportToSheet(currentUser.username, currentUser.password, {
        lessonLabel: report.lessonLabel,
        classroomLabel: report.classroomLabel,
        filterLabel: report.filterLabel,
        summary: report.summary,
        roomStats: report.roomStats,
        rows: report.rows
      });
  }

  function exportScoresToCSV() {
    const classFilter = document.getElementById('filter-classroom').value;
    const lessonFilter = document.getElementById('filter-lesson').value;
    const filtered = Array.isArray(window.currentFilteredScores) ? window.currentFilteredScores : [];

    if (filtered.length === 0) {
      return showPopup('ข้อมูลว่างเปล่า', 'ไม่มีข้อมูลคะแนนที่จะส่งออกตามตัวกรองปัจจุบัน', 'warning');
    }

    let csvContent = '\uFEFF';
    csvContent += 'วันเวลาที่สอบ,รหัสนักเรียน,ชื่อ - นามสกุล,ชั้น/ห้อง,เลขที่,บทเรียน,คะแนนรวม,เกณฑ์ผ่าน,ผลการประเมิน,คะแนนปรนัย,คะแนนถูก/ผิด,คะแนนเติมคำตอบ,เวลาที่ใช้,สถานะ,หมายเหตุ\n';

    filtered.forEach(s => {
      const bd = s.breakdown || {};
      const ps = evaluateScorePassState(s);
      const rmDisp = String(s.classroom || '').startsWith('ม.') ? s.classroom : ('ม.' + (s.classroom || '-'));
      const row = [
        s.timestamp,
        s.username,
        s.name,
        rmDisp,
        s.number,
        s.lesson,
        s.score,
        ps.passLimit !== null ? ps.passLimit : '-',
        ps.label,
        bd.choiceScore !== undefined ? bd.choiceScore : '',
        bd.tfScore !== undefined ? bd.tfScore : '',
        bd.fillScore !== undefined ? bd.fillScore : '',
        s.timeSpent || '-',
        s.status || 'ปกติ',
        s.remarks || 'ส่งปกติ'
      ].map(val => {
        let text = String(val).replace(/"/g, '""');
        if (text.includes(',') || text.includes('\n') || text.includes('"')) {
          text = `"${text}"`;
        }
        return text;
      }).join(',');
      csvContent += row + '\n';
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    let filename = 'รายงานคะแนนสอบ';
    if (lessonFilter) filename += `_${lessonFilter}`;
    if (classFilter) filename += `_ม.${normalizeRoomStr(classFilter).replace('/', '_')}`;
    if (scorePassFilter === 'pass') filename += '_ผ่านเกณฑ์';
    else if (scorePassFilter === 'fail') filename += '_ไม่ผ่านเกณฑ์';
    filename += '.csv';

    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  function closeScoreReport() {
    const modal = document.getElementById('score-report-modal');
    const content = document.getElementById('score-report-content');
    modal.classList.remove('opacity-100');
    content.classList.remove('scale-100', 'opacity-100');
    content.classList.add('scale-95', 'opacity-0');
    setTimeout(() => modal.classList.add('hidden'), 300);
  }

  // ==========================================
  // 6. Registration Requests (Admin)
  // ==========================================
  let adminTeacherAccounts = [];
  let adminActiveTab = 'accounts';

  function switchAdminAccountTab(tab) {
    adminActiveTab = tab;
    const accBtn = document.getElementById('admin-tab-accounts');
    const penBtn = document.getElementById('admin-tab-pending');
    const accPanel = document.getElementById('admin-panel-accounts');
    const penPanel = document.getElementById('admin-panel-pending');
    if (!accBtn || !penBtn || !accPanel || !penPanel) return;

    if (tab === 'accounts') {
      accBtn.className = 'flex-1 py-2.5 px-3 rounded-lg bg-slate-900 text-white shadow-sm transition-all flex items-center justify-center gap-2';
      penBtn.className = 'flex-1 py-2.5 px-3 rounded-lg text-slate-600 hover:text-slate-900 transition-all flex items-center justify-center gap-2';
      accPanel.classList.remove('hidden');
      penPanel.classList.add('hidden');
    } else {
      penBtn.className = 'flex-1 py-2.5 px-3 rounded-lg bg-slate-900 text-white shadow-sm transition-all flex items-center justify-center gap-2';
      accBtn.className = 'flex-1 py-2.5 px-3 rounded-lg text-slate-600 hover:text-slate-900 transition-all flex items-center justify-center gap-2';
      penPanel.classList.remove('hidden');
      accPanel.classList.add('hidden');
    }
  }

  function generateRandomPassTo(inputId) {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
    let pass = '';
    for (let i = 0; i < 6; i++) {
      pass += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    const el = document.getElementById(inputId);
    if (el) {
      el.value = pass;
      el.focus();
    }
  }

  function copyTextFromInput(inputId) {
    const el = document.getElementById(inputId);
    if (!el || !el.value.trim()) return showFloatingToast('ยังไม่มีรหัสผ่านให้คัดลอก', 'warning');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(el.value.trim()).then(() => {
        showFloatingToast('คัดลอกรหัสผ่านแล้ว: ' + el.value.trim(), 'success');
      }).catch(() => {
        el.select();
        document.execCommand('copy');
        showFloatingToast('คัดลอกรหัสผ่านแล้ว', 'success');
      });
    } else {
      el.select();
      document.execCommand('copy');
      showFloatingToast('คัดลอกรหัสผ่านแล้ว', 'success');
    }
  }

  function toggleAdminCreateAccountForm(forceState) {
    const box = document.getElementById('admin-create-account-box');
    if (!box) return;
    if (forceState === false) box.classList.add('hidden');
    else if (forceState === true) box.classList.remove('hidden');
    else box.classList.toggle('hidden');
  }

  function openRegistrationRequests() {
    const modal = document.getElementById('registration-requests-modal');
    const content = document.getElementById('registration-requests-content');
    const accList = document.getElementById('admin-accounts-list');
    const reqList = document.getElementById('registration-requests-list');

    if (accList) accList.innerHTML = `<div class="flex justify-center items-center py-10"><div class="animate-spin rounded-full h-7 w-7 border-b-2 border-teal-600"></div><span class="ml-3 text-slate-500">กำลังโหลดรายชื่อบัญชีครู...</span></div>`;
    if (reqList) reqList.innerHTML = `<div class="flex justify-center items-center py-10"><div class="animate-spin rounded-full h-7 w-7 border-b-2 border-rose-600"></div><span class="ml-3 text-slate-500">กำลังโหลดคำขอ...</span></div>`;

    switchAdminAccountTab('accounts');
    toggleAdminCreateAccountForm(false);

    modal.classList.remove('hidden');
    setTimeout(() => {
      modal.classList.add('opacity-100');
      content.classList.remove('scale-95', 'opacity-0');
      content.classList.add('scale-100', 'opacity-100');
    }, 10);

    loadAdminAccountsAndRequests();
  }

  function loadAdminAccountsAndRequests() {
    const accList = document.getElementById('admin-accounts-list');
    const reqList = document.getElementById('registration-requests-list');

    google.script.run.withSuccessHandler(accounts => {
      if (accounts && accounts.error) {
        if (accList) accList.innerHTML = `<p class="text-center text-rose-500 py-10">${escapeHTML(accounts.error)}</p>`;
        return;
      }
      adminTeacherAccounts = Array.isArray(accounts) ? accounts : [];
      const badge = document.getElementById('admin-accounts-count-badge');
      if (badge) badge.innerText = adminTeacherAccounts.length;
      renderAdminAccountsList();
    }).withFailureHandler(err => {
      if (accList) accList.innerHTML = `<p class="text-center text-rose-500 py-10">${escapeHTML(err.message || 'โหลดข้อมูลไม่สำเร็จ')}</p>`;
    }).getAllTeacherAccounts(currentUser.username, currentUser.password);

    google.script.run.withSuccessHandler(requests => {
      if (requests && requests.error) {
        if (reqList) reqList.innerHTML = `<p class="text-center text-rose-500 py-10">${escapeHTML(requests.error)}</p>`;
        return;
      }
      const listArr = Array.isArray(requests) ? requests : [];
      const badge = document.getElementById('admin-pending-count-badge');
      if (badge) badge.innerText = listArr.length;

      if (listArr.length === 0) {
        if (reqList) reqList.innerHTML = '<p class="text-center text-slate-500 py-10">ไม่มีคำขอลงทะเบียนที่รอการอนุมัติ</p>';
        return;
      }
      let html = listArr.map(req => `
        <div id="request-row-${escapeHTML(req.username)}" class="flex flex-col sm:flex-row items-start sm:items-center justify-between p-3.5 bg-slate-50 rounded-xl border border-slate-200 gap-3">
          <div class="min-w-0">
            <p class="font-bold text-slate-800">${escapeHTML(req.fullname || req.username)}</p>
            <p class="text-xs text-slate-500 mt-0.5">ชื่อผู้ใช้: <span class="font-mono text-slate-700 font-semibold">${escapeHTML(req.username)}</span> • ส่งคำขอเมื่อ: ${escapeHTML(req.timestamp)}</p>
          </div>
          <div class="flex gap-2 shrink-0 w-full sm:w-auto">
            <button onclick="approveRegistration('${escapeHTML(req.username).replace(/'/g, "\\'")}', this)" class="flex-1 sm:flex-none bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors">อนุมัติ</button>
            <button onclick="rejectRegistration('${escapeHTML(req.username).replace(/'/g, "\\'")}', this)" class="flex-1 sm:flex-none bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors">ปฏิเสธ</button>
          </div>
        </div>
      `).join('');
      if (reqList) reqList.innerHTML = html;
    }).getPendingRegistrations(currentUser.username, currentUser.password);
  }

  function renderAdminAccountsList() {
    const accList = document.getElementById('admin-accounts-list');
    if (!accList) return;
    const query = (document.getElementById('admin-accounts-search')?.value || '').trim().toLowerCase();

    const filtered = adminTeacherAccounts.filter(acc => {
      if (!query) return true;
      return String(acc.name || '').toLowerCase().includes(query) || String(acc.username || '').toLowerCase().includes(query);
    });

    if (filtered.length === 0) {
      accList.innerHTML = '<p class="text-center text-slate-500 py-10">ไม่พบบัญชีครูที่ตรงกับคำค้นหา</p>';
      return;
    }

    accList.innerHTML = filtered.map((acc, idx) => {
      const isSelf = acc.username === currentUser.username;
      const isAdmin = acc.role === 'admin';
      const isSuspended = acc.status === 'suspended';
      const safeU = escapeHTML(acc.username).replace(/'/g, "\\'");

      return `
        <div class="p-3.5 sm:p-4 rounded-2xl border ${isSuspended ? 'bg-rose-50/40 border-rose-200' : 'bg-slate-50 border-slate-200'} space-y-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2.5">
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <span class="font-extrabold text-slate-900 text-sm sm:text-base">${escapeHTML(acc.name)}</span>
                <span class="px-2 py-0.5 rounded-md text-[11px] font-bold border ${isAdmin ? 'bg-amber-100 text-amber-800 border-amber-200' : 'bg-teal-50 text-teal-700 border-teal-200'}">${isAdmin ? '🛡️ Admin' : '👨‍🏫 ครูผู้สอน'}</span>
                <span class="px-2 py-0.5 rounded-md text-[11px] font-bold border ${isSuspended ? 'bg-rose-100 text-rose-700 border-rose-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}">${isSuspended ? '⏸️ ระงับชั่วคราว' : '✅ ปกติ'}</span>
                ${isSelf ? '<span class="px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">บัญชีของคุณ</span>' : ''}
              </div>
              <p class="text-xs text-slate-500 mt-0.5">ชื่อผู้ใช้: <span class="font-mono font-bold text-slate-700">${escapeHTML(acc.username)}</span></p>
            </div>

            <div class="flex flex-wrap items-center gap-1.5 flex-shrink-0">
              <button type="button" onclick="toggleAdminSubPanel('admin-edit-box-${idx}')" class="px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold transition-colors">✏️ แก้ไข</button>
              <button type="button" onclick="toggleAdminSubPanel('admin-reset-box-${idx}')" class="px-2.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 text-xs font-bold transition-colors">🔑 รีเซ็ตรหัส</button>
              ${!isSelf ? `
                <button type="button" onclick="toggleSuspendTeacherAccount('${safeU}', '${isSuspended ? 'active' : 'suspended'}', this)" class="px-2.5 py-1.5 rounded-xl ${isSuspended ? 'bg-emerald-50 hover:bg-emerald-100 border-emerald-200 text-emerald-700' : 'bg-slate-100 hover:bg-amber-50 border-slate-200 text-slate-700'} border text-xs font-bold transition-colors">
                  ${isSuspended ? '▶️ เปิดใช้งาน' : '⏸️ ระงับ'}
                </button>
                <button type="button" onclick="confirmDeleteTeacherAccount('${safeU}', '${escapeHTML(acc.name).replace(/'/g, "\\'")}')" class="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-bold transition-colors">🗑️ ลบ</button>
              ` : ''}
            </div>
          </div>

          <!-- Inline Edit Panel -->
          <div id="admin-edit-box-${idx}" class="hidden pt-2.5 border-t border-slate-200 flex flex-wrap items-center gap-2 text-xs">
            <input type="text" id="admin-edit-name-${idx}" value="${escapeHTML(acc.name)}" placeholder="ชื่อ - นามสกุล" class="flex-1 min-w-[160px] px-3 py-1.5 rounded-xl border border-slate-300 bg-white">
            <select id="admin-edit-role-${idx}" ${isSelf ? 'disabled' : ''} class="px-3 py-1.5 rounded-xl border border-slate-300 bg-white font-semibold disabled:opacity-50">
              <option value="teacher" ${!isAdmin ? 'selected' : ''}>ครูผู้สอน (teacher)</option>
              <option value="admin" ${isAdmin ? 'selected' : ''}>ผู้ดูแลระบบ (admin)</option>
            </select>
            <button type="button" onclick="submitAdminEditTeacher('${safeU}', ${idx}, this)" class="px-3.5 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold">บันทึก</button>
          </div>

          <!-- Inline Reset Password Panel -->
          <div id="admin-reset-box-${idx}" class="hidden pt-2.5 border-t border-slate-200 flex flex-wrap items-center gap-2 text-xs">
            <input type="text" id="admin-reset-pass-${idx}" placeholder="กรอกรหัสผ่านใหม่ (อย่างน้อย 4 ตัว)" class="flex-1 min-w-[160px] px-3 py-1.5 rounded-xl border border-amber-300 bg-white font-mono">
            <button type="button" onclick="generateRandomPassTo('admin-reset-pass-${idx}')" class="px-2.5 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold">🎲 สุ่มรหัส</button>
            <button type="button" onclick="copyTextFromInput('admin-reset-pass-${idx}')" class="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 font-bold">📋 คัดลอก</button>
            <button type="button" onclick="submitAdminResetPassword('${safeU}', ${idx}, this)" class="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold">บันทึกรหัสใหม่</button>
          </div>
        </div>
      `;
    }).join('');
  }

  function toggleAdminSubPanel(id) {
    const el = document.getElementById(id);
    if (el) el.classList.toggle('hidden');
  }

  function submitAdminCreateTeacher() {
    const fullName = (document.getElementById('admin-new-fullname')?.value || '').trim();
    const username = (document.getElementById('admin-new-username')?.value || '').trim();
    const password = (document.getElementById('admin-new-password')?.value || '').trim();
    const role = document.getElementById('admin-new-role')?.value || 'teacher';

    if (!fullName || !username || !password) {
      return showPopup('ข้อมูลไม่ครบถ้วน', 'กรุณากรอกชื่อ-นามสกุล ชื่อผู้ใช้ และรหัสผ่านให้ครบ', 'warning');
    }
    if (password.length < 4) {
      return showPopup('รหัสผ่านสั้นเกินไป', 'รหัสผ่านต้องมีอย่างน้อย 4 ตัวอักษร', 'warning');
    }

    const btn = document.getElementById('btn-admin-create-submit');
    const orig = btn.innerText;
    btn.disabled = true;
    btn.innerText = 'กำลังบันทึก...';

    google.script.run.withSuccessHandler(res => {
      btn.disabled = false;
      btn.innerText = orig;
      if (res && res.success) {
        document.getElementById('admin-new-fullname').value = '';
        document.getElementById('admin-new-username').value = '';
        document.getElementById('admin-new-password').value = '';
        toggleAdminCreateAccountForm(false);
        loadAdminAccountsAndRequests();
        showFloatingToast(res.message || 'เพิ่มบัญชีสำเร็จ', 'success');
      } else {
        showPopup('เพิ่มบัญชีไม่สำเร็จ', (res && res.message) || 'เกิดข้อผิดพลาด', 'error');
      }
    }).withFailureHandler(err => {
      btn.disabled = false;
      btn.innerText = orig;
      handleServerError(err);
    }).createTeacherAccount(currentUser.username, currentUser.password, username, password, fullName, role);
  }

  function submitAdminEditTeacher(targetUser, idx, btn) {
    const newName = (document.getElementById(`admin-edit-name-${idx}`)?.value || '').trim();
    const newRole = document.getElementById(`admin-edit-role-${idx}`)?.value || 'teacher';
    if (!newName) return showPopup('ข้อมูลไม่ครบ', 'กรุณาระบุชื่อ-นามสกุล', 'warning');

    const orig = btn.innerText;
    btn.disabled = true;
    btn.innerText = '...';

    google.script.run.withSuccessHandler(res => {
      btn.disabled = false;
      btn.innerText = orig;
      if (res && res.success) {
        loadAdminAccountsAndRequests();
        showFloatingToast(res.message || 'อัปเดตสำเร็จ', 'success');
      } else {
        showPopup('อัปเดตไม่สำเร็จ', (res && res.message) || 'เกิดข้อผิดพลาด', 'error');
      }
    }).withFailureHandler(err => {
      btn.disabled = false;
      btn.innerText = orig;
      handleServerError(err);
    }).updateTeacherAccount(currentUser.username, currentUser.password, targetUser, newName, newRole, null);
  }

  function toggleSuspendTeacherAccount(targetUser, nextStatus, btn) {
    const orig = btn.innerText;
    btn.disabled = true;
    btn.innerText = '...';

    google.script.run.withSuccessHandler(res => {
      btn.disabled = false;
      btn.innerText = orig;
      if (res && res.success) {
        loadAdminAccountsAndRequests();
        showFloatingToast(nextStatus === 'suspended' ? `ระงับบัญชี ${targetUser} ชั่วคราวแล้ว` : `เปิดใช้งานบัญชี ${targetUser} แล้ว`, 'success');
      } else {
        showPopup('ดำเนินการไม่สำเร็จ', (res && res.message) || 'เกิดข้อผิดพลาด', 'error');
      }
    }).withFailureHandler(err => {
      btn.disabled = false;
      btn.innerText = orig;
      handleServerError(err);
    }).updateTeacherAccount(currentUser.username, currentUser.password, targetUser, null, null, nextStatus);
  }

  function submitAdminResetPassword(targetUser, idx, btn) {
    const newPass = (document.getElementById(`admin-reset-pass-${idx}`)?.value || '').trim();
    if (newPass.length < 4) return showPopup('รหัสผ่านสั้นเกินไป', 'กรุณาระบุรหัสผ่านใหม่อย่างน้อย 4 ตัวอักษร', 'warning');

    const orig = btn.innerText;
    btn.disabled = true;
    btn.innerText = '...';

    google.script.run.withSuccessHandler(res => {
      btn.disabled = false;
      btn.innerText = orig;
      if (res && res.success) {
        showPopup('รีเซ็ตรหัสผ่านสำเร็จ', `ตั้งรหัสผ่านใหม่ของบัญชี "${targetUser}" เป็น:\n\n${newPass}\n\nสามารถแจ้งรหัสผ่านนี้ให้ครูผู้สอนใช้เข้าสู่ระบบได้ทันที`, 'success');
        toggleAdminSubPanel(`admin-reset-box-${idx}`);
      } else {
        showPopup('รีเซ็ตรหัสไม่สำเร็จ', (res && res.message) || 'เกิดข้อผิดพลาด', 'error');
      }
    }).withFailureHandler(err => {
      btn.disabled = false;
      btn.innerText = orig;
      handleServerError(err);
    }).adminResetTeacherPassword(currentUser.username, currentUser.password, targetUser, newPass);
  }

  function confirmDeleteTeacherAccount(targetUser, displayName) {
    showConfirm(
      'ยืนยันลบบัญชีครูผู้สอน',
      `ต้องการลบบัญชี "${displayName}" (${targetUser}) ออกจากระบบใช่หรือไม่?\n\nหมายเหตุ: ข้อสอบและบทเรียนที่ครูคนนี้สร้างไว้จะยังคงอยู่ครบทั้งหมด`,
      'danger',
      () => {
        google.script.run.withSuccessHandler(res => {
          if (res && res.success) {
            loadAdminAccountsAndRequests();
            showFloatingToast(res.message || 'ลบบัญชีเรียบร้อยแล้ว', 'success');
          } else {
            showPopup('ลบบัญชีไม่สำเร็จ', (res && res.message) || 'เกิดข้อผิดพลาด', 'error');
          }
        }).withFailureHandler(handleServerError).deleteTeacherAccount(currentUser.username, currentUser.password, targetUser);
      }
    );
  }

  function closeRegistrationRequests() {
    const modal = document.getElementById('registration-requests-modal');
    const content = document.getElementById('registration-requests-content');
    modal.classList.remove('opacity-100');
    content.classList.remove('scale-100', 'opacity-100');
    content.classList.add('scale-95', 'opacity-0');
    setTimeout(() => modal.classList.add('hidden'), 300);
  }

  function approveRegistration(username, btn) {
    btn.innerText = '...';
    btn.disabled = true;
    google.script.run.withSuccessHandler(res => {
      if (res.success) {
        showFloatingToast(`อนุมัติบัญชี ${username} เรียบร้อยแล้ว`, 'success');
        loadAdminAccountsAndRequests();
      } else {
        showPopup('เกิดข้อผิดพลาด', res.message, 'error');
        btn.innerText = 'อนุมัติ';
        btn.disabled = false;
      }
    }).approveRegistration(currentUser.username, currentUser.password, username);
  }

  function rejectRegistration(username, btn) {
    btn.innerText = '...';
    btn.disabled = true;
    google.script.run.withSuccessHandler(res => {
      if (res.success) {
        showFloatingToast(`ปฏิเสธคำขอของ ${username} แล้ว`, 'info');
        loadAdminAccountsAndRequests();
      } else {
        showPopup('เกิดข้อผิดพลาด', res.message, 'error');
        btn.innerText = 'ปฏิเสธ';
        btn.disabled = false;
      }
    }).rejectRegistration(currentUser.username, currentUser.password, username);
  }

  // ==========================================
  // 7. JSON Export & Backup Recovery
  // ==========================================
  function downloadQuestionsJson() {
    showPopup('กำลังเตรียมข้อมูล', 'กำลังส่งออกข้อมูลคลังข้อสอบเป็น JSON...', 'info');
    google.script.run.withSuccessHandler(questions => {
      if (!questions || questions.error) {
        return showPopup('เกิดข้อผิดพลาด', (questions && questions.error) || 'ไม่สามารถดึงข้อมูลข้อสอบได้', 'error');
      }
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(questions, null, 2));
      const link = document.createElement('a');
      link.setAttribute("href", dataStr);
      link.setAttribute("download", "questions.json");
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showPopup('ส่งออกสำเร็จ', 'ดาวน์โหลดไฟล์ questions.json เรียบร้อยแล้ว สามารถนำไปวางบน GitHub ได้ทันที', 'success');
    }).exportQuestionsJson(currentUser.username, currentUser.password);
  }

  function openVerifyBackupModal() {
    const code = prompt("กรุณาวาง 'รหัสผลสอบสำรอง' ของนักเรียนที่คัดลอกส่งมาในแชท:");
    if (!code || code.trim() === '') return;
    
    showPopup('กำลังประมวลผล', 'กำลังถอดรหัสและบันทึกคะแนน...', 'info');
    google.script.run.withSuccessHandler(res => {
      if (res && res.success) {
        showPopup('บันทึกสำเร็จ', res.message, 'success');
        loadTeacherDashboard();
      } else {
        showPopup('เกิดข้อผิดพลาด', (res && res.message) || 'ถอดรหัสไม่สำเร็จ', 'error');
      }
    }).submitBackupScoreCode(currentUser.username, currentUser.password, code.trim());
  }

  // ==========================================
  // 9. Student Roster Management (7-Column Schema: StudentID | Prefix | FirstName | LastName | Class | Number | Status)
  // ==========================================
  let globalStudentsRoster = [];
  let currentAllowManualEntry = true;

  function isClientInactiveStatus(st) {
    const s = String(st || '').trim().toLowerCase();
    if (!s || s === 'ปกติ' || s === 'กำลังศึกษา' || s === 'active') return false;
    return /ลาออก|ย้าย|พ้นสภาพ|พักการเรียน|จำหน่าย|แขวนลอย|inactive|drop|resign/.test(s);
  }

  function splitClientFullName(rawName) {
    const raw = String(rawName || '').trim().replace(/\s+/g, ' ');
    if (!raw) return { prefix: '', firstName: '', lastName: '' };
    const prefixes = ['นางสาว', 'เด็กชาย', 'เด็กหญิง', 'น.ส.', 'ด.ช.', 'ด.ญ.', 'นาย', 'นาง', 'Mr.', 'Ms.', 'Miss'];
    let prefix = '';
    let rest = raw;
    for (let i = 0; i < prefixes.length; i++) {
      if (raw.startsWith(prefixes[i])) {
        prefix = prefixes[i];
        rest = raw.slice(prefixes[i].length).trim();
        break;
      }
    }
    const parts = rest.split(' ');
    return {
      prefix: prefix,
      firstName: parts[0] || '',
      lastName: parts.length > 1 ? parts.slice(1).join(' ') : ''
    };
  }

  function openStudentRosterModal() {
    const modal = document.getElementById('student-roster-modal');
    const content = document.getElementById('student-roster-content');
    const adminControls = document.getElementById('roster-admin-controls');
    if (adminControls) {
      if (currentUser && currentUser.role === 'admin') {
        adminControls.classList.remove('hidden');
      } else {
        adminControls.classList.add('hidden');
      }
    }
    switchRosterTab('list');
    modal.classList.remove('hidden');
    setTimeout(() => {
      modal.classList.add('opacity-100');
      content.classList.remove('scale-95', 'opacity-0');
      content.classList.add('scale-100', 'opacity-100');
    }, 10);
    loadStudentsRoster();
  }

  function closeStudentRosterModal() {
    const modal = document.getElementById('student-roster-modal');
    const content = document.getElementById('student-roster-content');
    modal.classList.remove('opacity-100');
    content.classList.remove('scale-100', 'opacity-100');
    content.classList.add('scale-95', 'opacity-0');
    setTimeout(() => modal.classList.add('hidden'), 250);
  }

  function switchRosterTab(tab) {
    const btnList = document.getElementById('roster-tab-list-btn');
    const btnImport = document.getElementById('roster-tab-import-btn');
    const panelList = document.getElementById('roster-panel-list');
    const panelImport = document.getElementById('roster-panel-import');

    if (tab === 'import') {
      panelList.classList.add('hidden');
      panelImport.classList.remove('hidden');
      btnImport.className = 'flex-1 py-2 px-3 rounded-lg bg-white text-indigo-700 shadow-sm transition-all';
      btnList.className = 'flex-1 py-2 px-3 rounded-lg text-gray-600 hover:text-gray-800 transition-all';
    } else {
      panelImport.classList.add('hidden');
      panelList.classList.remove('hidden');
      btnList.className = 'flex-1 py-2 px-3 rounded-lg bg-white text-indigo-700 shadow-sm transition-all';
      btnImport.className = 'flex-1 py-2 px-3 rounded-lg text-gray-600 hover:text-gray-800 transition-all';
    }
  }

  function updateManualEntryPolicyUI(allowManual) {
    currentAllowManualEntry = Boolean(allowManual);
    const dot = document.getElementById('manual-entry-status-dot');
    const text = document.getElementById('manual-entry-status-text');
    const btn = document.getElementById('btn-toggle-manual-entry');
    if (!dot || !text) return;

    if (currentAllowManualEntry) {
      dot.className = 'mt-1 sm:mt-0 w-3 h-3 rounded-full bg-emerald-500 flex-shrink-0';
      text.className = 'font-semibold text-emerald-700';
      text.innerText = 'อนุญาตให้กรอกข้อมูลเข้าสอบเองได้ (กรณีไม่พบรหัสในระบบ)';
      if (btn) btn.innerText = '🔒 เปลี่ยนเป็นล็อกเฉพาะคนมีรายชื่อ';
    } else {
      dot.className = 'mt-1 sm:mt-0 w-3 h-3 rounded-full bg-rose-500 flex-shrink-0';
      text.className = 'font-semibold text-rose-600';
      text.innerText = 'ล็อกเข้มงวด (เข้าสอบได้เฉพาะคนที่มีรหัสในฐานข้อมูลเท่านั้น)';
      if (btn) btn.innerText = '🔓 เปิดให้คนไม่มีรายชื่อกรอกเองได้';
    }
  }

  function loadStudentsRoster() {
    const container = document.getElementById('roster-list-container');
    if (container) {
      container.innerHTML = '<div class="p-10 text-center text-gray-400 text-sm">กำลังโหลดข้อมูลรายชื่อนักเรียน...</div>';
    }
    google.script.run
      .withSuccessHandler(res => {
        if (!res || res.error) {
          if (container) container.innerHTML = '<div class="p-8 text-center text-rose-500 text-sm">' + escapeHTML((res && res.error) || 'โหลดข้อมูลไม่สำเร็จ') + '</div>';
          return;
        }
        globalStudentsRoster = res.students || [];
        document.getElementById('roster-total-count').innerText = globalStudentsRoster.length;
        updateManualEntryPolicyUI(res.allowManualEntry);
        renderStudentsRosterList();
      })
      .withFailureHandler(err => {
        if (container) container.innerHTML = '<div class="p-8 text-center text-rose-500 text-sm">' + escapeHTML(err.message) + '</div>';
      })
      .getAllStudentsRoster(currentUser.username, currentUser.password);
  }

  function populateEditStudentForm(studentId) {
    const stu = globalStudentsRoster.find(s => s.studentId === studentId);
    if (!stu) return;
    document.getElementById('roster-add-id').value = stu.studentId || '';
    document.getElementById('roster-add-prefix').value = stu.prefix || '';
    document.getElementById('roster-add-firstname').value = stu.firstName || '';
    document.getElementById('roster-add-lastname').value = stu.lastName || '';
    document.getElementById('roster-add-class').value = stu.classDisplay || ('ม.' + (stu.classroom || ''));
    document.getElementById('roster-add-number').value = stu.number || '';
    const statusSel = document.getElementById('roster-add-status');
    if (statusSel) {
      statusSel.value = stu.status || 'ปกติ';
      if (!statusSel.value) statusSel.value = 'ปกติ';
    }
    document.getElementById('roster-add-firstname').focus();
  }

  function renderStudentsRosterList() {
    const container = document.getElementById('roster-list-container');
    if (!container) return;
    const gradeFilter = (document.getElementById('roster-filter-grade').value || '').trim();
    const statusFilterEl = document.getElementById('roster-filter-status');
    const statusFilter = statusFilterEl ? statusFilterEl.value : '';
    const q = (document.getElementById('roster-search-input').value || '').trim().toLowerCase();

    const filtered = globalStudentsRoster.filter(s => {
      if (gradeFilter && s.gradeLevel !== gradeFilter) return false;
      const inactive = isClientInactiveStatus(s.status);
      if (statusFilter === 'active' && inactive) return false;
      if (statusFilter === 'inactive' && !inactive) return false;
      if (q) {
        const hay = (s.studentId + ' ' + (s.prefix || '') + ' ' + (s.firstName || '') + ' ' + (s.lastName || '') + ' ' + s.name + ' ' + (s.classDisplay || '') + ' ' + s.classroom + ' ' + (s.status || '')).toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      container.innerHTML = '<div class="p-10 text-center text-gray-400 text-sm">ไม่พบรายชื่อนักเรียน (วางข้อมูลในชีต Students หรือกดแท็บ "นำเข้าจาก Excel / CSV")</div>';
      return;
    }

    const displaySlice = filtered.slice(0, 300);
    const rowsHtml = displaySlice.map(s => {
      const inactive = isClientInactiveStatus(s.status);
      const statusBadge = inactive
        ? `<span class="px-2 py-0.5 rounded-full bg-rose-50 text-rose-600 border border-rose-200 font-bold text-[11px]">${escapeHTML(s.status)}</span>`
        : `<span class="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[11px]">${escapeHTML(s.status || 'ปกติ')}</span>`;
      const clsDisp = s.classDisplay || (s.classroom ? ('ม.' + s.classroom) : s.gradeLevel);
      return `
      <tr class="border-b border-gray-100 hover:bg-indigo-50/30 transition-colors ${inactive ? 'opacity-60 bg-gray-50/50' : ''}">
        <td class="py-2.5 px-3 font-mono font-bold text-indigo-700">${escapeHTML(s.studentId)}</td>
        <td class="py-2.5 px-2 text-gray-600">${escapeHTML(s.prefix || '-')}</td>
        <td class="py-2.5 px-3 font-medium text-gray-800">${escapeHTML(s.firstName || s.name)}</td>
        <td class="py-2.5 px-3 font-medium text-gray-800">${escapeHTML(s.lastName || '')}</td>
        <td class="py-2.5 px-3 text-center"><span class="px-2.5 py-0.5 rounded-lg bg-blue-50 text-blue-700 font-semibold text-xs">${escapeHTML(clsDisp)}</span></td>
        <td class="py-2.5 px-2 text-center font-semibold text-gray-600">${escapeHTML(s.number || '-')}</td>
        <td class="py-2.5 px-2 text-center">${statusBadge}</td>
        <td class="py-2.5 px-3 text-right whitespace-nowrap space-x-1">
          <button onclick="populateEditStudentForm('${escapeHTML(s.studentId)}')" class="text-xs text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 px-2 py-1 rounded-lg font-semibold transition-colors">แก้ไข</button>
          <button onclick="deleteRosterStudent('${escapeHTML(s.studentId)}')" class="text-xs text-rose-500 hover:text-rose-700 hover:bg-rose-50 px-2 py-1 rounded-lg font-semibold transition-colors">ลบ</button>
        </td>
      </tr>`;
    }).join('');

    const moreNotice = filtered.length > 300
      ? `<div class="p-2.5 text-center text-xs text-gray-500 bg-gray-50">แสดง 300 รายการแรกจากทั้งหมด ${filtered.length} คน (ใช้ช่องค้นหาเพื่อกรองเพิ่มเติม)</div>`
      : '';

    container.innerHTML = `
      <table class="w-full text-left text-xs sm:text-sm">
        <thead class="bg-[#1e3a8a] text-white font-bold sticky top-0">
          <tr>
            <th class="py-2.5 px-3">StudentID</th>
            <th class="py-2.5 px-2">Prefix</th>
            <th class="py-2.5 px-3">FirstName</th>
            <th class="py-2.5 px-3">LastName</th>
            <th class="py-2.5 px-3 text-center">Class</th>
            <th class="py-2.5 px-2 text-center">Number</th>
            <th class="py-2.5 px-2 text-center">Status</th>
            <th class="py-2.5 px-3 text-right">จัดการ</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      ${moreNotice}
    `;
  }

  function handleQuickAddStudent() {
    const sid = document.getElementById('roster-add-id').value.trim();
    const prefix = document.getElementById('roster-add-prefix').value.trim();
    const firstName = document.getElementById('roster-add-firstname').value.trim();
    const lastName = document.getElementById('roster-add-lastname').value.trim();
    const classVal = document.getElementById('roster-add-class').value.trim();
    const snum = document.getElementById('roster-add-number').value.trim();
    const status = document.getElementById('roster-add-status').value.trim() || 'ปกติ';

    if (!sid || !firstName || !classVal || !snum) {
      return showPopup('ข้อมูลไม่ครบถ้วน', 'กรุณากรอก StudentID, FirstName (ชื่อ), Class (เช่น ม.5/13) และ Number (เลขที่) ให้ครบถ้วน', 'warning');
    }
    if (!/^[0-9]{4,10}$/.test(sid)) {
      return showPopup('รหัสไม่ถูกต้อง', 'StudentID ต้องเป็นตัวเลข 4 - 10 หลัก', 'warning');
    }

    const btn = document.getElementById('btn-roster-add-one');
    btn.disabled = true;
    btn.innerText = '...';

    google.script.run
      .withSuccessHandler(res => {
        btn.disabled = false;
        btn.innerText = 'บันทึก';
        if (res && res.success) {
          document.getElementById('roster-add-id').value = '';
          document.getElementById('roster-add-firstname').value = '';
          document.getElementById('roster-add-lastname').value = '';
          document.getElementById('roster-add-number').value = '';
          loadStudentsRoster();
        } else {
          showPopup('บันทึกไม่สำเร็จ', (res && res.message) || 'เกิดข้อผิดพลาด', 'error');
        }
      })
      .withFailureHandler(err => {
        btn.disabled = false;
        btn.innerText = 'บันทึก';
        showPopup('ข้อผิดพลาด', err.message, 'error');
      })
      .importStudentsBatch(currentUser.username, currentUser.password, [{
        studentId: sid,
        prefix: prefix,
        firstName: firstName,
        lastName: lastName,
        classDisplay: classVal,
        number: snum,
        status: status
      }]);
  }

  function parseStudentPasteLines(rawText) {
    if (!rawText || !rawText.trim()) return [];
    const lines = rawText.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const parsed = [];

    for (let i = 0; i < lines.length; i++) {
      const cols = lines[i].includes('\t')
        ? lines[i].split('\t').map(c => c.trim().replace(/^"|"$/g, ''))
        : lines[i].split(',').map(c => c.trim().replace(/^"|"$/g, ''));

      if (cols.length < 3) continue;
      const col0Clean = cols[0].replace(/[^0-9]/g, '');
      // ข้ามแถว Header เช่น StudentID | Prefix | FirstName | LastName | Class | Number | Status
      if (i === 0 && (!col0Clean || /studentid|รหัส/i.test(cols[0]))) {
        continue;
      }
      if (!col0Clean) continue;

      let prefix = '';
      let firstName = '';
      let lastName = '';
      let classDisplay = '';
      let room = '';
      let number = '';
      let status = 'ปกติ';

      if (cols.length >= 6) {
        // โครงสร้างมาตรฐาน 7 คอลัมน์ (หรือ 6 คอลัมน์ไม่มี Status):
        // [0] StudentID | [1] Prefix | [2] FirstName | [3] LastName | [4] Class (ม.5/13) | [5] Number | [6] Status (ปกติ)
        prefix = cols[1] || '';
        firstName = cols[2] || '';
        lastName = cols[3] || '';
        classDisplay = cols[4] || '';
        number = cols[5] || '';
        status = cols[6] || 'ปกติ';
      } else if (cols.length === 5) {
        // เช็กว่าเป็น [StudentID, Prefix, FirstName, LastName, Class] หรือ [StudentID, FullName, Grade, Room, Number]
        if (cols[4].includes('/') || /^ม\.?[1-6]/.test(cols[4])) {
          prefix = cols[1] || '';
          firstName = cols[2] || '';
          lastName = cols[3] || '';
          classDisplay = cols[4] || '';
        } else {
          const sp = splitClientFullName(cols[1]);
          prefix = sp.prefix;
          firstName = sp.firstName;
          lastName = sp.lastName;
          classDisplay = cols[2] || '';
          room = cols[3] || '';
          number = cols[4] || '';
        }
      } else if (cols.length === 4) {
        // รูปแบบ 4 คอลัมน์: [StudentID, FullName, Class (ม.5/13), Number]
        const sp = splitClientFullName(cols[1]);
        prefix = sp.prefix;
        firstName = sp.firstName;
        lastName = sp.lastName;
        classDisplay = cols[2] || '';
        number = cols[3] || '';
      }

      if (col0Clean && (firstName || lastName)) {
        parsed.push({
          studentId: col0Clean,
          prefix: prefix,
          firstName: firstName,
          lastName: lastName,
          classDisplay: classDisplay,
          room: room,
          number: number,
          status: status || 'ปกติ'
        });
      }
    }
    return parsed;
  }

  function updateRosterPastePreview() {
    const raw = document.getElementById('roster-paste-textarea').value;
    const list = parseStudentPasteLines(raw);
    const info = document.getElementById('roster-import-preview-info');
    if (!info) return;
    if (list.length === 0) {
      info.innerText = 'ยังไม่มีข้อมูลที่พร้อมนำเข้า';
    } else {
      const s = list[0];
      info.innerText = `พร้อมนำเข้าทั้งหมด ${list.length} คน (ตัวอย่างคนแรก: ${s.studentId} | ${s.prefix} | ${s.firstName} | ${s.lastName} | ${s.classDisplay} | เลขที่ ${s.number || '-'} | ${s.status})`;
    }
  }

  function handleCsvFileSelect(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
      document.getElementById('roster-paste-textarea').value = e.target.result || '';
      updateRosterPastePreview();
    };
    reader.readAsText(file, 'UTF-8');
  }

  function handlePasteImportStudents() {
    const raw = document.getElementById('roster-paste-textarea').value;
    const list = parseStudentPasteLines(raw);
    if (list.length === 0) {
      return showPopup('ไม่พบข้อมูลที่ถูกต้อง', 'กรุณาวางตารางรายชื่อจาก Excel (StudentID | Prefix | FirstName | LastName | Class | Number | Status) หรือเลือกไฟล์ CSV ก่อนกดนำเข้า', 'warning');
    }

    const btn = document.getElementById('btn-roster-import-submit');
    const origText = btn.innerText;
    btn.disabled = true;
    btn.innerText = 'กำลังบันทึก ' + list.length + ' รายชื่อ...';

    google.script.run
      .withSuccessHandler(res => {
        btn.disabled = false;
        btn.innerText = origText;
        if (res && res.success) {
          document.getElementById('roster-paste-textarea').value = '';
          updateRosterPastePreview();
          showPopup('นำเข้ารายชื่อสำเร็จ!', res.message, 'success', () => {
            switchRosterTab('list');
            loadStudentsRoster();
          });
        } else {
          showPopup('นำเข้าไม่สำเร็จ', (res && res.message) || 'เกิดข้อผิดพลาด', 'error');
        }
      })
      .withFailureHandler(err => {
        btn.disabled = false;
        btn.innerText = origText;
        showPopup('ข้อผิดพลาด', err.message, 'error');
      })
      .importStudentsBatch(currentUser.username, currentUser.password, list);
  }

  function deleteRosterStudent(studentId) {
    showConfirmModal(
      'ยืนยันการลบรายชื่อ',
      'ต้องการลบรายชื่อนักเรียนรหัส ' + studentId + ' ออกจากฐานข้อมูลกลางใช่หรือไม่?',
      () => {
        google.script.run
          .withSuccessHandler(res => {
            if (res && res.success) {
              loadStudentsRoster();
            } else {
              showPopup('ลบไม่สำเร็จ', (res && res.message) || 'เกิดข้อผิดพลาด', 'error');
            }
          })
          .withFailureHandler(err => showPopup('ข้อผิดพลาด', err.message, 'error'))
          .deleteStudentFromRoster(currentUser.username, currentUser.password, studentId);
      },
      'danger'
    );
  }

  function toggleManualEntrySetting() {
    const nextVal = !currentAllowManualEntry;
    const title = nextVal ? 'เปิดโหมดกรอกข้อมูลเอง' : 'ล็อกเฉพาะคนมีรายชื่อในระบบ';
    const msg = nextVal
      ? 'ต้องการอนุญาตให้นักเรียนที่ยังไม่มีรหัสในระบบ สามารถกรอกชื่อและห้องเรียนเข้าสอบเองได้ใช่หรือไม่?'
      : 'ต้องการล็อกให้เฉพาะนักเรียนที่มีรหัสอยู่ในฐานข้อมูลรายชื่อ (และสถานะปกติ) เท่านั้นจึงจะเข้าสอบได้ใช่หรือไม่?';

    showConfirmModal(title, msg, () => {
      google.script.run
        .withSuccessHandler(res => {
          if (res && res.success) {
            updateManualEntryPolicyUI(res.allowManualEntry);
            showPopup('บันทึกการตั้งค่าแล้ว', res.message, 'success');
          } else {
            showPopup('เกิดข้อผิดพลาด', (res && res.message) || 'ไม่สามารถเปลี่ยนการตั้งค่าได้', 'error');
          }
        })
        .withFailureHandler(err => showPopup('ข้อผิดพลาด', err.message, 'error'))
        .setAllowManualStudentEntry(currentUser.username, currentUser.password, nextVal);
    }, 'warning');
  }

  function confirmClearAllStudents() {
    showConfirmModal(
      'ล้างรายชื่อนักเรียนทั้งหมด!',
      'คำเตือน: รายชื่อนักเรียนทั้งหมดในชีต Students จะถูกลบออกทั้งหมด (ไม่มีผลต่อคะแนนสอบที่บันทึกไปแล้ว) ยืนยันหรือไม่?',
      () => {
        google.script.run
          .withSuccessHandler(res => {
            if (res && res.success) {
              showPopup('ล้างข้อมูลสำเร็จ', res.message, 'success');
              loadStudentsRoster();
            } else {
              showPopup('เกิดข้อผิดพลาด', (res && res.message) || 'ไม่สามารถล้างข้อมูลได้', 'error');
            }
          })
          .withFailureHandler(err => showPopup('ข้อผิดพลาด', err.message, 'error'))
          .clearAllStudentsRoster(currentUser.username, currentUser.password);
      },
      'danger'
    );
  }

  function openChangePasswordModal() {
    if (!currentUser || !currentUser.username) return;
    document.getElementById('cp-username-label').innerText = currentUser.username + ' (' + (currentUser.name || currentUser.role) + ')';
    document.getElementById('cp-current-pass').value = '';
    document.getElementById('cp-new-pass').value = '';
    document.getElementById('cp-confirm-pass').value = '';

    const modal = document.getElementById('change-password-modal');
    const content = document.getElementById('change-password-content');
    modal.classList.remove('hidden');
    setTimeout(() => {
      modal.classList.add('opacity-100');
      content.classList.remove('scale-95', 'opacity-0');
      content.classList.add('scale-100', 'opacity-100');
    }, 10);
  }

  function closeChangePasswordModal() {
    const modal = document.getElementById('change-password-modal');
    const content = document.getElementById('change-password-content');
    modal.classList.remove('opacity-100');
    content.classList.remove('scale-100', 'opacity-100');
    content.classList.add('scale-95', 'opacity-0');
    setTimeout(() => modal.classList.add('hidden'), 250);
  }

  function submitTeacherPasswordChange() {
    const oldPass = document.getElementById('cp-current-pass').value;
    const newPass = document.getElementById('cp-new-pass').value;
    const confPass = document.getElementById('cp-confirm-pass').value;

    if (!oldPass || !newPass || !confPass) {
      return showPopup('ข้อมูลไม่ครบถ้วน', 'กรุณากรอกรหัสผ่านปัจจุบันและรหัสผ่านใหม่ให้ครบทุกช่อง', 'warning');
    }
    if (newPass !== confPass) {
      return showPopup('รหัสผ่านไม่ตรงกัน', 'รหัสผ่านใหม่และยืนยันรหัสผ่านใหม่ไม่ตรงกัน', 'warning');
    }
    if (newPass.length < 4) {
      return showPopup('รหัสผ่านสั้นเกินไป', 'รหัสผ่านใหม่ต้องมีอย่างน้อย 4 ตัวอักษร', 'warning');
    }

    const btn = document.getElementById('btn-cp-submit');
    const orig = btn.innerText;
    btn.disabled = true;
    btn.innerText = 'กำลังบันทึก...';

    google.script.run
      .withSuccessHandler(res => {
        btn.disabled = false;
        btn.innerText = orig;
        if (res && res.success) {
          currentUser.password = newPass;
          try {
            sessionStorage.setItem('sys13SRYh_active_session', JSON.stringify({
              role: currentUser.role,
              username: currentUser.username,
              password: newPass,
              name: currentUser.name || currentUser.username
            }));
          } catch (e) {}
          closeChangePasswordModal();
          showPopup('สำเร็จ!', res.message || 'เปลี่ยนรหัสผ่านใหม่เรียบร้อยแล้ว', 'success');
        } else {
          showPopup('เปลี่ยนรหัสไม่สำเร็จ', (res && res.message) || 'เกิดข้อผิดพลาด', 'error');
        }
      })
      .withFailureHandler(err => {
        btn.disabled = false;
        btn.innerText = orig;
        showPopup('ข้อผิดพลาด', err.message, 'error');
      })
      .changeUserPassword(currentUser.username, oldPass, newPass);
  }

  // ==========================================
  // 12. Bulk Question Import (Excel/CSV + Smart Paste)
  // ==========================================
  let bulkParsedRawItems = [];
  let bulkActiveTab = 'paste';

  function openBulkImportModal() {
    const modal = document.getElementById('bulk-import-modal');
    const content = document.getElementById('bulk-import-content');
    if (!modal || !content) return;

    // ดึงระดับชั้น/บทเรียนที่เลือกอยู่บนฟอร์มหลักมาเป็นค่าเริ่มต้น
    const mainGrade = document.getElementById('grade-level-input');
    const bulkGrade = document.getElementById('bulk-default-grade');
    if (mainGrade && bulkGrade && mainGrade.value && !bulkGrade.value) {
      bulkGrade.value = mainGrade.value;
    }

    modal.classList.remove('hidden');
    setTimeout(() => {
      modal.classList.add('opacity-100');
      content.classList.remove('scale-95', 'opacity-0');
      content.classList.add('scale-100', 'opacity-100');
    }, 10);
  }

  function closeBulkImportModal() {
    const modal = document.getElementById('bulk-import-modal');
    const content = document.getElementById('bulk-import-content');
    if (!modal || !content) return;
    modal.classList.remove('opacity-100');
    content.classList.remove('scale-100', 'opacity-100');
    content.classList.add('scale-95', 'opacity-0');
    setTimeout(() => modal.classList.add('hidden'), 300);
  }

  function switchBulkImportTab(tab) {
    bulkActiveTab = tab;
    const pasteBtn = document.getElementById('bulk-tab-paste');
    const fileBtn = document.getElementById('bulk-tab-file');
    const pastePanel = document.getElementById('bulk-panel-paste');
    const filePanel = document.getElementById('bulk-panel-file');
    if (tab === 'paste') {
      pasteBtn.className = 'flex-1 py-2.5 px-3 rounded-lg bg-slate-900 text-white shadow-sm transition-all';
      fileBtn.className = 'flex-1 py-2.5 px-3 rounded-lg text-slate-600 hover:text-slate-900 transition-all';
      pastePanel.classList.remove('hidden');
      filePanel.classList.add('hidden');
      parseBulkPasteText();
    } else {
      fileBtn.className = 'flex-1 py-2.5 px-3 rounded-lg bg-slate-900 text-white shadow-sm transition-all';
      pasteBtn.className = 'flex-1 py-2.5 px-3 rounded-lg text-slate-600 hover:text-slate-900 transition-all';
      filePanel.classList.remove('hidden');
      pastePanel.classList.add('hidden');
      refreshBulkPreview();
    }
  }

  function clearBulkImportState() {
    bulkParsedRawItems = [];
    const ta = document.getElementById('bulk-paste-textarea');
    const fi = document.getElementById('bulk-file-input');
    const fs = document.getElementById('bulk-file-status');
    if (ta) ta.value = '';
    if (fi) fi.value = '';
    if (fs) fs.innerText = 'รองรับไฟล์ .xlsx, .xls และ .csv (UTF-8)';
    refreshBulkPreview();
  }

  function downloadBulkQuestionTemplate() {
    const header = ['ระดับชั้น', 'บทเรียน', 'ประเภทข้อสอบ', 'โจทย์ข้อสอบ', 'ตัวเลือก A', 'ตัวเลือก B', 'ตัวเลือก C', 'ตัวเลือก D', 'ตัวเลือก E', 'เฉลย', 'ลิงก์รูปภาพประกอบ'];
    const sampleRows = [
      ['ม.4', 'บทที่ 1 แนวคิดเชิงคำนวณ', 'choice4', 'ข้อใดคือหน่วยประมวลผลกลางของคอมพิวเตอร์', 'RAM', 'CPU', 'Hard Disk', 'Monitor', '', 'B', ''],
      ['ม.4', 'บทที่ 1 แนวคิดเชิงคำนวณ', 'choice5', 'ข้อใดเป็นอุปกรณ์นำเข้าข้อมูลทั้งหมด', 'คีย์บอร์ดและลำโพง', 'เมาส์และเครื่องพิมพ์', 'คีย์บอร์ดและเมาส์', 'จอภาพและสแกนเนอร์', 'ไมโครโฟนและโปรเจกเตอร์', 'C', ''],
      ['ม.4', 'บทที่ 1 แนวคิดเชิงคำนวณ', 'truefalse', 'โปรโตคอล HTTP ใช้พอร์ตมาตรฐานหมายเลข 80', '', '', '', '', '', 'TRUE', ''],
      ['ม.4', 'บทที่ 1 แนวคิดเชิงคำนวณ', 'fill_in', 'ผลบวกของ 15 + 27 เท่ากับเท่าใด', '', '', '', '', '', '42 | สี่สิบสอง', '']
    ];
    const esc = (v) => `"${String(v || '').replace(/"/g, '""')}"`;
    const csv = '\uFEFF' + [header, ...sampleRows].map(r => r.map(esc).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'template_bulk_questions.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function mapChoiceLetter(raw) {
    const c = String(raw || '').trim().toUpperCase().replace(/[.\)\]]/g, '');
    if (c === 'ก' || c === 'A' || c === '1') return 'A';
    if (c === 'ข' || c === 'B' || c === '2') return 'B';
    if (c === 'ค' || c === 'C' || c === '3') return 'C';
    if (c === 'ง' || c === 'D' || c === '4') return 'D';
    if (c === 'จ' || c === 'E' || c === '5') return 'E';
    return '';
  }

  function parseBulkPasteText() {
    const raw = (document.getElementById('bulk-paste-textarea')?.value || '').trim();
    if (!raw) {
      bulkParsedRawItems = [];
      refreshBulkPreview();
      return;
    }

    const lines = raw.replace(/\r\n/g, '\n').split('\n');
    const items = [];
    let current = null;

    const flushCurrent = () => {
      if (!current || !current.question.trim()) return;
      const hasE = current.e.trim() !== '';
      const hasAnyChoice = (current.a || current.b || current.c || current.d || current.e).trim() !== '';
      const ansRaw = current.answer.trim();
      const ansLow = ansRaw.toLowerCase();

      if (!current.type) {
        if (hasAnyChoice) {
          current.type = hasE ? 'choice5' : 'choice4';
          const mapped = mapChoiceLetter(ansRaw.split(/\s+/)[0]);
          if (mapped) current.answer = mapped;
        } else if (['true', 'false', 't', 'f', 'ถูก', 'ผิด', 'ใช่', 'ไม่ใช่'].includes(ansLow)) {
          current.type = 'truefalse';
          current.answer = ['true', 't', 'ถูก', 'ใช่'].includes(ansLow) ? 'TRUE' : 'FALSE';
        } else {
          current.type = 'fill_in';
        }
      }
      items.push(current);
    };

    const choiceRegex = /^\s*(?:([กขคงจA-Ea-e])\s*[\.\)\:]\s+)(.+)$/;
    const ansRegex = /^\s*(?:เฉลย|คำตอบ|ตอบ|Answer|Ans)\s*[:：\-]?\s*(.+)$/i;
    const qStartRegex = /^\s*(?:ข้อที่\s*)?(\d+)\s*[\.\)\:]\s+(.+)$/;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) {
        if (current && current.answer) {
          flushCurrent();
          current = null;
        }
        continue;
      }

      const ansM = line.match(ansRegex);
      if (ansM && current) {
        current.answer = ansM[1].trim();
        continue;
      }

      const chM = line.match(choiceRegex);
      if (chM && current) {
        const key = mapChoiceLetter(chM[1]);
        const val = chM[2].trim();
        if (key === 'A') current.a = val;
        else if (key === 'B') current.b = val;
        else if (key === 'C') current.c = val;
        else if (key === 'D') current.d = val;
        else if (key === 'E') current.e = val;
        continue;
      }

      const qM = line.match(qStartRegex);
      if (qM) {
        flushCurrent();
        current = { gradeLevel: '', lesson: '', type: '', question: qM[2].trim(), a: '', b: '', c: '', d: '', e: '', answer: '', imageUrl: '' };
        continue;
      }

      if (!current) {
        current = { gradeLevel: '', lesson: '', type: '', question: line, a: '', b: '', c: '', d: '', e: '', answer: '', imageUrl: '' };
      } else if (!current.a && !current.answer) {
        current.question += '\n' + line;
      }
    }
    flushCurrent();

    bulkParsedRawItems = items;
    refreshBulkPreview();
  }

  function parseCsvRFC4180(text) {
    const rows = [];
    let row = [];
    let field = '';
    let inQuotes = false;
    const clean = text.replace(/^\uFEFF/, '');
    for (let i = 0; i < clean.length; i++) {
      const ch = clean[i];
      if (inQuotes) {
        if (ch === '"' && clean[i + 1] === '"') {
          field += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          field += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === ',') {
          row.push(field.trim());
          field = '';
        } else if (ch === '\r') {
          continue;
        } else if (ch === '\n') {
          row.push(field.trim());
          if (row.some(c => c !== '')) rows.push(row);
          row = [];
          field = '';
        } else {
          field += ch;
        }
      }
    }
    row.push(field.trim());
    if (row.some(c => c !== '')) rows.push(row);
    return rows;
  }

  function mapTableRowsToQuestions(rows) {
    if (!rows || rows.length === 0) return [];
    let startIdx = 0;
    const firstJoined = rows[0].join(' ').toLowerCase();
    if (firstJoined.includes('โจทย์') || firstJoined.includes('question') || firstJoined.includes('ระดับชั้น')) {
      startIdx = 1;
    }

    const items = [];
    for (let i = startIdx; i < rows.length; i++) {
      const r = rows[i];
      if (!r || r.every(c => String(c || '').trim() === '')) continue;
      // รูปแบบแม่แบบ 11 คอลัมน์: [ระดับชั้น, บทเรียน, ประเภท, โจทย์, A, B, C, D, E, เฉลย, รูปโจทย์]
      const gradeLevel = String(r[0] || '').trim();
      const lesson = String(r[1] || '').trim();
      let type = String(r[2] || '').trim().toLowerCase();
      const question = String(r[3] || '').trim();
      const a = String(r[4] || '').trim();
      const b = String(r[5] || '').trim();
      const c = String(r[6] || '').trim();
      const d = String(r[7] || '').trim();
      const e = String(r[8] || '').trim();
      let answer = String(r[9] || '').trim();
      const imageUrl = String(r[10] || '').trim();

      if (!type) {
        if (e) type = 'choice5';
        else if (a || b || c || d) type = 'choice4';
        else if (['true', 'false', 't', 'f', 'ถูก', 'ผิด'].includes(answer.toLowerCase())) type = 'truefalse';
        else type = 'fill_in';
      }

      if (type === 'choice4' || type === 'choice5') {
        const mapped = mapChoiceLetter(answer);
        if (mapped) answer = mapped;
      } else if (type === 'truefalse') {
        const low = answer.toLowerCase();
        if (['true', 't', 'ถูก', 'ใช่'].includes(low)) answer = 'TRUE';
        else if (['false', 'f', 'ผิด', 'ไม่ใช่'].includes(low)) answer = 'FALSE';
      }

      items.push({ gradeLevel, lesson, type, question, a, b, c, d, e, answer, imageUrl });
    }
    return items;
  }

  function loadSheetJSLib() {
    return new Promise((resolve, reject) => {
      if (window.XLSX) return resolve(window.XLSX);
      const s = document.createElement('script');
      s.src = ['https:', '', 'cdn.jsdelivr.net', 'npm', 'xlsx@0.18.5', 'dist', 'xlsx.full.min.js'].join('/');
      s.onload = () => resolve(window.XLSX);
      s.onerror = () => reject(new Error('ไม่สามารถโหลดตัวอ่านไฟล์ Excel ได้ กรุณาบันทึกเป็นไฟล์ .CSV แทน'));
      document.head.appendChild(s);
    });
  }

  async function handleBulkFileSelect(event) {
    const file = event.target.files && event.target.files[0];
    const statusEl = document.getElementById('bulk-file-status');
    if (!file) return;

    const ext = file.name.split('.').pop().toLowerCase();
    try {
      if (ext === 'csv') {
        if (statusEl) statusEl.innerText = `กำลังอ่านไฟล์ CSV: ${file.name}...`;
        const text = await file.text();
        const rows = parseCsvRFC4180(text);
        bulkParsedRawItems = mapTableRowsToQuestions(rows);
        if (statusEl) statusEl.innerText = `✅ อ่านไฟล์ "${file.name}" สำเร็จ พบ ${bulkParsedRawItems.length} ข้อ`;
        refreshBulkPreview();
      } else if (ext === 'xlsx' || ext === 'xls') {
        if (statusEl) statusEl.innerText = `กำลังโหลดตัวอ่าน Excel และประมวลผลไฟล์: ${file.name}...`;
        const XLSX = await loadSheetJSLib();
        const buf = await file.arrayBuffer();
        const wb = XLSX.read(buf, { type: 'array' });
        const firstSheet = wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(firstSheet, { header: 1, defval: '' });
        bulkParsedRawItems = mapTableRowsToQuestions(rows);
        if (statusEl) statusEl.innerText = `✅ อ่านไฟล์ Excel "${file.name}" สำเร็จ พบ ${bulkParsedRawItems.length} ข้อ`;
        refreshBulkPreview();
      } else {
        showPopup('รูปแบบไฟล์ไม่รองรับ', 'กรุณาเลือกไฟล์ .xlsx, .xls หรือ .csv เท่านั้น', 'warning');
      }
    } catch (err) {
      if (statusEl) statusEl.innerText = `❌ อ่านไฟล์ไม่สำเร็จ: ${err.message}`;
      showPopup('อ่านไฟล์ไม่สำเร็จ', err.message, 'error');
    }
  }

  function getEvaluatedBulkItems() {
    const defGrade = (document.getElementById('bulk-default-grade')?.value || '').trim();
    const defLesson = (document.getElementById('bulk-default-lesson')?.value || '').trim();

    const existingKeys = new Set();
    (allQuestions || []).forEach(q => {
      const k = String(q.gradeLevel || '').trim().toLowerCase() + '||' + String(q.lesson || '').trim().toLowerCase() + '||' + String(q.question || '').trim().toLowerCase().replace(/\s+/g, ' ');
      existingKeys.add(k);
    });

    const seenInBatch = new Set();
    return bulkParsedRawItems.map(raw => {
      const item = {
        ...raw,
        gradeLevel: raw.gradeLevel || defGrade,
        lesson: raw.lesson || defLesson
      };
      const errors = [];
      if (!item.gradeLevel) errors.push('ขาดระดับชั้น');
      if (!item.lesson) errors.push('ขาดบทเรียน');
      if (!item.question) errors.push('ขาดโจทย์');
      if (!item.answer) errors.push('ขาดเฉลย');
      if ((item.type === 'choice4' || item.type === 'choice5') && !['A', 'B', 'C', 'D', 'E'].includes(item.answer.toUpperCase())) {
        errors.push('เฉลยต้องเป็น A-E');
      }

      const dKey = item.gradeLevel.toLowerCase() + '||' + item.lesson.toLowerCase() + '||' + item.question.toLowerCase().replace(/\s+/g, ' ');
      const isDuplicate = errors.length === 0 && (existingKeys.has(dKey) || seenInBatch.has(dKey));
      if (errors.length === 0) seenInBatch.add(dKey);

      return { item, errors, isDuplicate };
    });
  }

  function refreshBulkPreview() {
    const previewSec = document.getElementById('bulk-preview-section');
    const tbody = document.getElementById('bulk-preview-tbody');
    const submitBtn = document.getElementById('btn-bulk-import-submit');
    const dupPolicy = document.getElementById('bulk-dup-policy')?.value || 'skip';

    if (!bulkParsedRawItems || bulkParsedRawItems.length === 0) {
      if (previewSec) previewSec.classList.add('hidden');
      if (submitBtn) submitBtn.disabled = true;
      return;
    }

    const evaluated = getEvaluatedBulkItems();
    let validCount = 0;
    let dupCount = 0;
    let invalidCount = 0;

    const typeLabels = { choice4: '4 ตัวเลือก', choice5: '5 ตัวเลือก', truefalse: 'ถูก/ผิด', fill_in: 'เติมคำตอบ' };

    tbody.innerHTML = evaluated.map((entry, idx) => {
      const { item, errors, isDuplicate } = entry;
      let statusBadge = '';
      let rowCls = '';

      if (errors.length > 0) {
        invalidCount++;
        rowCls = 'bg-rose-50/60';
        statusBadge = `<span class="px-2 py-0.5 rounded-md bg-rose-100 text-rose-700 font-bold">❌ ${escapeHTML(errors.join(', '))}</span>`;
      } else if (isDuplicate) {
        dupCount++;
        if (dupPolicy === 'import_all') validCount++;
        rowCls = 'bg-amber-50/60';
        statusBadge = `<span class="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 font-bold">${dupPolicy === 'skip' ? '⏭️ ซ้ำ (จะข้าม)' : '⚠️ ซ้ำ (นำเข้าด้วย)'}</span>`;
      } else {
        validCount++;
        statusBadge = `<span class="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-700 font-bold">✅ พร้อม</span>`;
      }

      return `
        <tr class="${rowCls}">
          <td class="p-2.5 text-center font-bold text-slate-400">${idx + 1}</td>
          <td class="p-2.5 whitespace-nowrap">${statusBadge}</td>
          <td class="p-2.5 whitespace-nowrap">
            <span class="font-bold text-slate-700">${escapeHTML(item.gradeLevel || '-')}</span>
            <span class="text-slate-400">/</span>
            <span class="text-slate-600">${escapeHTML(item.lesson || '-')}</span>
          </td>
          <td class="p-2.5 whitespace-nowrap text-slate-600 font-semibold">${typeLabels[item.type] || item.type}</td>
          <td class="p-2.5 text-slate-800 font-medium">${escapeHTML(item.question).substring(0, 120)}${item.question.length > 120 ? '...' : ''}</td>
          <td class="p-2.5 whitespace-nowrap font-extrabold text-teal-700">${escapeHTML(item.answer || '-')}</td>
        </tr>
      `;
    }).join('');

    document.getElementById('bulk-stat-valid').innerText = validCount;
    document.getElementById('bulk-stat-dup').innerText = dupCount;
    document.getElementById('bulk-stat-invalid').innerText = invalidCount;

    previewSec.classList.remove('hidden');
    if (submitBtn) {
      submitBtn.disabled = (validCount === 0);
      submitBtn.innerText = validCount > 0 ? `ยืนยันนำเข้า ${validCount} ข้อ` : 'ยืนยันนำเข้าข้อสอบ';
    }
  }

  function submitBulkImportQuestions() {
    const dupPolicy = document.getElementById('bulk-dup-policy')?.value || 'skip';
    const skipDuplicates = (dupPolicy === 'skip');
    const evaluated = getEvaluatedBulkItems();
    const toSend = evaluated
      .filter(e => e.errors.length === 0 && (!skipDuplicates || !e.isDuplicate))
      .map(e => e.item);

    if (toSend.length === 0) {
      return showPopup('ไม่มีข้อสอบที่พร้อมนำเข้า', 'กรุณาตรวจสอบระดับชั้น บทเรียน โจทย์ และเฉลยให้ครบถ้วน', 'warning');
    }

    const btn = document.getElementById('btn-bulk-import-submit');
    const orig = btn.innerText;
    btn.disabled = true;
    btn.innerText = `กำลังบันทึก ${toSend.length} ข้อ...`;

    google.script.run
      .withSuccessHandler(res => {
        btn.disabled = false;
        btn.innerText = orig;
        if (res && res.success) {
          clearBulkImportState();
          closeBulkImportModal();
          clearQuizCache();
          loadTeacherDashboard();
          showPopup('นำเข้าข้อสอบสำเร็จ!', res.message, 'success');
        } else {
          showPopup('นำเข้าไม่สำเร็จ', (res && res.message) || 'เกิดข้อผิดพลาด', 'error');
        }
      })
      .withFailureHandler(err => {
        btn.disabled = false;
        btn.innerText = orig;
        handleServerError(err);
      })
      .importQuestionsBatch(currentUser.username, currentUser.password, toSend, { skipDuplicates: skipDuplicates });
  }
