
  // ==========================================
  // 1. Student Login & Session (Smart ID Lookup + Manual Fallback)
  // ==========================================
  let pendingLookupStudent = null;

  document.addEventListener('DOMContentLoaded', () => {
    try {
      const savedId = localStorage.getItem('sys13SRYh_last_student_id');
      const lookupInput = document.getElementById('student-lookup-id-input');
      if (savedId && lookupInput && !lookupInput.value) {
        lookupInput.value = savedId;
      }

      // กู้คืนเซสชันอัตโนมัติเมื่อกดรีเฟรชหน้าเว็บ (เฉพาะแท็บเดิม ปิดแท็บแล้วหลุดอัตโนมัติเพื่อความปลอดภัย)
      const rawSession = sessionStorage.getItem('sys13SRYh_active_session');
      if (rawSession) {
        const sess = JSON.parse(rawSession);
        if (sess && sess.role === 'student' && sess.username) {
          currentUser = sess;
          const stuNameEl = document.getElementById('student-name');
          if (stuNameEl) stuNameEl.innerText = `${currentUser.name} (รหัส: ${currentUser.username} ม.${currentUser.classroom} เลขที่ ${currentUser.number})`;
          switchView('student-section');
          loadQuiz();
        } else if (sess && (sess.role === 'teacher' || sess.role === 'admin') && sess.username && sess.password) {
          if (typeof restoreTeacherSession === 'function') {
            restoreTeacherSession(sess);
          }
        }
      }
    } catch (e) {}
  });

  function resetStudentLoginLookup() {
    pendingLookupStudent = null;
    const stepLookup = document.getElementById('student-lookup-step');
    const cardConfirm = document.getElementById('student-confirm-card');
    const boxManual = document.getElementById('student-manual-fallback-box');
    if (cardConfirm) cardConfirm.classList.add('hidden');
    if (boxManual) boxManual.classList.add('hidden');
    if (stepLookup) stepLookup.classList.remove('hidden');
    const inp = document.getElementById('student-lookup-id-input');
    if (inp) inp.focus();
  }

  function handleStudentIdLookup() {
    const inp = document.getElementById('student-lookup-id-input');
    const studentId = inp ? inp.value.trim() : '';

    if (!/^[0-9]{4,10}$/.test(studentId)) {
      showPopup('รหัสประจำตัวไม่ถูกต้อง', 'กรุณากรอกรหัสประจำตัวนักเรียนเป็นตัวเลข 4 - 10 หลัก', 'warning');
      return;
    }

    if (typeof google === 'undefined') {
      showPopup('ไม่สามารถเชื่อมต่อได้', 'กรุณาเปิดใช้งานระบบผ่านลิงก์ Web App ของ Google Apps Script เท่านั้น', 'error');
      return;
    }

    const btn = document.getElementById('btn-student-lookup');
    const origHtml = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<span>กำลังค้นหาข้อมูล...</span>';

    google.script.run
      .withSuccessHandler(res => {
        btn.disabled = false;
        btn.innerHTML = origHtml;

        if (res && res.found && res.student) {
          if (res.inactive) {
            pendingLookupStudent = null;
            showPopup(
              'ไม่สามารถเข้าทำแบบทดสอบได้',
              'รหัสนักเรียน ' + res.student.username + ' (' + res.student.name + ') มีสถานะ "' + (res.status || res.student.status) + '" ในระบบ กรุณาติดต่อครูผู้สอน',
              'error'
            );
            return;
          }
          pendingLookupStudent = res.student;
          document.getElementById('confirm-stu-id').innerText = 'รหัส ' + res.student.username;
          document.getElementById('confirm-stu-name').innerText = res.student.name;
          const clsLabel = res.student.classDisplay || (res.student.classroom ? ('ม.' + res.student.classroom.replace(/^ม\./, '')) : (res.student.gradeLevel || '-'));
          document.getElementById('confirm-stu-class').innerText = 'ระดับชั้น ' + clsLabel;
          document.getElementById('confirm-stu-number').innerText = 'เลขที่ ' + (res.student.number || '-');

          document.getElementById('student-lookup-step').classList.add('hidden');
          document.getElementById('student-manual-fallback-box').classList.add('hidden');
          document.getElementById('student-confirm-card').classList.remove('hidden');
        } else if (!res || res.allowManualEntry !== false) {
          // โหมดอนุญาตให้กรอกเอง (และดึงข้อมูลเดิมที่เคยจำไว้ในเครื่องถ้ามี)
          document.getElementById('student-id-input').value = studentId;
          try {
            const cachedProfileRaw = localStorage.getItem('sys13SRYh_manual_profile_' + studentId);
            if (cachedProfileRaw) {
              const cp = JSON.parse(cachedProfileRaw);
              if (cp.name) document.getElementById('student-name-input').value = cp.name;
              if (cp.gradeLevel) document.getElementById('student-level-input').value = cp.gradeLevel;
              if (cp.room) document.getElementById('student-room-input').value = cp.room;
              if (cp.number) document.getElementById('student-number-input').value = cp.number;
            }
          } catch (e) {}

          document.getElementById('student-lookup-step').classList.add('hidden');
          document.getElementById('student-confirm-card').classList.add('hidden');
          document.getElementById('student-manual-fallback-box').classList.remove('hidden');
        } else {
          showPopup(
            'ไม่พบรหัสนักเรียนในระบบ',
            'รหัสประจำตัว ' + studentId + ' ยังไม่อยู่ในฐานข้อมูลรายชื่อนักเรียน กรุณาตรวจสอบตัวเลขอีกครั้ง หรือแจ้งครูผู้สอนเพื่อเพิ่มรายชื่อ',
            'warning'
          );
        }
      })
      .withFailureHandler(err => {
        btn.disabled = false;
        btn.innerHTML = origHtml;
        showPopup('ข้อผิดพลาดในการค้นหา', err.message || 'ไม่สามารถเชื่อมต่อฐานข้อมูลได้', 'error');
      })
      .lookupStudentById(studentId);
  }

  function confirmLookupStudentLogin() {
    if (!pendingLookupStudent) return;
    const stu = pendingLookupStudent;
    const gradeLevel = stu.gradeLevel || ('ม.' + String(stu.classroom || '').split('/')[0]);
    const classNum = gradeLevel.replace('ม.', '');
    const room = stu.room || (String(stu.classroom || '').split('/')[1] || '1');
    const classroom = stu.classroom || (classNum + '/' + room);

    try {
      localStorage.setItem('sys13SRYh_last_student_id', stu.username);
    } catch (e) {}

    currentUser = {
      role: 'student',
      username: String(stu.username),
      name: stu.name,
      classroom: classroom,
      number: String(stu.number || '-'),
      gradeLevel: gradeLevel
    };
    try { sessionStorage.setItem('sys13SRYh_active_session', JSON.stringify(currentUser)); } catch (e) {}
    document.getElementById('student-name').innerText = `${currentUser.name} (รหัส: ${currentUser.username} ม.${currentUser.classroom} เลขที่ ${currentUser.number})`;
    switchView('student-section');
    loadQuiz();
  }

  function handleStudentLogin() {
    const name = document.getElementById('student-name-input').value.trim();
    const studentId = document.getElementById('student-id-input').value.trim();
    const level = document.getElementById('student-level-input').value;
    const room = document.getElementById('student-room-input').value;
    const number = document.getElementById('student-number-input').value.trim();

    if (!name || !studentId || !level || !room || !number) {
      showPopup('ข้อมูลไม่ครบถ้วน', 'กรุณากรอกข้อมูล ชื่อ, รหัสประจำตัว, ระดับชั้น, ห้องเรียน และเลขที่ ให้ครบถ้วน', 'warning');
      return;
    }

    if (!/^[0-9]{4,10}$/.test(studentId)) {
      showPopup('รหัสประจำตัวไม่ถูกต้อง', 'กรุณากรอกรหัสประจำตัวนักเรียนเป็นตัวเลข 4 - 10 หลักเท่านั้น', 'warning');
      return;
    }

    if (typeof google === 'undefined') {
      showPopup('ไม่สามารถเชื่อมต่อได้', 'กรุณาเปิดใช้งานระบบผ่านลิงก์ Web App ของ Google Apps Script เท่านั้น', 'error');
      return;
    }

    const classNum = level.replace('ม.', '');
    const classroom = `${classNum}/${room}`;
    const btn = document.getElementById('btn-student-login');
    const origBtnText = btn ? btn.innerText : 'เข้าสู่ห้องสอบ';
    if (btn) {
      btn.disabled = true;
      btn.innerText = 'กำลังบันทึกข้อมูลลงระบบ...';
    }

    const proceedToExam = (finalProfile) => {
      if (btn) {
        btn.disabled = false;
        btn.innerText = origBtnText;
      }
      const pName = (finalProfile && finalProfile.name) || name;
      const pClass = (finalProfile && finalProfile.classroom) || classroom;
      const pNum = (finalProfile && finalProfile.number) || number;
      const pLevel = (finalProfile && finalProfile.gradeLevel) || level;

      try {
        localStorage.setItem('sys13SRYh_last_student_id', studentId);
        localStorage.setItem('sys13SRYh_manual_profile_' + studentId, JSON.stringify({
          name: pName,
          gradeLevel: pLevel,
          room: room,
          number: pNum
        }));
      } catch (e) {}

      currentUser = {
        role: 'student',
        username: studentId,
        name: pName,
        classroom: pClass,
        number: pNum,
        gradeLevel: pLevel
      };
      try { sessionStorage.setItem('sys13SRYh_active_session', JSON.stringify(currentUser)); } catch (e) {}
      document.getElementById('student-name').innerText = `${pName} (รหัส: ${studentId} ม.${pClass} เลขที่ ${pNum})`;
      switchView('student-section');
      loadQuiz();
    };

    google.script.run
      .withSuccessHandler(res => {
        if (res && res.success) {
          proceedToExam(res.student);
        } else if (res && res.blocked) {
          if (btn) { btn.disabled = false; btn.innerText = origBtnText; }
          showPopup('ปิดการลงทะเบียนด้วยตนเอง', res.message || 'กรุณาติดต่อครูผู้สอนเพื่อเพิ่มรายชื่อในระบบ', 'warning');
        } else {
          // กรณีบันทึกไม่สำเร็จด้วยสาเหตุอื่น ยังอนุญาตให้เข้าสอบได้ แต่แจ้งเตือนไว้ใน console
          console.warn('registerManualStudent warning:', res && res.message);
          proceedToExam(null);
        }
      })
      .withFailureHandler(err => {
        console.warn('registerManualStudent error:', err);
        proceedToExam(null);
      })
      .registerManualStudent({
        studentId: studentId,
        name: name,
        gradeLevel: level,
        room: room,
        number: number
      });
  }

  // ==========================================
  // 2. Load & Render Quiz List
  // ==========================================
  function loadQuiz() {
    document.getElementById('lesson-selection-container').classList.remove('hidden');
    document.getElementById('quiz-content-container').classList.add('hidden');

    const cachedMeta = getCache('meta_' + currentUser.gradeLevel + '_' + currentUser.classroom);
    const cachedQuestions = getCache('qs_' + currentUser.gradeLevel + '_' + currentUser.classroom);

    document.getElementById('lesson-selection-container').innerHTML = `
      <div class="flex justify-center items-center py-10">
        <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span class="ml-3 text-gray-500">กำลังโหลดแบบทดสอบ...</span>
      </div>
    `;

    // ดึงการตั้งค่าบทเรียนล่าสุด (เปิด/ล็อก, เวลา, โหมด, การสุ่ม) และสถานะการส่งข้อสอบจากเซิร์ฟเวอร์สดเสมอ
    // เพื่อให้การแก้ไขของครูมีผลกับนักเรียนทันที ไม่ต้องรอแคช localStorage 5 นาที
    if (cachedQuestions) {
      allQuestions = cachedQuestions || [];
      Promise.all([
        runServerFunction('getLessonSettingsForStudent', currentUser.gradeLevel, currentUser.classroom),
        runServerFunction('getCompletedLessonsForStudent', currentUser.username)
      ])
        .then(([settingsResults, completedResults]) => {
          lessonSettings = (settingsResults && settingsResults[0]) || {};
          lessonLockStatus = (settingsResults && settingsResults[1]) || {};
          lessonModes = (settingsResults && settingsResults[2]) || {};
          lessonRandomConfigs = (settingsResults && settingsResults[3]) || {};
          setCache('meta_' + currentUser.gradeLevel + '_' + currentUser.classroom,
            { timeSettings: lessonSettings, lockStatus: lessonLockStatus, lessonModes: lessonModes, randomConfigs: lessonRandomConfigs });

          if (completedResults && completedResults.completedLessons) {
            completedLessons = completedResults.completedLessons || [];
            latestScoresMap = completedResults.latestScores || {};
          } else {
            completedLessons = completedResults || [];
            latestScoresMap = {};
          }
          renderQuizList();
        })
        .catch(err => {
          console.error("Fresh settings/completed check failed, falling back to cache:", err);
          if (cachedMeta) {
            lessonSettings = cachedMeta.timeSettings || {};
            lessonLockStatus = cachedMeta.lockStatus || {};
            lessonModes = cachedMeta.lessonModes || {};
            lessonRandomConfigs = cachedMeta.randomConfigs || {};
          }
          completedLessons = [];
          latestScoresMap = {};
          renderQuizList();
        });
      return;
    }

    Promise.all([
      runServerFunction('getLessonSettingsForStudent', currentUser.gradeLevel, currentUser.classroom),
      runServerFunction('getQuestionsForStudent', currentUser.gradeLevel, currentUser.classroom),
      runServerFunction('getCompletedLessonsForStudent', currentUser.username)
    ]).then(([settingsResults, questionsResults, completedResults]) => {
      const timeSettings = settingsResults ? settingsResults[0] : {};
      const lockStatus = settingsResults ? settingsResults[1] : {};
      const modes = settingsResults ? settingsResults[2] : {};
      const randomConfigs = settingsResults ? settingsResults[3] : {};
      lessonSettings = timeSettings || {};
      lessonLockStatus = lockStatus || {};
      lessonModes = modes || {};
      lessonRandomConfigs = randomConfigs || {};
      allQuestions = questionsResults || [];

      if (completedResults && completedResults.completedLessons) {
        completedLessons = completedResults.completedLessons || [];
        latestScoresMap = completedResults.latestScores || {};
      } else {
        completedLessons = completedResults || [];
        latestScoresMap = {};
      }

      setCache('meta_' + currentUser.gradeLevel + '_' + currentUser.classroom,
        { timeSettings: lessonSettings, lockStatus: lessonLockStatus, lessonModes: lessonModes, randomConfigs: lessonRandomConfigs });
      setCache('qs_' + currentUser.gradeLevel + '_' + currentUser.classroom, allQuestions);

      renderQuizList();
    }).catch(err => {
      console.error("Quiz load failed:", err);
      showLoadError(err);
    });
  }

  function showLoadError(err) {
    document.getElementById('lesson-selection-container').innerHTML = `
      <div class="p-4 bg-rose-50 border border-rose-200 rounded-xl text-center">
        <p class="text-rose-700 font-bold">เกิดข้อผิดพลาดในการโหลดแบบทดสอบ</p>
        <p class="text-xs text-rose-500 mt-1">${err.message || 'ไม่สามารถติดต่อเซิร์ฟเวอร์ได้'}</p>
        <button onclick="loadQuiz()" class="mt-3 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition-colors">ลองใหม่อีกครั้ง</button>
      </div>
    `;
  }

  let lessonModes = {};
  let lessonRandomConfigs = {};
  let latestScoresMap = {};
  let isAntiCheatEnabled = true;

  function getExamPlanKey(lessonName) {
    return 'sys13SRYh_exam_plan_' + String(currentUser.username || 'guest') + '_' + String(lessonName || '');
  }

  function clearExamPlan(lessonName) {
    try { localStorage.removeItem(getExamPlanKey(lessonName)); } catch (e) {}
  }

  function normalizeClientQuestionType(q) {
    const t = String((q && q.type) || '').trim().toLowerCase();
    const hasE = Boolean((q && q.choices && String(q.choices.E || '').trim()) || (q && q.choiceImages && String(q.choiceImages.E || '').trim()));
    if (t === 'choice5' || t.includes('5')) return 'choice5';
    if (t === 'truefalse' || t === 'true_false' || t === 'tf' || t.includes('ถูก') || t.includes('ผิด')) return 'truefalse';
    if (t === 'fill_in' || t === 'fillin' || t.includes('เติม') || t.includes('อัตนัย')) return 'fill_in';
    return hasE ? 'choice5' : 'choice4';
  }

  function setExamFontSize(size) {
    const valid = ['normal', 'large', 'xlarge'].includes(size) ? size : 'normal';
    const container = document.getElementById('quiz-container');
    if (container) container.setAttribute('data-exam-font', valid);
    try { localStorage.setItem('sys13SRYh_exam_font_size', valid); } catch (e) {}

    ['normal', 'large', 'xlarge'].forEach(key => {
      const btn = document.getElementById(`exam-font-${key}-btn`);
      if (!btn) return;
      if (key === valid) {
        btn.className = 'px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-900 text-white shadow-sm transition-all';
      } else {
        btn.className = 'px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 transition-all';
      }
    });
  }

  function applySavedExamFontSize() {
    let saved = 'normal';
    try { saved = localStorage.getItem('sys13SRYh_exam_font_size') || 'normal'; } catch (e) {}
    setExamFontSize(saved);
  }

  function shuffleArrayCopy(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function renderQuizList() {
    const progWrap = document.getElementById('exam-top-progress-wrap');
    if (progWrap) progWrap.classList.add('hidden');
    const logoutBtn = document.getElementById('student-header-logout-btn');
    if (logoutBtn) logoutBtn.classList.remove('hidden');

    const lessonMap = {};
    allQuestions.forEach(q => {
      const lName = String(q.lesson || 'ทั่วไป (ไม่ระบุบทเรียน)').trim();
      if (!lessonMap[lName]) lessonMap[lName] = 0;
      lessonMap[lName]++;
    });

    Object.keys(lessonSettings).forEach(lName => {
      const trimmed = String(lName).trim();
      if (!lessonMap[trimmed]) lessonMap[trimmed] = 0;
    });

    const lessonNames = Object.keys(lessonMap);

    if (lessonNames.length === 0) {
      document.getElementById('lesson-selection-container').innerHTML = `
        <div class="bg-white border border-slate-200 rounded-2xl p-12 text-center shadow-sm">
          <div class="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3 text-2xl">📭</div>
          <h4 class="font-extrabold text-slate-800 text-base sm:text-lg">ยังไม่มีรายวิชาที่เปิดสอบสำหรับระดับชั้นของคุณ</h4>
          <p class="text-xs sm:text-sm text-slate-500 mt-1">กรุณารอคุณครูผู้สอนเปิดรายวิชา หรือตรวจสอบระดับชั้นอีกครั้ง</p>
        </div>
      `;
      return;
    }

    let html = `
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-2 border-b border-slate-200">
        <div>
          <span class="text-[11px] font-bold uppercase tracking-widest text-teal-600">Available Assessments</span>
          <h3 class="text-xl sm:text-2xl font-extrabold text-slate-900 font-heading mt-0.5">เลือกรายวิชา / ชุดแบบทดสอบ</h3>
        </div>
        <span class="text-xs font-semibold text-slate-500">ทั้งหมด ${lessonNames.length} ชุด</span>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
    `;

    for (const lName of lessonNames) {
      const count = lessonMap[lName] || 0;
      const limitInMinutes = lessonSettings[lName] || 10;
      const isLocked = lessonLockStatus[lName] === true;
      const isCompleted = completedLessons.indexOf(lName) !== -1;
      const mode = lessonModes[lName] || 'exam';
      const latestScoreObj = latestScoresMap[lName];
      const latestScoreDisplay = latestScoreObj ? latestScoreObj.score : null;
      const safeArg = escapeHTML(lName).replace(/'/g, "\\'");

      if (isCompleted && mode === 'practice') {
        const needsUnlock = (isLocked && !unlockedLessons[lName]);
        const clickHandler = needsUnlock ? `openUnlockModal('${safeArg}')` : `startLessonQuiz('${safeArg}')`;
        html += `
          <div onclick="${clickHandler}" class="bg-white p-5 rounded-2xl border-2 ${needsUnlock ? 'border-amber-200 hover:border-amber-500' : 'border-teal-200 hover:border-teal-600'} hover:shadow-lg transition-all cursor-pointer group flex items-center justify-between gap-4">
            <div class="flex items-start gap-3.5 min-w-0">
              <div class="w-11 h-11 rounded-xl ${needsUnlock ? 'bg-amber-50 text-amber-600 group-hover:bg-amber-500' : 'bg-teal-50 text-teal-700 group-hover:bg-teal-600'} group-hover:text-white flex items-center justify-center transition-colors flex-shrink-0 font-bold">${needsUnlock ? '🔒' : '🔄'}</div>
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <h4 class="font-extrabold text-slate-900 text-sm sm:text-base truncate group-hover:text-teal-700">${escapeHTML(lName)}</h4>
                  <span class="text-[10px] bg-teal-50 text-teal-700 font-bold px-2 py-0.5 rounded-md border border-teal-200">โหมดฝึกทบทวน</span>
                  ${needsUnlock ? '<span class="text-[10px] bg-amber-50 text-amber-700 font-bold px-2 py-0.5 rounded-md border border-amber-200">🔒 ล็อค</span>' : ''}
                </div>
                <div class="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1.5">
                  ${latestScoreDisplay !== null ? `<span class="font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">คะแนนล่าสุด: ${latestScoreDisplay}</span>` : ''}
                  ${count > 0 ? `<span>${count} ข้อ</span> • ` : ''}<span>⏱️ ${limitInMinutes} นาที</span>
                </div>
              </div>
            </div>
            <span class="px-3 py-2 rounded-xl ${needsUnlock ? 'bg-amber-500 group-hover:bg-amber-600' : 'bg-slate-900 group-hover:bg-teal-600'} text-white text-xs font-bold transition-colors flex-shrink-0">${needsUnlock ? 'ปลดล็อก' : 'ทำซ้ำ'}</span>
          </div>
        `;
      } else if (isCompleted) {
        html += `
          <div onclick="showPopup('ทำแบบทดสอบแล้ว', 'คุณได้ทำการสอบวิชานี้เสร็จสิ้นและส่งคะแนนแล้ว ไม่สามารถทำซ้ำได้อีกครับ', 'warning')" class="bg-slate-100/80 border border-slate-200 p-5 rounded-2xl flex items-center justify-between gap-4 cursor-pointer">
            <div class="flex items-center gap-3.5 min-w-0">
              <div class="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0 font-bold">✓</div>
              <div class="min-w-0">
                <h4 class="font-bold text-slate-500 text-sm sm:text-base truncate line-through">${escapeHTML(lName)}</h4>
                <p class="text-xs text-emerald-700 font-bold mt-1">ส่งกระดาษคำตอบเรียบร้อยแล้ว${latestScoreDisplay !== null ? ` • คะแนน ${latestScoreDisplay}` : ''}</p>
              </div>
            </div>
            <span class="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold flex-shrink-0">เสร็จสิ้น</span>
          </div>
        `;
      } else if (isLocked && !unlockedLessons[lName]) {
        html += `
          <div onclick="openUnlockModal('${safeArg}')" class="bg-white hover:bg-amber-50/40 p-5 rounded-2xl border border-slate-200 hover:border-amber-400 cursor-pointer flex items-center justify-between gap-4 group transition-all shadow-sm">
            <div class="flex items-center gap-3.5 min-w-0">
              <div class="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 group-hover:bg-amber-500 group-hover:text-white flex items-center justify-center flex-shrink-0 transition-colors">🔒</div>
              <div class="min-w-0">
                <h4 class="font-extrabold text-slate-800 text-sm sm:text-base truncate group-hover:text-amber-800">${escapeHTML(lName)}</h4>
                <p class="text-xs text-amber-600 font-semibold mt-1">ต้องใช้รหัสผ่าน 4 หลักจากครูผู้สอนเพื่อเปิดสอบ</p>
              </div>
            </div>
            <span class="px-3 py-1.5 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 text-xs font-bold flex-shrink-0">ปลดล็อก</span>
          </div>
        `;
      } else {
        const isPractice = (mode === 'practice');
        html += `
          <div onclick="startLessonQuiz('${safeArg}')" class="bg-white p-5 rounded-2xl border border-slate-200 hover:border-teal-500 hover:shadow-lg transition-all cursor-pointer group flex items-center justify-between gap-4 shadow-sm">
            <div class="flex items-start gap-3.5 min-w-0">
              <div class="w-11 h-11 rounded-xl bg-slate-900 group-hover:bg-teal-600 text-teal-400 group-hover:text-white flex items-center justify-center transition-colors flex-shrink-0">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
              </div>
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <h4 class="font-extrabold text-slate-900 text-sm sm:text-base truncate group-hover:text-teal-700 transition-colors">${escapeHTML(lName)}</h4>
                  ${isPractice ? '<span class="text-[10px] bg-teal-50 text-teal-700 font-bold px-2 py-0.5 rounded-md border border-teal-200">โหมดฝึกฝน</span>' : ''}
                </div>
                <p class="text-xs text-slate-500 mt-1.5 font-medium">${count > 0 ? `จำนวน <b class="text-slate-700">${count} ข้อ</b> • ` : ''}เวลาสอบ <b class="text-teal-700">${limitInMinutes} นาที</b></p>
              </div>
            </div>
            <span class="px-3.5 py-2 rounded-xl bg-slate-100 group-hover:bg-slate-900 text-slate-700 group-hover:text-white text-xs font-bold transition-all flex items-center gap-1 flex-shrink-0">
              เริ่มสอบ →
            </span>
          </div>
        `;
      }
    }
    html += '</div>';
    document.getElementById('lesson-selection-container').innerHTML = html;
  }

  // ==========================================
  // 3. Quiz Execution & Flow
  // ==========================================
  let studentWebcamStream = null;
  let aiVisionInterval = null;
  let noFaceCount = 0;
  let multipleFacesCount = 0;
  let cameraBlockedCount = 0;
  let latestCameraSnapshot = '';

  async function initStudentWebcam() {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        return false;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 320 }, height: { ideal: 240 }, facingMode: 'user' },
        audio: false
      });
      studentWebcamStream = stream;
      const videoEl = document.getElementById('student-webcam');
      if (videoEl) {
        videoEl.srcObject = stream;
        videoEl.play().catch(() => {});
      }
      startAIVisionMonitoring();
      return true;
    } catch (err) {
      console.warn('Webcam permission denied or unavailable:', err);
      return false;
    }
  }

  function stopStudentWebcam() {
    if (aiVisionInterval) {
      clearInterval(aiVisionInterval);
      aiVisionInterval = null;
    }
    if (studentWebcamStream) {
      studentWebcamStream.getTracks().forEach(t => t.stop());
      studentWebcamStream = null;
    }
    const videoEl = document.getElementById('student-webcam');
    if (videoEl) videoEl.srcObject = null;
  }

  function startAIVisionMonitoring() {
    if (aiVisionInterval) clearInterval(aiVisionInterval);
    aiVisionInterval = setInterval(analyzeWebcamFrame, 3000);
  }

  function analyzeWebcamFrame() {
    if (!isTakingExam || !studentWebcamStream) return;
    const video = document.getElementById('student-webcam');
    const canvas = document.getElementById('ai-vision-canvas');
    if (!video || !canvas || video.readyState < 2) return;

    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    try {
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imgData.data;
      let totalBrightness = 0;
      let skinPixels = 0;

      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i+1];
        const b = data[i+2];
        const brightness = (r + g + b) / 3;
        totalBrightness += brightness;

        if (r > 60 && g > 40 && b > 20 && r > g && r > b && (r - Math.min(g, b)) > 15) {
          skinPixels++;
        }
      }

      const avgBrightness = totalBrightness / (data.length / 4);
      const totalPixels = data.length / 4;
      const skinRatio = skinPixels / totalPixels;

      if (avgBrightness < 15) {
        cameraBlockedCount++;
      } else if (skinRatio < 0.02) {
        noFaceCount++;
      }

      latestCameraSnapshot = canvas.toDataURL('image/jpeg', 0.35);
    } catch (e) {}
  }

  let examViewMode = 'single'; // 'single' | 'all'
  let currentQuestionIndex = 0;
  let flaggedQuestions = {}; // { [row]: true }

  function setExamViewMode(mode) {
    examViewMode = (mode === 'all') ? 'all' : 'single';
    applyExamViewModeUI();
    updateNavigationProgress();
  }

  function applyExamViewModeUI() {
    const btnSingle = document.getElementById('exam-mode-single-btn');
    const btnAll = document.getElementById('exam-mode-all-btn');
    const singleBar = document.getElementById('single-question-nav-bar');

    if (btnSingle && btnAll) {
      if (examViewMode === 'single') {
        btnSingle.className = 'px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-900 text-white shadow-sm transition-all flex items-center gap-1.5';
        btnAll.className = 'px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 transition-all flex items-center gap-1.5';
      } else {
        btnAll.className = 'px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-900 text-white shadow-sm transition-all flex items-center gap-1.5';
        btnSingle.className = 'px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 transition-all flex items-center gap-1.5';
      }
    }

    if (!globalQuestions || globalQuestions.length === 0) return;
    if (currentQuestionIndex < 0) currentQuestionIndex = 0;
    if (currentQuestionIndex >= globalQuestions.length) currentQuestionIndex = globalQuestions.length - 1;

    globalQuestions.forEach((_, idx) => {
      const card = document.getElementById('question-card-' + idx);
      if (!card) return;
      if (examViewMode === 'single') {
        if (idx === currentQuestionIndex) card.classList.remove('hidden');
        else card.classList.add('hidden');
      } else {
        card.classList.remove('hidden');
      }
    });

    if (singleBar) {
      if (examViewMode === 'single') {
        singleBar.classList.remove('hidden');
        const counter = document.getElementById('single-question-counter');
        if (counter) counter.innerText = `ข้อที่ ${currentQuestionIndex + 1} / ${globalQuestions.length}`;
        const prevBtn = document.getElementById('btn-prev-question');
        const nextBtn = document.getElementById('btn-next-question');
        if (prevBtn) prevBtn.disabled = (currentQuestionIndex <= 0);
        if (nextBtn) {
          if (currentQuestionIndex >= globalQuestions.length - 1) {
            nextBtn.innerHTML = '<span>ดูภาพรวมทุกข้อ</span>';
          } else {
            nextBtn.innerHTML = '<span>ข้อถัดไป</span><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path></svg>';
          }
        }
      } else {
        singleBar.classList.add('hidden');
      }
    }
  }

  function stepExamQuestion(delta) {
    if (!globalQuestions || globalQuestions.length === 0) return;
    if (delta > 0 && currentQuestionIndex >= globalQuestions.length - 1) {
      setExamViewMode('all');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    currentQuestionIndex = Math.max(0, Math.min(globalQuestions.length - 1, currentQuestionIndex + delta));
    applyExamViewModeUI();
    updateNavigationProgress();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function toggleQuestionFlag(index) {
    if (!globalQuestions || !globalQuestions[index]) return;
    const rowId = globalQuestions[index].row;
    if (flaggedQuestions[rowId]) {
      delete flaggedQuestions[rowId];
    } else {
      flaggedQuestions[rowId] = true;
    }
    updateFlagButtonUI(index);
    saveExamProgress();
    updateNavigationProgress();
  }

  function updateFlagButtonUI(index) {
    if (!globalQuestions || !globalQuestions[index]) return;
    const btn = document.getElementById('flag-btn-' + index);
    if (!btn) return;
    const isFlagged = Boolean(flaggedQuestions[globalQuestions[index].row]);
    if (isFlagged) {
      btn.className = 'px-2.5 py-1 rounded-lg bg-amber-500 text-white border border-amber-500 text-xs font-bold flex items-center gap-1 transition-all shadow-sm';
      btn.innerHTML = '<span>🚩 ปักธงทบทวนแล้ว</span>';
    } else {
      btn.className = 'px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-amber-50 text-slate-600 hover:text-amber-700 border border-slate-200 hover:border-amber-300 text-xs font-semibold flex items-center gap-1 transition-all';
      btn.innerHTML = '<span>🏳️ ปักธงไว้ทบทวน</span>';
    }
  }

  async function startLessonQuiz(lessonName) {
    const mode = lessonModes[lessonName] || 'exam';
    if (completedLessons.indexOf(lessonName) !== -1 && mode !== 'practice') {
      showPopup('ทำแบบทดสอบแล้ว', 'คุณได้ทำการสอบวิชานี้เสร็จสิ้นและส่งคะแนนแล้ว ไม่สามารถทำซ้ำได้อีกครับ', 'warning');
      return;
    }
    if (lessonLockStatus[lessonName] === true && !unlockedLessons[lessonName]) {
      openUnlockModal(lessonName);
      return;
    }

    const targetTrimmed = String(lessonName || '').trim().toLowerCase();
    let filteredQuestions = allQuestions.filter(q => String(q.lesson || 'ทั่วไป (ไม่ระบุบทเรียน)').trim().toLowerCase() === targetTrimmed);

    // หากยังไม่มีข้อสอบในแคชฝั่งหน้าเว็บ (เช่น เพิ่งปลดล็อกหรือครูเพิ่งเปิดบทเรียน) ให้ดึงสดจากเซิร์ฟเวอร์ทันที
    if (filteredQuestions.length === 0) {
      try {
        showFloatingToast('กำลังโหลดชุดข้อสอบจากเซิร์ฟเวอร์...', 'info');
        const pass = (unlockedPasscodes && unlockedPasscodes[lessonName]) ? unlockedPasscodes[lessonName] : '';
        const fetched = await runServerFunction('getQuestionsForLesson', lessonName, currentUser.gradeLevel, currentUser.classroom, pass);
        if (Array.isArray(fetched) && fetched.length > 0) {
          allQuestions = allQuestions.filter(q => String(q.lesson || '').trim().toLowerCase() !== targetTrimmed).concat(fetched);
          filteredQuestions = fetched;
        }
      } catch (fetchErr) {
        console.warn('Lazy load lesson questions failed:', fetchErr);
      }
    }

    if (filteredQuestions.length === 0) {
      showPopup('ไม่พบข้อสอบ', `ยังไม่มีข้อสอบในบทเรียน "${lessonName}" สำหรับระดับชั้นนี้ หรือยังไม่ได้อัปโหลดข้อสอบ`, 'warning');
      return;
    }

    isAntiCheatEnabled = (mode === 'exam');
    if (isAntiCheatEnabled) {
      enterFullScreen();
    }

    currentLesson = lessonName;
    currentQuestionIndex = 0;
    flaggedQuestions = {};
    examViewMode = 'single';

    document.getElementById('lesson-selection-container').classList.add('hidden');
    document.getElementById('quiz-content-container').classList.remove('hidden');
    const progWrap = document.getElementById('exam-top-progress-wrap');
    if (progWrap) progWrap.classList.remove('hidden');
    const logoutBtn = document.getElementById('student-header-logout-btn');
    if (logoutBtn) logoutBtn.classList.add('hidden');

    document.getElementById('current-lesson-title').innerText = `${lessonName}${mode === 'practice' ? ' (โหมดฝึกฝน/ทบทวน)' : ''}`;
    isTakingExam = true;
    examStartTime = Date.now();
    tabSwitchCount = 0;
    fullscreenExitCount = 0;
    noFaceCount = 0;
    multipleFacesCount = 0;
    cameraBlockedCount = 0;

    const btn = document.getElementById('submit-quiz-btn');
    if (btn) {
      btn.innerHTML = '<svg class="w-5 h-5 text-teal-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg><span>ส่งกระดาษคำตอบ</span>';
      btn.disabled = false;
    }

    // ใช้การตั้งค่าการสุ่มขั้นสูงของบทเรียน (จำชุดที่สุ่มไว้ในเครื่องระหว่างสอบเพื่อกันรีเฟรชเปลี่ยนชุด)
    const rCfg = lessonRandomConfigs[lessonName] || { randomCount: 0, shuffleQuestions: true, shuffleChoices: false };
    const planKey = getExamPlanKey(lessonName);
    let savedPlan = null;
    try {
      const rawPlan = localStorage.getItem(planKey);
      if (rawPlan) savedPlan = JSON.parse(rawPlan);
    } catch (e) {}

    const qById = {};
    filteredQuestions.forEach(q => {
      qById[(q.sheetName || '') + '_' + q.row] = q;
    });

    let chosenQuestions = [];
    let choiceOrderMap = {};
    const cfgSig = `${rCfg.randomCount || 0}|${rCfg.shuffleQuestions !== false ? 1 : 0}|${rCfg.shuffleChoices === true ? 1 : 0}`;
    let hasSavedAnswers = false;
    try { hasSavedAnswers = Boolean(localStorage.getItem(getSaveKey())); } catch (e) {}

    const canReuseSavedPlan = savedPlan &&
      Array.isArray(savedPlan.ids) &&
      savedPlan.ids.length > 0 &&
      savedPlan.ids.every(id => qById[id]) &&
      (hasSavedAnswers || savedPlan.cfgSig === cfgSig);

    if (canReuseSavedPlan) {
      chosenQuestions = savedPlan.ids.map(id => qById[id]);
      choiceOrderMap = savedPlan.choiceOrders || {};
    } else {
      chosenQuestions = (rCfg.shuffleQuestions !== false) ? shuffleArrayCopy(filteredQuestions) : filteredQuestions.slice();
      if (rCfg.randomCount > 0 && rCfg.randomCount < chosenQuestions.length) {
        chosenQuestions = chosenQuestions.slice(0, rCfg.randomCount);
      }
      chosenQuestions.forEach(q => {
        const qId = (q.sheetName || '') + '_' + q.row;
        const qType = normalizeClientQuestionType(q);
        if (qType === 'choice4' || qType === 'choice5') {
          const baseKeys = (qType === 'choice5') ? ['A', 'B', 'C', 'D', 'E'] : ['A', 'B', 'C', 'D'];
          choiceOrderMap[qId] = rCfg.shuffleChoices ? shuffleArrayCopy(baseKeys) : baseKeys;
        }
      });
      try {
        localStorage.setItem(planKey, JSON.stringify({
          cfgSig: cfgSig,
          ids: chosenQuestions.map(q => (q.sheetName || '') + '_' + q.row),
          choiceOrders: choiceOrderMap
        }));
      } catch (e) {}
    }

    globalQuestions = chosenQuestions;
    const displayLabels = ['A', 'B', 'C', 'D', 'E'];
    let html = '';
    globalQuestions.forEach((q, index) => {
      const qType = normalizeClientQuestionType(q);
      const qId = (q.sheetName || '') + '_' + q.row;
      let choicesHtml = '';

      if (qType === 'truefalse') {
        choicesHtml = `
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mt-4">
            <label class="exam-choice-card flex items-center gap-3 p-4 border-2 border-slate-200 rounded-2xl cursor-pointer bg-white">
              <input type="radio" name="q${index}" value="TRUE" onchange="handleAnswerChange()" class="sr-only">
              <span class="choice-key-badge w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center font-extrabold text-sm">T</span>
              <span class="font-bold text-base text-slate-800">ถูก / ใช่ (TRUE)</span>
            </label>
            <label class="exam-choice-card flex items-center gap-3 p-4 border-2 border-slate-200 rounded-2xl cursor-pointer bg-white">
              <input type="radio" name="q${index}" value="FALSE" onchange="handleAnswerChange()" class="sr-only">
              <span class="choice-key-badge w-8 h-8 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 flex items-center justify-center font-extrabold text-sm">F</span>
              <span class="font-bold text-base text-slate-800">ผิด / ไม่ใช่ (FALSE)</span>
            </label>
          </div>
        `;
      } else if (qType === 'fill_in') {
        choicesHtml = `
          <div class="mt-4 p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
            <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider">พิมพ์คำตอบของคุณ</label>
            <input type="text" id="q-input-${index}" oninput="handleFillinChange(${index})" placeholder="ระบุข้อความหรือตัวเลขคำตอบ..." class="w-full px-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-600 bg-white text-slate-900 font-semibold text-sm sm:text-base">
          </div>
        `;
      } else {
        const defaultKeys = (qType === 'choice5') ? ['A', 'B', 'C', 'D', 'E'] : ['A', 'B', 'C', 'D'];
        const keys = (choiceOrderMap[qId] && choiceOrderMap[qId].length === defaultKeys.length) ? choiceOrderMap[qId] : defaultKeys;
        const choicesArr = keys.map((k, pos) => ({
          key: k,
          displayLabel: displayLabels[pos] || k,
          text: q.choices ? (q.choices[k] || '') : '',
          imageUrl: q.choiceImages ? (q.choiceImages[k] || '') : ''
        }));

        const hasAnyChoiceImage = choicesArr.some(c => c.imageUrl && c.imageUrl.trim() !== '');

        if (hasAnyChoiceImage) {
          choicesHtml = `<div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mt-4">`;
          choicesArr.forEach(c => {
            choicesHtml += `
              <label class="exam-choice-card flex flex-col p-3.5 border-2 border-slate-200 rounded-2xl cursor-pointer bg-white">
                <div class="flex items-start gap-3 mb-2">
                  <input type="radio" name="q${index}" value="${c.key}" onchange="handleAnswerChange()" class="sr-only">
                  <span class="choice-key-badge w-7 h-7 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 text-center text-xs font-extrabold leading-7 flex-shrink-0 transition-colors">${c.displayLabel}</span>
                  <span class="exam-choice-text font-semibold text-slate-800 text-base leading-relaxed pt-0.5 whitespace-pre-wrap">${escapeHTML(c.text)}</span>
                </div>
                ${c.imageUrl ? `
                  <div class="relative mt-1 bg-slate-50 rounded-xl overflow-hidden border border-slate-100 flex items-center justify-center p-2">
                    <img src="${escapeHTML(c.imageUrl)}" loading="lazy" class="max-h-40 object-contain rounded-lg" alt="รูปตัวเลือก ${c.displayLabel}">
                    <button type="button" onclick="event.preventDefault(); event.stopPropagation(); zoomQuizImage('${escapeHTML(c.imageUrl).replace(/'/g, "\\'") }')" class="absolute bottom-2 right-2 bg-slate-900/75 hover:bg-slate-900 text-white px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 shadow">
                      🔍 ขยาย
                    </button>
                  </div>
                ` : ''}
              </label>
            `;
          });
          choicesHtml += `</div>`;
        } else {
          choicesHtml = `<div class="space-y-2.5 mt-4">`;
          choicesArr.forEach(c => {
            choicesHtml += `
              <label class="exam-choice-card flex items-center gap-3.5 p-3.5 sm:p-4 border-2 border-slate-200 rounded-xl cursor-pointer bg-white text-sm sm:text-base">
                <input type="radio" name="q${index}" value="${c.key}" onchange="handleAnswerChange()" class="sr-only">
                <span class="choice-key-badge w-8 h-8 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 flex items-center justify-center text-xs sm:text-sm font-extrabold flex-shrink-0 transition-colors">${c.displayLabel}</span>
                <span class="exam-choice-text text-slate-800 font-medium leading-relaxed flex-1 whitespace-pre-wrap">${escapeHTML(c.text)}</span>
              </label>
            `;
          });
          choicesHtml += `</div>`;
        }
      }

      html += `
        <div id="question-card-${index}" class="bg-white p-5 sm:p-7 rounded-2xl border border-slate-200 shadow-sm scroll-mt-24">
          <div class="flex items-center justify-between gap-2 pb-3.5 mb-4 border-b border-slate-100">
            <span class="inline-flex items-center px-3 py-1 rounded-lg bg-slate-900 text-teal-300 text-xs font-extrabold tracking-wide">
              ข้อที่ ${index + 1} จาก ${globalQuestions.length}
            </span>
            <button type="button" id="flag-btn-${index}" onclick="toggleQuestionFlag(${index})" class="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-amber-50 text-slate-600 hover:text-amber-700 border border-slate-200 hover:border-amber-300 text-xs font-semibold flex items-center gap-1 transition-all">
              <span>🏳️ ปักธงไว้ทบทวน</span>
            </button>
          </div>

          <p class="exam-question-text font-bold text-lg sm:text-xl text-slate-900 leading-relaxed whitespace-pre-wrap">${escapeHTML(q.question)}</p>

          ${q.imageUrl && q.imageUrl !== '' ? `
            <div class="my-4 flex justify-center relative bg-slate-50 border border-slate-200/80 rounded-2xl p-3">
              <img src="${escapeHTML(q.imageUrl)}" loading="lazy" class="max-w-full max-h-72 md:max-h-80 object-contain rounded-xl cursor-pointer" onclick="zoomQuizImage('${escapeHTML(q.imageUrl).replace(/'/g, "\\'") }')" alt="รูปประกอบข้อสอบ">
              <button type="button" onclick="zoomQuizImage('${escapeHTML(q.imageUrl).replace(/'/g, "\\'") }')" class="absolute bottom-3 right-3 bg-slate-900/80 hover:bg-slate-900 text-white px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1 shadow">
                🔍 ดูรูปขยาย
              </button>
            </div>
          ` : ''}

          ${choicesHtml}
        </div>
      `;
    });
    document.getElementById('quiz-container').innerHTML = html;
    applySavedExamFontSize();

    renderNavigationGrid();
    restoreExamProgress();
    applyExamViewModeUI();
    updateNavigationProgress();

    const limitInMinutes = lessonSettings[lessonName] || 10;
    const totalSeconds = limitInMinutes * 60;

    const saveKey = getSaveKey();
    const saved = localStorage.getItem(saveKey);
    let endTime;
    let startTime = Date.now();
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.startTime) startTime = parsed.startTime;
        if (parsed.endTime && parsed.endTime > Date.now()) endTime = parsed.endTime;
      } catch (e) {}
    }
    examStartTime = startTime;
    if (!endTime) {
      endTime = Date.now() + totalSeconds * 1000;
      saveExamProgress(endTime, startTime);
    }
    startTimer(endTime);
  }

  function backToLessons() {
    exitFullScreen();
    isTakingExam = false;
    clearInterval(countdownInterval);
    stopStudentWebcam();
    document.getElementById('timer-display').classList.add('hidden');
    const progWrap = document.getElementById('exam-top-progress-wrap');
    if (progWrap) progWrap.classList.add('hidden');
    const logoutBtn = document.getElementById('student-header-logout-btn');
    if (logoutBtn) logoutBtn.classList.remove('hidden');
    document.getElementById('quiz-content-container').classList.add('hidden');
    document.getElementById('lesson-selection-container').classList.remove('hidden');
    const nav = document.getElementById('quiz-navigation');
    if (nav) nav.classList.add('hidden');
  }

  let currentExamEndTime = 0;

  function startTimer(endTime) {
    currentExamEndTime = endTime;
    const display = document.getElementById('time-left');
    const timerBox = document.getElementById('timer-display');
    timerBox.classList.remove('hidden', 'bg-rose-600', 'animate-pulse');
    timerBox.classList.add('bg-slate-900', 'text-white');

    clearInterval(countdownInterval);
    countdownInterval = setInterval(function () {
      const remaining = Math.max(0, Math.floor((currentExamEndTime - Date.now()) / 1000));
      let minutes = Math.floor(remaining / 60);
      let seconds = remaining % 60;

      minutes = minutes < 10 ? '0' + minutes : minutes;
      seconds = seconds < 10 ? '0' + seconds : seconds;
      display.textContent = minutes + ':' + seconds;

      if (remaining <= 60) {
        timerBox.classList.remove('bg-slate-900');
        timerBox.classList.add('bg-rose-600', 'text-white', 'animate-pulse');
      }

      if (remaining <= 0) {
        clearInterval(countdownInterval);
        showPopup('หมดเวลาสอบ!', 'ระบบกำลังส่งกระดาษคำตอบของคุณโดยอัตโนมัติ', 'warning', () => {
          calculateScore(true);
        });
      }
    }, 1000);
  }

  // ==========================================
  // 4. Exam Submission & Scoring
  // ==========================================
  function calculateScore(isAuto = false) {
    if (!isTakingExam && !isAuto) return;

    let status = "ปกติ";
    let remarks = "ส่งปกติ";
    
    let history = [];
    if (tabSwitchCount > 0) history.push(`สลับจอ ${tabSwitchCount} ครั้ง`);
    if (fullscreenExitCount > 0) history.push(`ออกเต็มจอ ${fullscreenExitCount} ครั้ง`);
    if (rightClickCount > 0) history.push(`พยายามคลิกขวา ${rightClickCount} ครั้ง`);
    if (copyPasteCount > 0) history.push(`พยายามคัดลอก/วาง ${copyPasteCount} ครั้ง`);
    if (devToolsShortcutCount > 0) history.push(`พยายามเปิด F12/ปุ่มลัด ${devToolsShortcutCount} ครั้ง`);

    if (isAuto) {
      if (tabSwitchCount >= 2 || fullscreenExitCount >= 2) {
        status = "ส่งอัตโนมัติ (ผิดกฎ)";
        let reasons = [];
        if (tabSwitchCount >= 2) reasons.push(`สลับจอ ${tabSwitchCount} ครั้ง`);
        if (fullscreenExitCount >= 2) reasons.push(`ออกเต็มจอ ${fullscreenExitCount} ครั้ง`);
        remarks = "ระบบส่งอัตโนมัติเนื่องจาก: " + reasons.join(", ");
        if (history.length > 0) {
          remarks += ` (ประวัติรวม: ${history.join(", ")})`;
        }
      } else {
        status = "หมดเวลาสอบ";
        remarks = "ระบบส่งอัตโนมัติเนื่องจากหมดเวลา" + (history.length > 0 ? ` (ประวัติ: ${history.join(", ")})` : "");
      }
    } else {
      if (history.length > 0) {
        status = "ปกติ (มีเตือน)";
        remarks = `ส่งปกติ (ประวัติ: ${history.join(", ")})`;
      } else {
        status = "ปกติ";
        remarks = "ส่งปกติ";
      }
    }
    
    let examStartTimeVal = examStartTime || Date.now();
    let elapsedSec = Math.max(1, Math.round((Date.now() - examStartTimeVal) / 1000));
    let timeSpentStr = formatTimeSpent(elapsedSec);

    const infractionInfo = {
      status: status,
      remarks: remarks,
      timeSpent: timeSpentStr,
      timeSpentSeconds: elapsedSec
    };

    if (!isAuto) {
      let unansweredCount = 0;
      globalQuestions.forEach((q, index) => {
        const qType = q.type || 'choice4';
        if (qType === 'fill_in') {
          const input = document.getElementById(`q-input-${index}`);
          if (!input || input.value.trim() === '') unansweredCount++;
        } else {
          const selected = document.querySelector(`input[name="q${index}"]:checked`);
          if (!selected) unansweredCount++;
        }
      });
      
      let title = "ยืนยันการส่งข้อสอบ";
      let message = "คุณต้องการส่งกระดาษคำตอบและบันทึกคะแนนใช่หรือไม่?";
      let type = "primary";
      if (unansweredCount > 0) {
        title = "ยังมีข้อสอบที่ยังไม่ตอบ";
        message = `คุณยังไม่ได้ตอบอีก ${unansweredCount} ข้อ\nคุณยืนยันที่จะส่งกระดาษคำตอบใช่หรือไม่?`;
        type = "warning";
      }
      
      isSubmittingExam = true;
      showConfirm(title, message, () => {
        isSubmittingExam = false;
        _doSubmitExam(infractionInfo);
      }, () => {
        isSubmittingExam = false;
      }, 'ส่งคำตอบ', 'กลับไปทำต่อ', type);
      return;
    }

    _doSubmitExam(infractionInfo);
  }

  function _doSubmitExam(infractionInfo) {
    exitFullScreen();
    isTakingExam = false;
    clearInterval(countdownInterval);
    stopStudentWebcam();
    
    const nav = document.getElementById('quiz-navigation');
    if (nav) nav.classList.add('hidden');

    if (!infractionInfo) infractionInfo = {};
    if (!infractionInfo.timeSpent || infractionInfo.timeSpent === '-') {
      let examStartTimeVal = examStartTime || Date.now();
      let elapsedSec = Math.max(1, Math.round((Date.now() - examStartTimeVal) / 1000));
      infractionInfo.timeSpent = formatTimeSpent(elapsedSec);
      infractionInfo.timeSpentSeconds = elapsedSec;
    }
    
    let studentAnswers = [];
    globalQuestions.forEach((q, index) => {
      const qType = q.type || 'choice4';
      let ans = '';
      if (qType === 'fill_in') {
        const input = document.getElementById(`q-input-${index}`);
        ans = input ? input.value.trim() : '';
      } else {
        const selected = document.querySelector(`input[name="q${index}"]:checked`);
        ans = selected ? selected.value : '';
      }
      studentAnswers.push({
        row: q.row,
        sheetName: q.sheetName || '',
        answer: ans
      });
    });
    
    const btn = document.getElementById('submit-quiz-btn');
    if (btn) {
      btn.innerText = 'กำลังตรวจคำตอบ...';
      btn.disabled = true;
    }

        const payloadObj = {
      studentInfo: currentUser,
      lesson: currentLesson,
      studentAnswers: studentAnswers,
      infractionInfo: infractionInfo,
      timestamp: Date.now()
    };
    
    const backupCode = generateEncryptedBackupCode(payloadObj);
    savePendingSubmission(payloadObj);

    const maxRetries = 2;
    let attempt = 0;

    function trySubmit() {
      attempt++;
      if (typeof google !== 'undefined') {
        google.script.run
          .withSuccessHandler(res => {
            if (res && res.success) {
              clearExamProgress();
              clearExamDraft(currentLesson);
              clearExamPlan(currentLesson);
              removePendingSubmission(currentLesson, currentUser.username);
              const spentTimeDisplay = res.timeSpent || (infractionInfo && infractionInfo.timeSpent) || '-';
              const bd = res.breakdown || null;
              let breakdownHtml = '';
              if (bd) {
                const chips = [];
                if (bd.choiceTotal > 0) chips.push(`<span class="px-2.5 py-1 rounded-lg bg-teal-50 border border-teal-200 text-teal-700 font-bold text-xs">ปรนัย ${bd.choiceScore}/${bd.choiceTotal}</span>`);
                if (bd.tfTotal > 0) chips.push(`<span class="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 font-bold text-xs">ถูก/ผิด ${bd.tfScore}/${bd.tfTotal}</span>`);
                if (bd.fillTotal > 0) chips.push(`<span class="px-2.5 py-1 rounded-lg bg-sky-50 border border-sky-200 text-sky-700 font-bold text-xs">เติมคำตอบ ${bd.fillScore}/${bd.fillTotal}</span>`);
                if (chips.length > 0) {
                  breakdownHtml = `<div class="flex flex-wrap justify-center gap-1.5 pt-1">${chips.join('')}</div>`;
                }
              }
              showPopup('สรุปผลคะแนน', `
                <div class="text-center space-y-3">
                  <p class="font-bold text-gray-800 text-base sm:text-lg">บทเรียน: ${escapeHTML(currentLesson)}</p>
                  <div class="inline-block bg-emerald-50 border border-emerald-200 text-emerald-700 px-6 py-3 rounded-2xl">
                    <span class="text-[11px] uppercase font-bold tracking-wider text-emerald-600 block mb-1">คะแนนรวมที่ได้</span>
                    <span class="text-3xl sm:text-4xl font-extrabold">${res.score} / ${res.total}</span>
                  </div>
                  ${breakdownHtml}
                  <div class="flex justify-center">
                    <span class="inline-flex items-center gap-1.5 bg-purple-50 border border-purple-200 text-purple-700 px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold">
                      ⏱️ เวลาที่ใช้: ${escapeHTML(spentTimeDisplay)}
                    </span>
                  </div>
                  <p class="text-xs text-gray-500 pt-1">บันทึกข้อมูลคะแนนเรียบร้อยแล้ว</p>
                </div>
              `, 'success', () => {
                logout();
              });
            } else {
              if (attempt <= maxRetries) {
                if (btn) btn.innerText = `กำลังส่งผลสอบ (พยายามครั้งที่ ${attempt + 1})...`;
                setTimeout(trySubmit, 1500 + Math.random() * 1000);
              } else {
                if (btn) {
                  btn.innerText = 'ส่งคำตอบ';
                  btn.disabled = false;
                }
                showBackupModal(backupCode);
              }
            }
          })
          .withFailureHandler(err => {
            if (attempt <= maxRetries) {
              if (btn) btn.innerText = `กำลังส่งผลสอบ (พยายามครั้งที่ ${attempt + 1})...`;
              setTimeout(trySubmit, 1500 + Math.random() * 1000);
            } else {
              if (btn) {
                btn.innerText = 'ส่งคำตอบ';
                btn.disabled = false;
              }
              showBackupModal(backupCode);
            }
          })
          .evaluateAndSubmitExam(currentUser, currentLesson, studentAnswers, infractionInfo);
      } else {
        showBackupModal(backupCode);
      }
    }

    trySubmit();
  }

  // ==========================================
  // 5. Unlock Lesson Passcode
  // ==========================================
  let currentUnlockingLesson = '';
  let unlockedPasscodes = {};

  function openUnlockModal(lessonName) {
    currentUnlockingLesson = lessonName;
    document.getElementById('unlock-passcode-input').value = '';
    const modal = document.getElementById('unlock-lesson-modal');
    const content = document.getElementById('unlock-lesson-content');
    modal.classList.remove('hidden');
    setTimeout(() => {
      modal.classList.add('opacity-100');
      content.classList.remove('scale-95', 'opacity-0');
      content.classList.add('scale-100', 'opacity-100');
      document.getElementById('unlock-passcode-input').focus();
    }, 10);
  }

  function closeUnlockModal() {
    const modal = document.getElementById('unlock-lesson-modal');
    const content = document.getElementById('unlock-lesson-content');
    modal.classList.remove('opacity-100');
    content.classList.remove('scale-100', 'opacity-100');
    content.classList.add('scale-95', 'opacity-0');
    setTimeout(() => modal.classList.add('hidden'), 300);
    currentUnlockingLesson = '';
  }

  function submitUnlockPasscode() {
    const passcode = document.getElementById('unlock-passcode-input').value.trim();
    if (passcode.length < 4) {
      showPopup('ข้อมูลไม่ครบถ้วน', 'กรุณากรอกรหัสผ่านปลดล็อกให้ครบ 4 หลัก', 'warning');
      return;
    }
    
    const submitBtn = document.querySelector('button[onclick="submitUnlockPasscode()"]');
    const originalText = submitBtn.innerText;
    submitBtn.disabled = true;
    submitBtn.innerText = 'กำลังตรวจสอบ...';

    google.script.run.withSuccessHandler(res => {
      submitBtn.disabled = false;
      submitBtn.innerText = originalText;
      
      if (res && res.success) {
        const lessonToStart = currentUnlockingLesson;
        unlockedLessons[lessonToStart] = true;
        unlockedPasscodes[lessonToStart] = passcode;
        if (Array.isArray(res.questions) && res.questions.length > 0) {
          const targetLower = String(lessonToStart || '').trim().toLowerCase();
          allQuestions = allQuestions.filter(q => String(q.lesson || '').trim().toLowerCase() !== targetLower).concat(res.questions);
        }
        closeUnlockModal();
        showPopup('ปลดล็อกสำเร็จ', 'คุณสามารถเข้าทำแบบทดสอบบทเรียนนี้ได้แล้ว', 'success', () => {
          startLessonQuiz(lessonToStart);
        });
      } else {
        showPopup('รหัสผ่านไม่ถูกต้อง', (res && res.message) || 'รหัสผ่านปลดล็อกไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง', 'error');
      }
    }).withFailureHandler(err => {
      submitBtn.disabled = false;
      submitBtn.innerText = originalText;
      handleServerError(err);
    }).verifyLessonPasscode(currentUnlockingLesson, passcode, currentUser.gradeLevel, currentUser.classroom);
  }

  // ==========================================
  // 6. Navigation Grid & Progress (Answered / Flagged / Unanswered + Progress Bar)
  // ==========================================
  function renderNavigationGrid() {
    const container = document.getElementById('nav-grid-container');
    if (!container) return;

    let html = '';
    globalQuestions.forEach((q, index) => {
      html += `
        <button type="button" id="nav-btn-${index}" onclick="scrollToQuestion(${index})" class="h-10 rounded-xl border border-slate-200 bg-slate-100 text-slate-700 font-bold text-sm flex items-center justify-center hover:border-teal-500 transition-all">
          ${index + 1}
        </button>
      `;
    });
    container.innerHTML = html;
    updateNavigationProgress();
    document.getElementById('quiz-navigation').classList.remove('hidden');
  }

  function updateNavigationProgress() {
    if (!globalQuestions || globalQuestions.length === 0) return;
    let answeredCount = 0;

    globalQuestions.forEach((q, index) => {
      const qType = normalizeClientQuestionType(q);
      let isAnswered = false;
      if (qType === 'fill_in') {
        const input = document.getElementById(`q-input-${index}`);
        if (input && input.value.trim() !== '') isAnswered = true;
      } else {
        const selected = document.querySelector(`input[name="q${index}"]:checked`);
        if (selected) isAnswered = true;
      }

      if (isAnswered) answeredCount++;

      const isFlagged = Boolean(flaggedQuestions[q.row]);
      const isCurrent = (examViewMode === 'single' && index === currentQuestionIndex);
      const btn = document.getElementById(`nav-btn-${index}`);

      if (btn) {
        let cls = 'h-10 rounded-xl font-extrabold text-sm flex items-center justify-center transition-all relative ';
        if (isFlagged) {
          cls += 'bg-amber-500 text-white border border-amber-500 shadow-sm ';
        } else if (isAnswered) {
          cls += 'bg-teal-600 text-white border border-teal-600 shadow-sm ';
        } else {
          cls += 'bg-slate-100 text-slate-700 border border-slate-200 hover:border-teal-400 ';
        }
        if (isCurrent) {
          cls += 'ring-2 ring-teal-500 ring-offset-2 ring-offset-white dark:ring-offset-slate-900 scale-105 ';
        }
        btn.className = cls;
        btn.innerHTML = isFlagged ? `${index + 1}<span class="text-[10px] ml-0.5">🚩</span>` : `${index + 1}`;
      }
    });

    const pct = Math.round((answeredCount / Math.max(1, globalQuestions.length)) * 100);
    const progressText = document.getElementById('nav-progress-text');
    if (progressText) {
      progressText.innerText = `${answeredCount}/${globalQuestions.length}`;
    }
    const progressPct = document.getElementById('nav-progress-pct');
    if (progressPct) {
      progressPct.innerText = `${pct}%`;
    }
    const sideBar = document.getElementById('nav-sidebar-progress-bar');
    if (sideBar) {
      sideBar.style.width = pct + '%';
    }
    const progBar = document.getElementById('exam-top-progress-bar');
    if (progBar) {
      progBar.style.width = pct + '%';
    }
  }

  function jumpToNextUnanswered() {
    if (!globalQuestions || globalQuestions.length === 0) return;
    const total = globalQuestions.length;
    const start = (examViewMode === 'single') ? (currentQuestionIndex + 1) % total : 0;
    for (let offset = 0; offset < total; offset++) {
      const idx = (start + offset) % total;
      const q = globalQuestions[idx];
      const qType = normalizeClientQuestionType(q);
      let isAnswered = false;
      if (qType === 'fill_in') {
        const input = document.getElementById(`q-input-${idx}`);
        if (input && input.value.trim() !== '') isAnswered = true;
      } else {
        if (document.querySelector(`input[name="q${idx}"]:checked`)) isAnswered = true;
      }
      if (!isAnswered) {
        scrollToQuestion(idx);
        return;
      }
    }
    showFloatingToast('คุณตอบครบทุกข้อแล้ว! พร้อมส่งกระดาษคำตอบได้เลยครับ', 'success');
  }

  // รองรับการทำข้อสอบด้วยคีย์บอร์ด (←/→ เปลี่ยนข้อ, 1-5 / A-E เลือกตัวเลือก, T/F ถูก-ผิด, R ปักธง)
  document.addEventListener('keydown', function (e) {
    if (!isTakingExam || !globalQuestions || globalQuestions.length === 0) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    const active = document.activeElement;
    const isTyping = active && (active.tagName === 'INPUT' && active.type !== 'radio' && active.type !== 'checkbox' || active.tagName === 'TEXTAREA' || active.tagName === 'SELECT');
    if (isTyping) {
      if (e.key === 'Escape') {
        active.blur();
      }
      return;
    }

    // อย่าทำงานหากมี Popup / Modal เปิดอยู่
    const popup = document.getElementById('custom-popup');
    const confirmModal = document.getElementById('custom-confirm-modal');
    if ((popup && !popup.classList.contains('hidden')) || (confirmModal && !confirmModal.classList.contains('hidden'))) {
      return;
    }

    const key = e.key;
    const keyUpper = key.toUpperCase();

    if (key === 'ArrowLeft') {
      if (examViewMode === 'single') {
        e.preventDefault();
        stepExamQuestion(-1);
      }
      return;
    }
    if (key === 'ArrowRight') {
      if (examViewMode === 'single') {
        e.preventDefault();
        stepExamQuestion(1);
      }
      return;
    }

    const idx = currentQuestionIndex;
    const q = globalQuestions[idx];
    if (!q) return;
    const qType = normalizeClientQuestionType(q);

    if (keyUpper === 'R') {
      e.preventDefault();
      toggleQuestionFlag(idx);
      return;
    }

    if (qType === 'fill_in') {
      if (key === 'Enter') {
        const input = document.getElementById(`q-input-${idx}`);
        if (input) {
          e.preventDefault();
          input.focus();
        }
      }
      return;
    }

    const radios = Array.from(document.querySelectorAll(`input[name="q${idx}"]`));
    if (radios.length === 0) return;

    if (qType === 'truefalse') {
      let targetVal = null;
      if (key === '1' || keyUpper === 'T') targetVal = 'TRUE';
      else if (key === '2' || keyUpper === 'F') targetVal = 'FALSE';
      if (targetVal) {
        const match = radios.find(r => r.value === targetVal);
        if (match) {
          e.preventDefault();
          match.checked = true;
          handleAnswerChange();
        }
      }
      return;
    }

    // choice4 / choice5: กด 1-5 หรือ A-E เพื่อเลือกตัวเลือกตามลำดับที่แสดงบนหน้าจอ
    const posMap = { '1': 0, '2': 1, '3': 2, '4': 3, '5': 4, 'A': 0, 'B': 1, 'C': 2, 'D': 3, 'E': 4 };
    if (posMap.hasOwnProperty(keyUpper)) {
      const targetRadio = radios[posMap[keyUpper]];
      if (targetRadio) {
        e.preventDefault();
        targetRadio.checked = true;
        handleAnswerChange();
      }
    }
  });

  function scrollToQuestion(index) {
    if (examViewMode === 'single') {
      currentQuestionIndex = index;
      applyExamViewModeUI();
      updateNavigationProgress();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      const card = document.getElementById(`question-card-${index}`);
      if (card) {
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }

    if (window.innerWidth < 1024) {
      const wrapper = document.getElementById('nav-grid-wrapper');
      const arrow = document.getElementById('nav-arrow');
      if (wrapper && !wrapper.classList.contains('hidden')) {
        wrapper.classList.add('hidden');
        if (arrow) arrow.classList.remove('rotate-0');
        if (arrow) arrow.classList.add('rotate-180');
      }
    }
  }

  function toggleNavGrid() {
    if (window.innerWidth >= 1024) return;
    const wrapper = document.getElementById('nav-grid-wrapper');
    const arrow = document.getElementById('nav-arrow');
    if (wrapper) {
      if (wrapper.classList.contains('hidden')) {
        wrapper.classList.remove('hidden');
        if (arrow) arrow.classList.remove('rotate-180');
        if (arrow) arrow.classList.add('rotate-0');
      } else {
        wrapper.classList.add('hidden');
        if (arrow) arrow.classList.remove('rotate-0');
        if (arrow) arrow.classList.add('rotate-180');
      }
    }
  }

  // ==========================================
  // 7. Auto-save & Restore Progress (Answers + Flags + Infractions)
  // ==========================================
  let examStartTime = null;

  function formatTimeSpent(seconds) {
    const s = Math.max(1, Math.round(seconds || 0));
    const m = Math.floor(s / 60);
    const sec = s % 60;
    if (m > 0) {
      return `${m} นาที ${sec} วินาที`;
    }
    return `${sec} วินาที`;
  }

  function getSaveKey() {
    return `sys13SRYh_exam_progress_${currentUser.username}_${currentLesson}`;
  }

  function saveExamProgress(endTimeOverride, startTimeOverride) {
    if (!currentUser.username || !currentLesson) return;
    const saveKey = getSaveKey();
    let existing = {};
    try { existing = JSON.parse(localStorage.getItem(saveKey) || '{}'); } catch (e) {}
    const progress = {
      answers: {},
      flags: flaggedQuestions || {},
      startTime: startTimeOverride || examStartTime || existing.startTime || Date.now(),
      endTime: endTimeOverride || existing.endTime || null,
      infractions: {
        tabSwitch: tabSwitchCount,
        fullscreenExit: fullscreenExitCount,
        rightClick: rightClickCount,
        copyPaste: copyPasteCount,
        devTools: devToolsShortcutCount
      }
    };
    globalQuestions.forEach((q, index) => {
      const qType = q.type || 'choice4';
      if (qType === 'fill_in') {
        const input = document.getElementById(`q-input-${index}`);
        if (input && input.value.trim() !== '') {
          progress.answers[q.row] = input.value.trim();
        }
      } else {
        const selected = document.querySelector(`input[name="q${index}"]:checked`);
        if (selected) {
          progress.answers[q.row] = selected.value;
        }
      }
    });
    localStorage.setItem(saveKey, JSON.stringify(progress));
  }

  function restoreExamProgress() {
    if (!currentUser.username || !currentLesson) return;
    const saved = localStorage.getItem(getSaveKey());
    if (saved) {
      try {
        const progress = JSON.parse(saved);
        if (progress.startTime) {
          examStartTime = progress.startTime;
        }
        if (progress.flags && typeof progress.flags === 'object') {
          flaggedQuestions = progress.flags;
        }
        if (progress.answers) {
          globalQuestions.forEach((q, index) => {
            const savedAnswer = progress.answers[q.row];
            if (savedAnswer !== undefined && savedAnswer !== null) {
              const qType = q.type || 'choice4';
              if (qType === 'fill_in') {
                const input = document.getElementById(`q-input-${index}`);
                if (input) input.value = savedAnswer;
              } else {
                const radio = document.querySelector(`input[name="q${index}"][value="${savedAnswer}"]`);
                if (radio) radio.checked = true;
              }
            }
            updateFlagButtonUI(index);
          });
        }
        if (progress.infractions) {
          tabSwitchCount = progress.infractions.tabSwitch || 0;
          fullscreenExitCount = progress.infractions.fullscreenExit || 0;
          rightClickCount = progress.infractions.rightClick || 0;
          copyPasteCount = progress.infractions.copyPaste || 0;
          devToolsShortcutCount = progress.infractions.devTools || 0;
        }
        updateNavigationProgress();
      } catch (e) {
        console.error('Error restoring progress:', e);
      }
    }
  }

  function clearExamProgress() {
    if (!currentUser.username || !currentLesson) return;
    localStorage.removeItem(getSaveKey());
  }

  function handleAnswerChange() {
    saveExamProgress();
    updateNavigationProgress();
  }

  function handleFillinChange(index) {
    saveExamProgress();
    updateNavigationProgress();
  }

  function zoomQuizImage(url) {
    if (!url) return;
    const modal = document.getElementById('image-zoom-modal');
    const img = document.getElementById('image-zoom-img');
    if (img) img.src = url;
    if (modal) {
      modal.classList.remove('hidden');
      setTimeout(() => modal.classList.add('opacity-100'), 10);
    }
  }

  function closeImageZoom() {
    const modal = document.getElementById('image-zoom-modal');
    if (modal) {
      modal.classList.remove('opacity-100');
      setTimeout(() => {
        modal.classList.add('hidden');
        const img = document.getElementById('image-zoom-img');
        if (img) img.src = '';
      }, 300);
    }
  }

  // ==========================================
  // 8. Anti-Cheat Event Listeners
  // ==========================================
  window.addEventListener('beforeunload', function (e) {
    if (isTakingExam && isAntiCheatEnabled) {
      e.preventDefault();
      e.returnValue = '';
    }
  });

  document.addEventListener('contextmenu', event => {
    if (isTakingExam && isAntiCheatEnabled) {
      event.preventDefault();
      rightClickCount++;
      showPopup('ไม่อนุญาต!', 'ไม่อนุญาตให้คลิกขวาในระหว่างการทำแบบทดสอบ', 'warning');
      saveExamProgress();
    }
  });

  ['copy', 'cut', 'paste'].forEach(evt => {
    document.addEventListener(evt, e => {
      if (isTakingExam && isAntiCheatEnabled) {
        e.preventDefault();
        copyPasteCount++;
        showPopup('ไม่อนุญาต!', 'ไม่อนุญาตให้คัดลอก, ตัด, หรือวางข้อความในระหว่างการทำแบบทดสอบ', 'warning');
        saveExamProgress();
      }
    });
  });

  document.addEventListener('keydown', e => {
    if (isTakingExam && isAntiCheatEnabled) {
      if (e.key === 'F12' || 
         (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'J' || e.key === 'C')) || 
         (e.ctrlKey && (e.key === 'U' || e.key === 'C' || e.key === 'V' || e.key === 'P'))) {
        e.preventDefault();
        devToolsShortcutCount++;
        showPopup('ไม่อนุญาต!', 'ไม่อนุญาตให้ใช้ปุ่มลัดนี้ หรือเปิดเครื่องมือสำหรับนักพัฒนา (DevTools)', 'warning');
        saveExamProgress();
      }
    }
  });

  let lastFocusViolationAt = 0;

  function showExamFocusShield() {
    const shield = document.getElementById('exam-focus-shield');
    if (shield) shield.classList.remove('hidden');
  }

  function hideExamFocusShield() {
    const shield = document.getElementById('exam-focus-shield');
    if (shield) shield.classList.add('hidden');
  }

  function resumeExamFromShield() {
    hideExamFocusShield();
    if (isTakingExam && isAntiCheatEnabled && !isSubmittingExam) {
      enterFullScreen();
    }
  }

  function handleFocusViolation(reasonLabel) {
    if (!isTakingExam || !isAntiCheatEnabled || isSubmittingExam) return;
    // ช่วงผ่อนผัน 2.5 วินาทีแรกตอนเข้าโหมดเต็มจอ
    if (examStartTime && (Date.now() - examStartTime) < 2500) return;

    showExamFocusShield();

    // Debounce 1.5 วินาที เพื่อไม่ให้นับซ้ำหาก blur และ visibilitychange ทำงานพร้อมกันจากการกด Alt+Tab ครั้งเดียว
    const now = Date.now();
    if (now - lastFocusViolationAt < 1500) return;
    lastFocusViolationAt = now;

    tabSwitchCount++;
    saveExamProgress();

    if (tabSwitchCount >= 2) {
      hideExamFocusShield();
      calculateScore(true);
    } else {
      showPopup('คำเตือน! (ครั้งที่ 1)', 'ตรวจพบการสลับแท็บหรือสลับหน้าต่าง (Alt+Tab) ระหว่างทำข้อสอบ\nหากพบการทำผิดอีกครั้ง ระบบจะส่งคำตอบของคุณโดยอัตโนมัติทันที', 'warning', () => {
        resumeExamFromShield();
      });
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (isTakingExam && isAntiCheatEnabled && !isSubmittingExam) {
      if (document.hidden) {
        handleFocusViolation('สลับแท็บ / พับหน้าต่าง');
      } else {
        hideExamFocusShield();
      }
    }
  });

  window.addEventListener('blur', () => {
    if (!isTakingExam || !isAntiCheatEnabled || isSubmittingExam) return;
    // รอ 120ms เพื่อแยกกรณีคลิกองค์ประกอบภายในหน้าเว็บออกจากกรณีหลุดโฟกัสไปโปรแกรมอื่น (Alt+Tab)
    setTimeout(() => {
      if (!isTakingExam || !isAntiCheatEnabled || isSubmittingExam) return;
      if (!document.hasFocus()) {
        handleFocusViolation('สลับหน้าต่าง (Alt+Tab / หลุดโฟกัส)');
      }
    }, 120);
  });

  window.addEventListener('focus', () => {
    if (isTakingExam && isAntiCheatEnabled && !isSubmittingExam) {
      hideExamFocusShield();
    }
  });

  let isSubmittingExam = false;

  function initFullscreenListeners() {
    const fullscreenEvents = ['fullscreenchange', 'webkitfullscreenchange', 'mozfullscreenchange', 'MSFullscreenChange'];
    fullscreenEvents.forEach(eventName => {
      document.addEventListener(eventName, handleFullscreenChange);
    });
  }

  function handleFullscreenChange() {
    if (!isTakingExam || isSubmittingExam || !isAntiCheatEnabled) return;
    
    const isFullscreenSupported = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled || document.mozFullScreenEnabled || document.msFullscreenEnabled);
    if (!isFullscreenSupported) return;

    const isFullscreen = document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement;
    
    if (!isFullscreen) {
      fullscreenExitCount++;
      saveExamProgress();
      if (fullscreenExitCount >= 2) {
        showPopup(
          'ส่งข้อสอบอัตโนมัติ!', 
          'คุณออกจากโหมดเต็มหน้าจอเกินจำนวนที่กำหนด ระบบขอส่งข้อสอบของคุณโดยอัตโนมัติทันที', 
          'error', 
          () => {
            calculateScore(true);
          }
        );
      } else {
        showPopup(
          'คำเตือน! (ครั้งที่ 1)', 
          'การทำแบบทดสอบนี้ต้องอยู่ในโหมดเต็มจอเท่านั้น กรุณากดปุ่มด้านล่างเพื่อกลับเข้าสู่โหมดเต็มจอและทำข้อสอบต่อ หากออกจากโหมดเต็มจออีกครั้ง ระบบจะส่งคำตอบของคุณโดยอัตโนมัติทันที', 
          'warning', 
          () => {
            enterFullScreen();
          }
        );
      }
    }
  }

  initFullscreenListeners();
