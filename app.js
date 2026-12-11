/* ============================================================================
 * Dolaşım Sistemi Robot Simülasyonu — Versiyon 2
 * Öğretmen/Öğrenci Girişi, Birim Tabanlı Parkur, Sağ Tık/Sıralama, XLS/PDF Rapor
 * ========================================================================== */

const DEFAULT_TEACHER_PASS = 'fen2026';
const TEACHER_ACCOUNT_KEY = 'dolasim_v2_teacher_account';
const LOG_STORAGE_KEY = 'dolasim_v2_process_logs';

function getTeacherAccount() {
  try {
    return JSON.parse(localStorage.getItem(TEACHER_ACCOUNT_KEY) || 'null');
  } catch {
    return null;
  }
}

function saveTeacherAccount(email, password) {
  try {
    localStorage.setItem(TEACHER_ACCOUNT_KEY, JSON.stringify({ email, password }));
  } catch {
    // ignore
  }
}

function getActiveTeacherPassword() {
  const acc = getTeacherAccount();
  return acc && acc.password ? acc.password : DEFAULT_TEACHER_PASS;
}

// --- 1. YENİ HARİTA DÜĞÜMLERİ VE DAMAR YOLLARI (Yüzde % cinsinden 0..100) ---
const NODES = {
  sol_karincik: { x: 58.0, y: 57.2, label: 'Sol Karıncık (Başla/Bitir)', zone: 'heart_lv' },
  aort_cikis_sag: { x: 92.1, y: 57.2, label: 'Aort Sağ Çıkış Köşesi', zone: 'path' },
  aort_alt_sag: { x: 92.1, y: 86.6, label: 'Aort Alt Sağ Köşe', zone: 'path' },
  vucut_giris: { x: 58.0, y: 86.6, label: 'Vücut Organları (Kılcallar)', zone: 'body' },
  toplar_alt_sol: { x: 17.0, y: 86.6, label: 'Alt Ana Toplardamar Köşesi', zone: 'path' },
  toplar_ust_sol: { x: 17.0, y: 41.5, label: 'Üst Toplardamar Köşesi', zone: 'path' },
  sag_kulakcik: { x: 42.4, y: 41.5, label: 'Sağ Kulakçık', zone: 'heart_ra' },
  sag_karincik: { x: 42.4, y: 57.2, label: 'Sağ Karıncık', zone: 'heart_rv' },
  akciger_alt_sol: { x: 7.2, y: 57.2, label: 'Akciğer Atardamarı Alt Köşe', zone: 'path' },
  akciger_ust_sol: { x: 7.2, y: 11.9, label: 'Akciğer Atardamarı Üst Köşe', zone: 'path' },
  akciger_giris: { x: 34.0, y: 11.9, label: 'Akciğerler (Alveoller)', zone: 'lungs' },
  akciger_ust_sag: { x: 92.1, y: 11.9, label: 'Akciğer Toplardamarı Üst Köşe', zone: 'path' },
  akciger_orta_sag: { x: 92.1, y: 41.5, label: 'Akciğer Toplardamarı Alt Köşe', zone: 'path' },
  sol_kulakcik: { x: 58.0, y: 41.5, label: 'Sol Kulakçık', zone: 'heart_la' }
};

const EDGES = [
  { id: 'e1', from: 'sol_karincik', to: 'aort_cikis_sag', dir: 0, color: 'red', units: 4 },
  { id: 'e2', from: 'aort_cikis_sag', to: 'aort_alt_sag', dir: 90, color: 'red', units: 5 },
  { id: 'e3', from: 'aort_alt_sag', to: 'vucut_giris', dir: 180, color: 'red', units: 4 },
  { id: 'e4', from: 'vucut_giris', to: 'toplar_alt_sol', dir: 180, color: 'blue', units: 5, requiresExchange: 'body' },
  { id: 'e5', from: 'toplar_alt_sol', to: 'toplar_ust_sol', dir: -90, color: 'blue', units: 8 },
  { id: 'e6', from: 'toplar_ust_sol', to: 'sag_kulakcik', dir: 0, color: 'blue', units: 3 },
  { id: 'e7', from: 'sag_kulakcik', to: 'sag_karincik', dir: 90, color: 'blue', units: 3 },
  { id: 'e8', from: 'sag_karincik', to: 'akciger_alt_sol', dir: 180, color: 'blue', units: 4 },
  { id: 'e9', from: 'akciger_alt_sol', to: 'akciger_ust_sol', dir: -90, color: 'blue', units: 8 },
  { id: 'e10', from: 'akciger_ust_sol', to: 'akciger_giris', dir: 0, color: 'blue', units: 3 },
  { id: 'e11', from: 'akciger_giris', to: 'akciger_ust_sag', dir: 0, color: 'red', units: 7, requiresExchange: 'lungs' },
  { id: 'e12', from: 'akciger_ust_sag', to: 'akciger_orta_sag', dir: 90, color: 'red', units: 5 },
  { id: 'e13', from: 'akciger_orta_sag', to: 'sol_kulakcik', dir: 180, color: 'red', units: 4 },
  { id: 'e14', from: 'sol_kulakcik', to: 'sol_karincik', dir: 90, color: 'red', units: 3 }
];

// --- 2. GÖREV TANIMLARI ---
const MISSIONS = {
  1: {
    id: 1,
    title: 'Görev 1: Büyük Kan Dolaşımı (Vücut Rotası)',
    desc: 'Robotu kalbin sol karıncığından ("Başla") çıkar, parkurdaki birimleri sayarak kırmızı hat üzerinden vücut organlarına ulaştır, madde alışverişi yapıp mavi hatla sağ kulakçığa döndür.',
    startNode: 'sol_karincik',
    startAngle: 0,
    startBlood: 'clean',
    targetNodes: ['sag_kulakcik'],
    optimalBlocks: 13,
    sample: () => [
      mkBlock('move_units', { units: 4 }),
      mkBlock('turn_right'),
      mkBlock('move_units', { units: 5 }),
      mkBlock('turn_right'),
      mkBlock('move_units', { units: 4 }),
      mkBlock('exchange_body'),
      mkBlock('set_dirty'),
      mkBlock('move_units', { units: 5 }),
      mkBlock('turn_right'),
      mkBlock('move_units', { units: 8 }),
      mkBlock('turn_right'),
      mkBlock('move_units', { units: 3 })
    ]
  },
  2: {
    id: 2,
    title: 'Görev 2: Küçük Kan Dolaşımı (Akciğer Rotası)',
    desc: 'Robotu kalbin sağ karıncığından çıkar, birimleri sayarak mavi hatla akciğerlere ulaştır, gaz değişimi yapıp kırmızı hatla kalbin sol karıncığına döndür.',
    startNode: 'sag_karincik',
    startAngle: 180,
    startBlood: 'dirty',
    targetNodes: ['sol_kulakcik', 'sol_karincik'],
    optimalBlocks: 15,
    sample: () => [
      mkBlock('move_units', { units: 4 }),
      mkBlock('turn_right'),
      mkBlock('move_units', { units: 8 }),
      mkBlock('turn_right'),
      mkBlock('move_units', { units: 3 }),
      mkBlock('exchange_lungs'),
      mkBlock('set_clean'),
      mkBlock('move_units', { units: 7 }),
      mkBlock('turn_right'),
      mkBlock('move_units', { units: 5 }),
      mkBlock('turn_right'),
      mkBlock('move_units', { units: 4 }),
      mkBlock('turn_left'),
      mkBlock('move_units', { units: 3 })
    ]
  },
  3: {
    id: 3,
    title: 'Görev 3: Tam Tur (Kesintisiz Dolaşım)',
    desc: 'Büyük ve küçük kan dolaşımını birim kodlarıyla tek bir algoritmada ardışık olarak tamamla ve "Başla ve bitir noktası"na geri dön!',
    startNode: 'sol_karincik',
    startAngle: 0,
    startBlood: 'clean',
    targetNodes: ['sol_karincik'],
    optimalBlocks: 28,
    sample: () => [
      mkBlock('move_units', { units: 4 }),
      mkBlock('turn_right'),
      mkBlock('move_units', { units: 5 }),
      mkBlock('turn_right'),
      mkBlock('move_units', { units: 4 }),
      mkBlock('exchange_body'),
      mkBlock('set_dirty'),
      mkBlock('move_units', { units: 5 }),
      mkBlock('turn_right'),
      mkBlock('move_units', { units: 8 }),
      mkBlock('turn_right'),
      mkBlock('move_units', { units: 3 }),
      mkBlock('turn_right'),
      mkBlock('move_units', { units: 3 }),
      mkBlock('turn_right'),
      mkBlock('move_units', { units: 4 }),
      mkBlock('turn_right'),
      mkBlock('move_units', { units: 8 }),
      mkBlock('turn_right'),
      mkBlock('move_units', { units: 3 }),
      mkBlock('exchange_lungs'),
      mkBlock('set_clean'),
      mkBlock('move_units', { units: 7 }),
      mkBlock('turn_right'),
      mkBlock('move_units', { units: 5 }),
      mkBlock('turn_right'),
      mkBlock('move_units', { units: 4 }),
      mkBlock('turn_left'),
      mkBlock('move_units', { units: 3 })
    ]
  }
};

// --- 3. BLOK PALETİ (Kan Durumu = Yeşil, Gaz Değişimi = Mor) ---
const BLOCK_DEFS = [
  {
    type: 'move_units',
    category: 'motion',
    cssCat: 'cat-motion',
    label: 'İleri Git',
    isContainer: false,
    defaultParams: { units: 4 }
  },
  {
    type: 'turn_right',
    category: 'motion',
    cssCat: 'cat-motion',
    label: '90° Sağa Dön',
    isContainer: false
  },
  {
    type: 'turn_left',
    category: 'motion',
    cssCat: 'cat-motion',
    label: '90° Sola Dön',
    isContainer: false
  },
  // Kan Durumu Blokları -> YEŞİL (cat-science)
  {
    type: 'set_clean',
    category: 'science',
    cssCat: 'cat-science',
    label: 'Kan Durumu: Temiz Kan (Kırmızı LED Yak)',
    isContainer: false
  },
  {
    type: 'set_dirty',
    category: 'science',
    cssCat: 'cat-science',
    label: 'Kan Durumu: Kirli Kan (Mavi LED Yak)',
    isContainer: false
  },
  // Gaz Değişimi Blokları -> MOR (cat-sensor)
  {
    type: 'exchange_lungs',
    category: 'gas',
    cssCat: 'cat-sensor',
    label: 'Akciğerlerde Gaz Değişimi Yap (CO₂ Bırak, O₂ Al)',
    isContainer: false
  },
  {
    type: 'exchange_body',
    category: 'gas',
    cssCat: 'cat-sensor',
    label: 'Vücut Hücrelerinde Madde Alışverişi Yap (O₂ Bırak, CO₂ Al)',
    isContainer: false
  },
  // Kontrol Blokları -> TURUNCU (cat-control)
  {
    type: 'repeat',
    category: 'control',
    cssCat: 'cat-control',
    label: 'Defa Tekrarla',
    isContainer: true,
    defaultParams: { count: 3 }
  },
  {
    type: 'if_color',
    category: 'control',
    cssCat: 'cat-control',
    label: 'Eğer (Çizgi Rengi ==',
    isContainer: true,
    defaultParams: { color: 'blue' }
  },
  {
    type: 'wait_2s',
    category: 'control',
    cssCat: 'cat-control',
    label: '2 Saniye Bekle',
    isContainer: false
  }
];

let uidCounter = 1;
function mkBlock(type, params = {}, children = []) {
  const def = BLOCK_DEFS.find(d => d.type === type);
  return {
    id: 'blk_' + (uidCounter++),
    type,
    params: { ...(def?.defaultParams || {}), ...params },
    children
  };
}

function cloneBlockDeep(blk) {
  return {
    id: 'blk_' + (uidCounter++),
    type: blk.type,
    params: { ...(blk.params || {}) },
    children: (blk.children || []).map(cloneBlockDeep)
  };
}

// --- 4. UYGULAMA DURUMU (STATE) ---
const state = {
  user: {
    role: 'student', // 'student' | 'teacher'
    name: 'Misafir Öğrenci',
    classInfo: '-'
  },
  sampleUnlocked: false,
  unlockPurpose: 'sample', // 'sample' | 'report'
  missionId: 1,
  activeCat: 'all',
  showGrid: true,
  program: [],
  clipboard: null,
  ctxTarget: null, // { list, index, block }
  running: false,
  abortFlag: false,
  speed: 1,
  logs: loadLogs(),
  robot: {
    nodeId: 'sol_karincik',
    edgeId: null,
    unitOffset: 0,
    x: 58.0,
    y: 57.2,
    angle: 0,
    blood: 'clean',
    lineColor: 'red',
    didBodyExchange: false,
    didLungsExchange: false
  }
};

function loadLogs() {
  try {
    return JSON.parse(localStorage.getItem(LOG_STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveLogs() {
  try {
    localStorage.setItem(LOG_STORAGE_KEY, JSON.stringify(state.logs));
  } catch {
    // ignore storage quota errors
  }
}

function addProcessLog(status, details, scienceScore = '-', efficiencyScore = '-') {
  const m = MISSIONS[state.missionId];
  const entry = {
    timestamp: new Date().toLocaleString('tr-TR'),
    student: state.user.role === 'teacher'
      ? 'Öğretmen (Demo)'
      : `${state.user.name} (${state.user.classInfo})`,
    mission: m.title,
    status, // 'Başarılı' | 'Hata'
    scienceScore,
    efficiencyScore,
    blockCount: countBlocks(state.program),
    details
  };
  state.logs.unshift(entry);
  saveLogs();
}

// --- 5. DOM REFERANSLARI ---
const el = {
  authScreen: document.getElementById('auth-screen'),
  studentName: document.getElementById('student-name'),
  studentClass: document.getElementById('student-class'),
  tabTeacherLogin: document.getElementById('tab-teacher-login'),
  tabTeacherRegister: document.getElementById('tab-teacher-register'),
  teacherLoginForm: document.getElementById('teacher-login-form'),
  teacherRegisterForm: document.getElementById('teacher-register-form'),
  teacherEmail: document.getElementById('teacher-email'),
  teacherPass: document.getElementById('teacher-pass'),
  teacherLoginError: document.getElementById('teacher-login-error'),
  teacherLoginInfo: document.getElementById('teacher-login-info'),
  btnForgotPass: document.getElementById('btn-forgot-pass'),
  teacherRegEmail: document.getElementById('teacher-reg-email'),
  teacherRegPass: document.getElementById('teacher-reg-pass'),
  teacherRegPass2: document.getElementById('teacher-reg-pass2'),
  teacherRegError: document.getElementById('teacher-reg-error'),
  teacherRegInfo: document.getElementById('teacher-reg-info'),
  btnRegisterTeacher: document.getElementById('btn-register-teacher'),
  btnLoginStudent: document.getElementById('btn-login-student'),
  btnLoginTeacher: document.getElementById('btn-login-teacher'),
  userRoleBadge: document.getElementById('user-role-badge'),
  btnLogout: document.getElementById('btn-logout'),

  paletteList: document.getElementById('palette-list'),
  rootStack: document.getElementById('root-stack'),
  workspaceCanvas: document.getElementById('workspace-canvas'),
  emptyPlaceholder: document.getElementById('empty-placeholder'),
  blockCounter: document.getElementById('block-counter'),
  robotWrapper: document.getElementById('robot-wrapper'),
  robotLed: document.getElementById('robot-led'),
  unitGridLayer: document.getElementById('unit-grid-layer'),
  trailLayer: document.getElementById('trail-layer'),
  landmarkLayer: document.getElementById('landmark-layer'),
  fxLayer: document.getElementById('fx-layer'),
  telLocation: document.getElementById('tel-location'),
  telBlood: document.getElementById('tel-blood'),
  telSensor: document.getElementById('tel-sensor'),
  speedRange: document.getElementById('speed-range'),
  speedLabel: document.getElementById('speed-label'),
  missionTitle: document.getElementById('mission-title'),
  missionDesc: document.getElementById('mission-desc'),
  hatBlockText: document.getElementById('hat-block-text'),
  btnRun: document.getElementById('btn-run'),
  btnStop: document.getElementById('btn-stop'),
  btnReset: document.getElementById('btn-reset'),
  btnSample: document.getElementById('btn-sample'),
  btnClear: document.getElementById('btn-clear'),
  btnGridToggle: document.getElementById('btn-grid-toggle'),
  btnReport: document.getElementById('btn-report'),

  ctxMenu: document.getElementById('block-context-menu'),
  ctxPaste: document.getElementById('ctx-paste'),

  unlockModal: document.getElementById('unlock-modal'),
  unlockTitle: document.getElementById('unlock-title'),
  unlockDesc: document.getElementById('unlock-desc'),
  unlockPassInput: document.getElementById('unlock-pass-input'),
  unlockError: document.getElementById('unlock-error'),
  btnUnlockCancel: document.getElementById('btn-unlock-cancel'),
  btnUnlockConfirm: document.getElementById('btn-unlock-confirm'),

  reportModal: document.getElementById('report-modal'),
  repTotal: document.getElementById('rep-total'),
  repSuccess: document.getElementById('rep-success'),
  repErrors: document.getElementById('rep-errors'),
  repAvgSci: document.getElementById('rep-avg-sci'),
  reportTbody: document.getElementById('report-tbody'),
  btnExportXls: document.getElementById('btn-export-xls'),
  btnExportPdf: document.getElementById('btn-export-pdf'),
  btnClearLogs: document.getElementById('btn-clear-logs'),
  btnReportClose: document.getElementById('btn-report-close'),

  feedbackToast: document.getElementById('feedback-toast'),
  feedbackIcon: document.getElementById('feedback-icon'),
  feedbackTitle: document.getElementById('feedback-title'),
  feedbackMessage: document.getElementById('feedback-message'),
  feedbackClose: document.getElementById('feedback-close'),
  resultModal: document.getElementById('result-modal'),
  resultStars: document.getElementById('result-stars'),
  resultTitle: document.getElementById('result-title'),
  resultSubtitle: document.getElementById('result-subtitle'),
  scoreScience: document.getElementById('score-science'),
  scoreEfficiency: document.getElementById('score-efficiency'),
  scoreBlocks: document.getElementById('score-blocks'),
  resultTip: document.getElementById('result-tip'),
  btnModalRetry: document.getElementById('btn-modal-retry'),
  btnModalNext: document.getElementById('btn-modal-next'),
  btnModalReport: document.getElementById('btn-modal-report'),
  helpModal: document.getElementById('help-modal'),
  btnHelp: document.getElementById('btn-help'),
  btnHelpClose: document.getElementById('btn-help-close')
};

// --- 6. BAŞLATMA ---
function init() {
  renderUnitGrid();
  renderPalette();
  bindEvents();
  selectMission(1);
}

function bindEvents() {
  // Giriş Ekranı
  el.btnLoginStudent.addEventListener('click', () => {
    const name = el.studentName.value.trim() || 'Öğrenci';
    const cls = el.studentClass.value.trim() || 'Grup 1';
    state.user = { role: 'student', name, classInfo: cls };
    state.sampleUnlocked = false;
    applyRoleUI();
    el.authScreen.classList.add('hidden');
  });

  // Öğretmen Giriş / Kayıt Sekme Geçişi
  el.tabTeacherLogin.addEventListener('click', () => {
    el.tabTeacherLogin.classList.add('active');
    el.tabTeacherRegister.classList.remove('active');
    el.teacherLoginForm.classList.remove('hidden');
    el.teacherRegisterForm.classList.add('hidden');
  });

  el.tabTeacherRegister.addEventListener('click', () => {
    el.tabTeacherRegister.classList.add('active');
    el.tabTeacherLogin.classList.remove('active');
    el.teacherRegisterForm.classList.remove('hidden');
    el.teacherLoginForm.classList.add('hidden');
  });

  // Öğretmen Kayıt Ol
  el.btnRegisterTeacher.addEventListener('click', () => {
    const email = el.teacherRegEmail.value.trim();
    const p1 = el.teacherRegPass.value;
    const p2 = el.teacherRegPass2.value;
    el.teacherRegError.classList.add('hidden');
    el.teacherRegInfo.classList.add('hidden');

    if (!email || !email.includes('@')) {
      el.teacherRegError.textContent = 'Lütfen geçerli bir e-posta adresi girin.';
      el.teacherRegError.classList.remove('hidden');
      return;
    }
    if (p1.length < 4) {
      el.teacherRegError.textContent = 'Şifre en az 4 karakter olmalıdır.';
      el.teacherRegError.classList.remove('hidden');
      return;
    }
    if (p1 !== p2) {
      el.teacherRegError.textContent = 'Girdiğiniz şifreler eşleşmiyor!';
      el.teacherRegError.classList.remove('hidden');
      return;
    }

    saveTeacherAccount(email, p1);
    state.user = { role: 'teacher', name: 'Öğretmen', classInfo: email };
    state.sampleUnlocked = true;
    applyRoleUI();
    el.authScreen.classList.add('hidden');
  });

  // Öğretmen Giriş Yap
  el.btnLoginTeacher.addEventListener('click', () => {
    const acc = getTeacherAccount();
    const expectedPass = getActiveTeacherPassword();
    const enteredEmail = el.teacherEmail.value.trim();

    if (acc && enteredEmail && acc.email.toLowerCase() !== enteredEmail.toLowerCase()) {
      el.teacherLoginError.textContent = 'Kayıtlı e-posta adresi eşleşmiyor!';
      el.teacherLoginError.classList.remove('hidden');
      return;
    }

    if (el.teacherPass.value === expectedPass) {
      el.teacherLoginError.classList.add('hidden');
      el.teacherLoginInfo.classList.add('hidden');
      state.user = { role: 'teacher', name: 'Öğretmen', classInfo: acc?.email || 'Yönetici' };
      state.sampleUnlocked = true;
      applyRoleUI();
      el.authScreen.classList.add('hidden');
    } else {
      el.teacherLoginError.textContent = 'Hatalı öğretmen şifresi!';
      el.teacherLoginError.classList.remove('hidden');
    }
  });

  // Şifremi Unuttum (E-posta ile Gönder)
  el.btnForgotPass.addEventListener('click', () => {
    el.teacherLoginError.classList.add('hidden');
    const acc = getTeacherAccount();
    const targetEmail = el.teacherEmail.value.trim() || acc?.email || '';
    if (!targetEmail || !targetEmail.includes('@')) {
      el.teacherLoginError.textContent = 'Şifre gönderimi için lütfen e-posta adresinizi girin.';
      el.teacherLoginError.classList.remove('hidden');
      return;
    }
    const passToSend = getActiveTeacherPassword();
    const subject = encodeURIComponent('Dolaşım Sistemi Robot Simülasyonu - Öğretmen Şifreniz');
    const body = encodeURIComponent(
      `Merhaba,\n\nDolaşım Sistemi Robot Simülasyonu (Versiyon 2) öğretmen şifreniz: ${passToSend}\n\nİyi dersler dileriz.`
    );
    window.location.href = `mailto:${encodeURIComponent(targetEmail)}?subject=${subject}&body=${body}`;
    el.teacherLoginInfo.textContent = `📧 ${targetEmail} adresine şifre gönderimi için e-posta uygulamanız başlatıldı.`;
    el.teacherLoginInfo.classList.remove('hidden');
  });

  el.btnLogout.addEventListener('click', () => {
    if (state.running) stopSimulation();
    el.teacherPass.value = '';
    el.teacherLoginError.classList.add('hidden');
    el.teacherLoginInfo.classList.add('hidden');
    const acc = getTeacherAccount();
    if (acc?.email) el.teacherEmail.value = acc.email;
    el.authScreen.classList.remove('hidden');
  });

  // Görev ve Kategori Sekmeleri
  document.querySelectorAll('.mission-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      if (state.running) stopSimulation();
      selectMission(Number(btn.dataset.mission));
    });
  });

  document.querySelectorAll('.cat-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.cat-tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.activeCat = btn.dataset.cat;
      renderPalette();
    });
  });

  el.speedRange.addEventListener('input', () => {
    state.speed = parseFloat(el.speedRange.value);
    el.speedLabel.textContent = state.speed + 'x';
  });

  el.btnGridToggle.addEventListener('click', () => {
    state.showGrid = !state.showGrid;
    el.unitGridLayer.style.display = state.showGrid ? 'block' : 'none';
    el.btnGridToggle.innerHTML = `<span>📏</span> Birimler: ${state.showGrid ? 'Açık' : 'Kapalı'}`;
  });

  el.btnRun.addEventListener('click', runSimulation);
  el.btnStop.addEventListener('click', stopSimulation);
  el.btnReset.addEventListener('click', () => {
    stopSimulation();
    resetRobot();
    hideFeedback();
  });

  el.btnClear.addEventListener('click', () => {
    if (state.running) stopSimulation();
    state.program = [];
    renderWorkspace();
  });

  // Örnek Çözüm (Öğretmen Kilidi Kontrollü)
  el.btnSample.addEventListener('click', () => {
    if (state.running) stopSimulation();
    if (state.sampleUnlocked || state.user.role === 'teacher') {
      loadSampleSolution();
    } else {
      openUnlockModal('sample');
    }
  });

  // Rapor Ekranı (Öğretmen Kilidi Kontrollü)
  el.btnReport.addEventListener('click', () => {
    if (state.user.role === 'teacher' || state.sampleUnlocked) {
      openReportModal();
    } else {
      openUnlockModal('report');
    }
  });

  el.btnModalReport.addEventListener('click', () => {
    el.resultModal.classList.add('hidden');
    if (state.user.role === 'teacher' || state.sampleUnlocked) {
      openReportModal();
    } else {
      openUnlockModal('report');
    }
  });

  // Şifre Onay Modalı
  el.btnUnlockCancel.addEventListener('click', () => el.unlockModal.classList.add('hidden'));
  el.btnUnlockConfirm.addEventListener('click', handleUnlockConfirm);
  el.unlockPassInput.addEventListener('keydown', e => {
    if (e.key === 'Enter') handleUnlockConfirm();
  });

  // Rapor Modalı İşlemleri
  el.btnReportClose.addEventListener('click', () => el.reportModal.classList.add('hidden'));
  el.btnExportXls.addEventListener('click', exportReportXLS);
  el.btnExportPdf.addEventListener('click', () => window.print());
  el.btnClearLogs.addEventListener('click', () => {
    state.logs = [];
    saveLogs();
    renderReportTable();
  });

  el.feedbackClose.addEventListener('click', hideFeedback);

  el.btnModalRetry.addEventListener('click', () => {
    el.resultModal.classList.add('hidden');
    resetRobot();
  });
  el.btnModalNext.addEventListener('click', () => {
    el.resultModal.classList.add('hidden');
    const nextId = state.missionId < 3 ? state.missionId + 1 : 1;
    selectMission(nextId);
  });
  el.btnHelp.addEventListener('click', () => el.helpModal.classList.remove('hidden'));
  el.btnHelpClose.addEventListener('click', () => el.helpModal.classList.add('hidden'));

  // Sağ Tık Bağlam Menüsü Kapatma & Eylemleri
  document.addEventListener('click', () => el.ctxMenu.classList.add('hidden'));
  el.workspaceCanvas.addEventListener('contextmenu', e => {
    if (e.target.closest('.code-block')) return;
    e.preventDefault();
    openContextMenu(e.clientX, e.clientY, { list: state.program, index: state.program.length - 1, block: null });
  });

  el.ctxMenu.querySelectorAll('.ctx-item').forEach(item => {
    item.addEventListener('click', e => {
      e.stopPropagation();
      handleContextAction(item.dataset.action);
      el.ctxMenu.classList.add('hidden');
    });
  });

  setupDropZone(el.rootStack, () => state.program);
}

function applyRoleUI() {
  if (state.user.role === 'teacher') {
    el.userRoleBadge.textContent = '👩‍🏫 Öğretmen Modu • Tüm Çözümler & Raporlar Açık';
    el.btnSample.innerHTML = '💡 Örnek Çözüm';
  } else {
    el.userRoleBadge.textContent = `👩‍🎓 ${state.user.name} (${state.user.classInfo})`;
    el.btnSample.innerHTML = state.sampleUnlocked ? '🔓 Örnek Çözüm' : '🔒 Örnek Çözüm';
  }
}

function openUnlockModal(purpose) {
  state.unlockPurpose = purpose;
  el.unlockPassInput.value = '';
  el.unlockError.classList.add('hidden');
  if (purpose === 'sample') {
    el.unlockTitle.textContent = 'Örnek Çözüm Kilitli';
    el.unlockDesc.textContent = 'Örnek kodları görüntülemek için öğretmen şifresini girin.';
  } else {
    el.unlockTitle.textContent = 'Öğretmen Rapor Ekranı';
    el.unlockDesc.textContent = 'Süreç ve hata raporlarını görmek için öğretmen şifresini girin.';
  }
  el.unlockModal.classList.remove('hidden');
  setTimeout(() => el.unlockPassInput.focus(), 50);
}

function handleUnlockConfirm() {
  if (el.unlockPassInput.value === getActiveTeacherPassword()) {
    state.sampleUnlocked = true;
    applyRoleUI();
    el.unlockModal.classList.add('hidden');
    if (state.unlockPurpose === 'sample') {
      loadSampleSolution();
    } else {
      openReportModal();
    }
  } else {
    el.unlockError.classList.remove('hidden');
  }
}

function loadSampleSolution() {
  const m = MISSIONS[state.missionId];
  state.program = m.sample();
  renderWorkspace();
  showFeedback('info', 'Örnek Algoritma Yüklendi', 'Birim sayılarını inceleyebilir veya "Başlat" butonuna basarak robotu izleyebilirsin.');
}

// --- 7. RAPOR EKRANI VE XLS/PDF DIŞA AKTARIM ---
function openReportModal() {
  renderReportTable();
  el.reportModal.classList.remove('hidden');
}

function renderReportTable() {
  const logs = state.logs;
  const total = logs.length;
  const okLogs = logs.filter(l => l.status === 'Başarılı');
  const errLogs = logs.filter(l => l.status === 'Hata');
  const avgSci = okLogs.length
    ? Math.round(okLogs.reduce((s, l) => s + Number(l.scienceScore || 0), 0) / okLogs.length)
    : '-';

  el.repTotal.textContent = total;
  el.repSuccess.textContent = okLogs.length;
  el.repErrors.textContent = errLogs.length;
  el.repAvgSci.textContent = avgSci === '-' ? '-' : `${avgSci} / 100`;

  el.reportTbody.innerHTML = '';
  if (logs.length === 0) {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td colspan="8" style="text-align:center;color:#64748b;padding:24px;">Henüz simülasyon kaydı bulunmuyor.</td>`;
    el.reportTbody.appendChild(tr);
    return;
  }

  logs.forEach(l => {
    const tr = document.createElement('tr');
    const pillCls = l.status === 'Başarılı' ? 'status-ok' : 'status-err';
    tr.innerHTML = `
      <td>${l.timestamp}</td>
      <td>${escapeHtml(l.student)}</td>
      <td>${escapeHtml(l.mission)}</td>
      <td><span class="status-pill ${pillCls}">${l.status}</span></td>
      <td>${l.scienceScore}</td>
      <td>${l.efficiencyScore}</td>
      <td>${l.blockCount}</td>
      <td>${escapeHtml(l.details)}</td>
    `;
    el.reportTbody.appendChild(tr);
  });
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function exportReportXLS() {
  const rows = state.logs.map(l => `
    <tr>
      <td>${escapeHtml(l.timestamp)}</td>
      <td>${escapeHtml(l.student)}</td>
      <td>${escapeHtml(l.mission)}</td>
      <td>${escapeHtml(l.status)}</td>
      <td>${escapeHtml(l.scienceScore)}</td>
      <td>${escapeHtml(l.efficiencyScore)}</td>
      <td>${escapeHtml(l.blockCount)}</td>
      <td>${escapeHtml(l.details)}</td>
    </tr>`).join('');

  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
    <head><meta charset="UTF-8"></head>
    <body>
      <table border="1">
        <thead>
          <tr style="background:#0f172a;color:#ffffff;font-weight:bold;">
            <th>Tarih / Saat</th><th>Öğrenci (Grup No)</th><th>Görev</th><th>Sonuç</th><th>Fen Puanı</th><th>Verimlilik</th><th>Blok Sayısı</th><th>Detay / Hata Açıklaması</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </body></html>`;

  const blob = new Blob(['\uFEFF' + html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Dolasim_Sistemi_Rapor_${new Date().toISOString().slice(0, 10)}.xls`;
  a.click();
  URL.revokeObjectURL(url);
}

// --- 8. BİRİM ÇİZGİLERİ (UNIT GRID) ---
function renderUnitGrid() {
  el.unitGridLayer.innerHTML = '';
  const ns = 'http://www.w3.org/2000/svg';

  EDGES.forEach(edge => {
    const a = NODES[edge.from];
    const b = NODES[edge.to];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const isHoriz = Math.abs(dx) > Math.abs(dy);

    for (let u = 1; u < edge.units; u++) {
      const t = u / edge.units;
      const px = a.x + dx * t;
      const py = a.y + dy * t;

      const tick = document.createElementNS(ns, 'line');
      if (isHoriz) {
        tick.setAttribute('x1', px); tick.setAttribute('y1', py - 1.1);
        tick.setAttribute('x2', px); tick.setAttribute('y2', py + 1.1);
      } else {
        tick.setAttribute('x1', px - 1.5); tick.setAttribute('y1', py);
        tick.setAttribute('x2', px + 1.5); tick.setAttribute('y2', py);
      }
      tick.setAttribute('stroke', '#ffffff');
      tick.setAttribute('stroke-width', '0.55');
      tick.setAttribute('stroke-opacity', '0.92');
      el.unitGridLayer.appendChild(tick);
    }

    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    const ox = isHoriz ? 0 : 3.2;
    const oy = isHoriz ? -2.3 : 0;

    const bg = document.createElementNS(ns, 'rect');
    bg.setAttribute('x', mx + ox - 3.6);
    bg.setAttribute('y', my + oy - 1.6);
    bg.setAttribute('width', '7.2');
    bg.setAttribute('height', '3.2');
    bg.setAttribute('rx', '1.2');
    bg.setAttribute('fill', 'rgba(15, 23, 42, 0.78)');
    el.unitGridLayer.appendChild(bg);

    const txt = document.createElementNS(ns, 'text');
    txt.setAttribute('x', mx + ox);
    txt.setAttribute('y', my + oy + 0.75);
    txt.setAttribute('text-anchor', 'middle');
    txt.setAttribute('font-size', '2.1');
    txt.setAttribute('font-weight', 'bold');
    txt.setAttribute('fill', '#fde047');
    txt.textContent = `${edge.units} br`;
    el.unitGridLayer.appendChild(txt);
  });
}

// --- 9. GÖREV VE ROBOT DURUMU ---
function selectMission(id) {
  state.missionId = id;
  document.querySelectorAll('.mission-tab').forEach(btn => {
    btn.classList.toggle('active', Number(btn.dataset.mission) === id);
  });
  const m = MISSIONS[id];
  el.missionTitle.textContent = m.title;
  el.missionDesc.textContent = m.desc;
  const hatLabels = {
    1: 'Büyük Kan Dolaşımını Başlat.',
    2: 'Küçük Kan Dolaşımını Başlat.',
    3: 'Tam Tur Kan Dolaşımını Başlat.'
  };
  if (el.hatBlockText) {
    el.hatBlockText.textContent = hatLabels[id] || 'Kan Dolaşımını Başlat.';
  }
  hideFeedback();
  resetRobot();
  renderLandmarks();
}

function resetRobot() {
  const m = MISSIONS[state.missionId];
  const start = NODES[m.startNode];
  state.robot = {
    nodeId: m.startNode,
    edgeId: null,
    unitOffset: 0,
    x: start.x,
    y: start.y,
    angle: m.startAngle,
    blood: m.startBlood,
    lineColor: m.startBlood === 'clean' ? 'red' : 'blue',
    didBodyExchange: false,
    didLungsExchange: false
  };
  el.trailLayer.innerHTML = '';
  el.fxLayer.innerHTML = '';
  clearExecutingHighlights();
  updateRobotDOM();
  updateTelemetry();
}

function updateRobotDOM() {
  el.robotWrapper.style.left = state.robot.x + '%';
  el.robotWrapper.style.top = state.robot.y + '%';
  el.robotWrapper.style.transform = `translate(-50%, -50%) rotate(${state.robot.angle}deg)`;
  el.robotLed.className = 'robot-led ' + (state.robot.blood === 'clean' ? 'led-red' : 'led-blue');
}

function updateTelemetry() {
  const node = state.robot.nodeId ? NODES[state.robot.nodeId] : null;
  if (node) {
    el.telLocation.textContent = node.label;
  } else if (state.robot.edgeId) {
    const e = EDGES.find(x => x.id === state.robot.edgeId);
    el.telLocation.textContent = `Damar Hattı (${state.robot.unitOffset}/${e?.units} br)`;
  }

  if (state.robot.blood === 'clean') {
    el.telBlood.textContent = 'Temiz Kan (O₂ Zengin)';
    el.telBlood.className = 't-value badge-oxygen';
  } else {
    el.telBlood.textContent = 'Kirli Kan (CO₂ Zengin)';
    el.telBlood.className = 't-value badge-co2';
  }
  el.telSensor.textContent = state.robot.lineColor === 'red' ? '🔴 Kırmızı Hat' : '🔵 Mavi Hat';
}

function renderLandmarks() {
  const m = MISSIONS[state.missionId];
  el.landmarkLayer.innerHTML = '';
  m.targetNodes.slice(0, 1).forEach(nid => {
    const n = NODES[nid];
    if (!n) return;
    const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    circle.setAttribute('cx', n.x);
    circle.setAttribute('cy', n.y);
    circle.setAttribute('r', '2.8');
    circle.setAttribute('fill', 'rgba(16, 185, 129, 0.25)');
    circle.setAttribute('stroke', '#10b981');
    circle.setAttribute('stroke-width', '0.7');
    circle.setAttribute('stroke-dasharray', '1.2 0.8');
    el.landmarkLayer.appendChild(circle);
  });
}

// --- 10. PALET, ÇALIŞMA ALANI, SAĞ TIK MENÜ VE SIRALAMA OKLARI ---
function renderPalette() {
  el.paletteList.innerHTML = '';
  const filtered = BLOCK_DEFS.filter(d => state.activeCat === 'all' || d.category === state.activeCat);
  filtered.forEach(def => {
    const div = document.createElement('div');
    div.className = `code-block ${def.cssCat}`;
    div.draggable = true;
    div.dataset.paletteType = def.type;

    div.innerHTML = `<span>${formatPaletteLabel(def)}</span><span style="opacity:0.8;font-size:1.1em;">+</span>`;

    div.addEventListener('dragstart', e => {
      e.dataTransfer.setData('application/json', JSON.stringify({ source: 'palette', type: def.type }));
      e.dataTransfer.effectAllowed = 'copy';
    });

    div.addEventListener('click', () => {
      if (state.running) return;
      state.program.push(mkBlock(def.type));
      renderWorkspace();
    });

    el.paletteList.appendChild(div);
  });
}

function formatPaletteLabel(def) {
  if (def.type === 'move_units') return '➡️ İleri Git [4] birim';
  if (def.type === 'repeat') return '🔁 [3] Defa Tekrarla';
  if (def.type === 'if_color') return '🔀 Eğer (Çizgi Rengi == Mavi) İse';
  return def.label;
}

function renderWorkspace() {
  el.rootStack.innerHTML = '';
  if (state.program.length === 0) {
    el.rootStack.appendChild(el.emptyPlaceholder);
    el.emptyPlaceholder.classList.remove('hidden');
  } else {
    state.program.forEach((blk, idx) => {
      el.rootStack.appendChild(createBlockElement(blk, state.program, idx));
    });
  }
  el.blockCounter.innerHTML = `Blok: <strong>${countBlocks(state.program)}</strong>`;
}

function countBlocks(list) {
  let total = 0;
  for (const b of list) {
    total += 1;
    if (b.children && b.children.length) total += countBlocks(b.children);
  }
  return total;
}

function createBlockElement(blk, parentList, index) {
  const def = BLOCK_DEFS.find(d => d.type === blk.type);
  const elBlk = document.createElement('div');
  elBlk.className = `code-block ${def.cssCat}` + (def.isContainer ? ' c-block' : '');
  elBlk.dataset.blockId = blk.id;
  elBlk.draggable = true;

  elBlk.addEventListener('dragstart', e => {
    e.stopPropagation();
    e.dataTransfer.setData('application/json', JSON.stringify({
      source: 'workspace',
      blockId: blk.id
    }));
    e.dataTransfer.effectAllowed = 'move';
  });

  // Sağ tık bağlam menüsü
  elBlk.addEventListener('contextmenu', e => {
    e.preventDefault();
    e.stopPropagation();
    openContextMenu(e.clientX, e.clientY, { list: parentList, index, block: blk });
  });

  if (def.isContainer) {
    const header = document.createElement('div');
    header.className = 'c-block-header';
    const labelRow = document.createElement('div');
    labelRow.className = 'block-label-row';

    if (blk.type === 'repeat') {
      const inp = document.createElement('input');
      inp.type = 'number';
      inp.min = 1;
      inp.max = 12;
      inp.value = blk.params.count ?? 3;
      inp.className = 'block-input';
      inp.addEventListener('change', () => {
        blk.params.count = Math.max(1, Math.min(12, parseInt(inp.value, 10) || 1));
      });
      inp.addEventListener('click', e => e.stopPropagation());
      labelRow.append('🔁 ', inp, ' Defa Tekrarla');
    } else if (blk.type === 'if_color') {
      const sel = document.createElement('select');
      sel.className = 'block-select';
      sel.innerHTML = `<option value="blue">Mavi</option><option value="red">Kırmızı</option>`;
      sel.value = blk.params.color || 'blue';
      sel.addEventListener('change', () => { blk.params.color = sel.value; });
      sel.addEventListener('click', e => e.stopPropagation());
      labelRow.append('🔀 Eğer (Çizgi Rengi == ', sel, ') İse');
    }

    header.append(labelRow, createBlockActions(parentList, index));

    const body = document.createElement('div');
    body.className = 'c-block-body';
    body.dataset.containerId = blk.id;
    if (blk.children.length === 0) {
      const hint = document.createElement('span');
      hint.style.cssText = 'font-size:0.75rem;color:#64748b;text-align:center;padding:8px;';
      hint.textContent = 'İçine blok sürükle...';
      body.appendChild(hint);
    } else {
      blk.children.forEach((child, cIdx) => {
        body.appendChild(createBlockElement(child, blk.children, cIdx));
      });
    }
    setupDropZone(body, () => blk.children);

    const footer = document.createElement('div');
    footer.className = 'c-block-footer';
    elBlk.append(header, body, footer);
  } else if (blk.type === 'move_units') {
    const labelRow = document.createElement('div');
    labelRow.className = 'block-label-row';
    const inp = document.createElement('input');
    inp.type = 'number';
    inp.min = 1;
    inp.max = 20;
    inp.value = blk.params.units ?? 4;
    inp.className = 'block-input';
    inp.addEventListener('change', () => {
      blk.params.units = Math.max(1, Math.min(20, parseInt(inp.value, 10) || 1));
    });
    inp.addEventListener('click', e => e.stopPropagation());
    labelRow.append('➡️ İleri Git ', inp, ' birim');
    elBlk.append(labelRow, createBlockActions(parentList, index));
  } else {
    const span = document.createElement('span');
    span.textContent = def.label;
    elBlk.append(span, createBlockActions(parentList, index));
  }

  return elBlk;
}

function createBlockActions(parentList, index) {
  const wrap = document.createElement('div');
  wrap.className = 'block-actions';

  const upBtn = document.createElement('button');
  upBtn.className = 'block-move-btn';
  upBtn.title = 'Yukarı Taşı';
  upBtn.textContent = '▲';
  upBtn.disabled = index === 0;
  upBtn.addEventListener('click', e => {
    e.stopPropagation();
    if (state.running || index <= 0) return;
    [parentList[index - 1], parentList[index]] = [parentList[index], parentList[index - 1]];
    renderWorkspace();
  });

  const downBtn = document.createElement('button');
  downBtn.className = 'block-move-btn';
  downBtn.title = 'Aşağı Taşı';
  downBtn.textContent = '▼';
  downBtn.disabled = index === parentList.length - 1;
  downBtn.addEventListener('click', e => {
    e.stopPropagation();
    if (state.running || index >= parentList.length - 1) return;
    [parentList[index], parentList[index + 1]] = [parentList[index + 1], parentList[index]];
    renderWorkspace();
  });

  const delBtn = document.createElement('button');
  delBtn.className = 'block-del-btn';
  delBtn.title = 'Bloğu Sil';
  delBtn.textContent = '✕';
  delBtn.addEventListener('click', e => {
    e.stopPropagation();
    if (state.running) return;
    parentList.splice(index, 1);
    renderWorkspace();
  });

  wrap.append(upBtn, downBtn, delBtn);
  return wrap;
}

function openContextMenu(x, y, target) {
  state.ctxTarget = target;
  el.ctxPaste.disabled = !state.clipboard;
  const hasBlock = Boolean(target.block);
  el.ctxMenu.querySelectorAll('.ctx-item').forEach(btn => {
    const act = btn.dataset.action;
    if (act === 'paste') {
      btn.disabled = !state.clipboard;
    } else if (act === 'move-up') {
      btn.disabled = !hasBlock || target.index <= 0;
    } else if (act === 'move-down') {
      btn.disabled = !hasBlock || target.index >= target.list.length - 1;
    } else {
      btn.disabled = !hasBlock;
    }
  });

  el.ctxMenu.style.left = Math.min(x, window.innerWidth - 190) + 'px';
  el.ctxMenu.style.top = Math.min(y, window.innerHeight - 220) + 'px';
  el.ctxMenu.classList.remove('hidden');
}

function handleContextAction(action) {
  if (state.running || !state.ctxTarget) return;
  const { list, index, block } = state.ctxTarget;

  switch (action) {
    case 'copy':
      if (block) state.clipboard = cloneBlockDeep(block);
      break;
    case 'paste':
      if (state.clipboard) {
        const insertAt = block ? index + 1 : list.length;
        list.splice(insertAt, 0, cloneBlockDeep(state.clipboard));
        renderWorkspace();
      }
      break;
    case 'duplicate':
      if (block) {
        list.splice(index + 1, 0, cloneBlockDeep(block));
        renderWorkspace();
      }
      break;
    case 'move-up':
      if (block && index > 0) {
        [list[index - 1], list[index]] = [list[index], list[index - 1]];
        renderWorkspace();
      }
      break;
    case 'move-down':
      if (block && index < list.length - 1) {
        [list[index], list[index + 1]] = [list[index + 1], list[index]];
        renderWorkspace();
      }
      break;
    case 'delete':
      if (block) {
        list.splice(index, 1);
        renderWorkspace();
      }
      break;
  }
}

function setupDropZone(zoneEl, getListFn) {
  zoneEl.addEventListener('dragover', e => {
    e.preventDefault();
    e.stopPropagation();
    zoneEl.classList.add('drag-over');
  });

  zoneEl.addEventListener('dragleave', e => {
    e.stopPropagation();
    zoneEl.classList.remove('drag-over');
  });

  zoneEl.addEventListener('drop', e => {
    e.preventDefault();
    e.stopPropagation();
    zoneEl.classList.remove('drag-over');
    if (state.running) return;

    const raw = e.dataTransfer.getData('application/json');
    if (!raw) return;
    const payload = JSON.parse(raw);
    const targetList = getListFn();

    if (payload.source === 'palette') {
      targetList.push(mkBlock(payload.type));
      renderWorkspace();
    } else if (payload.source === 'workspace') {
      const moving = extractBlockById(state.program, payload.blockId);
      if (!moving) return;
      if (zoneEl.dataset.containerId === moving.id || containsBlockId(moving.children, zoneEl.dataset.containerId)) {
        state.program.push(moving);
      } else {
        targetList.push(moving);
      }
      renderWorkspace();
    }
  });
}

function extractBlockById(list, id) {
  for (let i = 0; i < list.length; i++) {
    if (list[i].id === id) return list.splice(i, 1)[0];
    if (list[i].children && list[i].children.length) {
      const found = extractBlockById(list[i].children, id);
      if (found) return found;
    }
  }
  return null;
}

function containsBlockId(list, targetId) {
  for (const b of list) {
    if (b.id === targetId) return true;
    if (b.children && containsBlockId(b.children, targetId)) return true;
  }
  return false;
}

// --- 11. SİMÜLASYON YÜRÜTÜCÜ VE PEDAGOJİK HATA DENETİMİ ---
function normAngle(deg) {
  let a = ((deg % 360) + 360) % 360;
  if (a > 180) a -= 360;
  return a;
}

async function runSimulation() {
  if (state.running) return;
  if (state.program.length === 0) {
    showFeedback('info', 'Çalışma Alanı Boş', 'Önce sağ taraftan çalışma alanına kod blokları eklemelisin.');
    return;
  }

  resetRobot();
  hideFeedback();
  state.running = true;
  state.abortFlag = false;
  el.btnRun.disabled = true;
  el.btnStop.disabled = false;

  try {
    await executeBlockList(state.program);
    if (!state.abortFlag) {
      evaluateMissionEnd();
    }
  } catch (err) {
    if (err.isPedagogical) {
      showFeedback('error', err.title, err.message);
      addProcessLog('Hata', `${err.title}: ${err.message}`, '0 / 100', '-');
    } else {
      console.error(err);
    }
  } finally {
    state.running = false;
    el.btnRun.disabled = false;
    el.btnStop.disabled = true;
    clearExecutingHighlights();
  }
}

function stopSimulation() {
  state.abortFlag = true;
  state.running = false;
  el.btnRun.disabled = false;
  el.btnStop.disabled = true;
  clearExecutingHighlights();
}

function pedError(title, message) {
  const e = new Error(message);
  e.isPedagogical = true;
  e.title = title;
  return e;
}

async function executeBlockList(list) {
  for (const blk of list) {
    if (state.abortFlag) return;
    highlightBlock(blk.id);

    if (blk.type === 'repeat') {
      const count = blk.params.count || 1;
      for (let i = 0; i < count; i++) {
        if (state.abortFlag) return;
        await executeBlockList(blk.children);
      }
    } else if (blk.type === 'if_color') {
      if (state.robot.lineColor === blk.params.color) {
        await executeBlockList(blk.children);
      }
    } else {
      await executeSingleBlock(blk);
    }
  }
}

async function executeSingleBlock(blk) {
  const r = state.robot;

  switch (blk.type) {
    case 'turn_right': {
      const target = r.angle + 90;
      await animateRotate(target, 340);
      r.angle = normAngle(target);
      updateRobotDOM();
      break;
    }

    case 'turn_left': {
      const target = r.angle - 90;
      await animateRotate(target, 340);
      r.angle = normAngle(target);
      updateRobotDOM();
      break;
    }

    case 'wait_2s': {
      await sleep(2000 / state.speed);
      break;
    }

    case 'exchange_body': {
      if (!r.nodeId || NODES[r.nodeId]?.zone !== 'body') {
        throw pedError(
          'Yanlış Konum!',
          'Hücrelerle madde alışverişi (O₂ bırakıp CO₂ alma) sadece vücut organlarında gerçekleşir. Robot şu an vücut organlarında değil!'
        );
      }
      r.didBodyExchange = true;
      showOrganExchangeEffect(r.x, r.y, 'body');
      await sleep(2800 / state.speed);
      break;
    }

    case 'exchange_lungs': {
      if (!r.nodeId || NODES[r.nodeId]?.zone !== 'lungs') {
        throw pedError(
          'Yanlış Konum!',
          'Gaz değişimi (CO₂ bırakıp O₂ alma) sadece akciğerlerde gerçekleşir. Robot şu an akciğerlerde değil!'
        );
      }
      r.didLungsExchange = true;
      showOrganExchangeEffect(r.x, r.y, 'lungs');
      await sleep(2800 / state.speed);
      break;
    }

    case 'set_dirty': {
      if (r.blood === 'clean' && !r.didBodyExchange) {
        throw pedError(
          'Fen Bilgisi Hatası!',
          'Temiz kan, vücut hücrelerine oksijen bırakmadan kirlenmez! Önce vücut organlarına ulaşıp [Vücut Hücrelerinde Madde Alışverişi Yap] bloğunu kullanmalısın.'
        );
      }
      r.blood = 'dirty';
      updateRobotDOM();
      updateTelemetry();
      await sleep(900 / state.speed);
      break;
    }

    case 'set_clean': {
      if (r.blood === 'dirty' && !r.didLungsExchange) {
        throw pedError(
          'Fen Bilgisi Hatası!',
          'Hata! Kan, akciğerlerde gaz değişimi yapmadan temizlenemez. Önce akciğerlere ulaşıp [Akciğerlerde Gaz Değişimi Yap] bloğunu kullanmalısın.'
        );
      }
      r.blood = 'clean';
      updateRobotDOM();
      updateTelemetry();
      await sleep(900 / state.speed);
      break;
    }

    case 'move_units': {
      const unitsToMove = blk.params.units || 1;
      for (let step = 0; step < unitsToMove; step++) {
        if (state.abortFlag) return;
        await moveOneUnit();
      }
      break;
    }
  }
}

async function moveOneUnit() {
  const r = state.robot;
  const curDir = normAngle(r.angle);

  let activeEdge = null;
  if (r.edgeId) {
    activeEdge = EDGES.find(e => e.id === r.edgeId);
    if (!activeEdge || normAngle(activeEdge.dir) !== curDir) {
      const rad = (curDir * Math.PI) / 180;
      await animateLinear(r.x + Math.cos(rad) * 5, r.y + Math.sin(rad) * 5, 300);
      throw pedError(
        'Yoldan Çıktın!',
        'Damar hattının ortasında yanlış yöne döndün! Köşeye ulaşana kadar ileri gitmelisin.'
      );
    }
  } else {
    activeEdge = EDGES.find(e => e.from === r.nodeId && normAngle(e.dir) === curDir);
    if (!activeEdge) {
      const rad = (curDir * Math.PI) / 180;
      await animateLinear(r.x + Math.cos(rad) * 5, r.y + Math.sin(rad) * 5, 300);
      throw pedError(
        'Yoldan Çıktın!',
        `Robot (${NODES[r.nodeId]?.label}) noktasında bu yöne giden bir damar yolu bulamadı. Birim sayısını veya 90° dönüş yönünü kontrol et!`
      );
    }

    if (activeEdge.color === 'red' && r.blood === 'dirty' && !activeEdge.requiresExchange) {
      throw pedError(
        'Hata! Yanlış Damar Yolu',
        'Kalbin sağ karıncığından çıkan kan kirli kandır ve temizlenmek için akciğerlere gitmelidir. Akciğerlere gitmeden kırmızı (temiz kan) hattına geçemezsin!'
      );
    }
    if (activeEdge.color === 'blue' && r.blood === 'clean' && !activeEdge.requiresExchange) {
      throw pedError(
        'Hata! Yanlış Damar Yolu',
        'Kalbin sol karıncığından çıkan kan temiz kandır ve vücut organlarına gitmelidir. Vücut hücrelerinde madde alışverişi yapmadan mavi (kirli kan) hattına geçemezsin!'
      );
    }
    if (activeEdge.requiresExchange === 'body' && (!r.didBodyExchange || r.blood !== 'dirty')) {
      throw pedError(
        'Madde Alışverişi Eksik!',
        'Vücut organlarına ulaştın ama kanı kirli kana dönüştürmedin! Önce [Vücut Hücrelerinde Madde Alışverişi Yap] ve [Kan Durumu: Kirli Kan] bloklarını kullanmalısın.'
      );
    }
    if (activeEdge.requiresExchange === 'lungs' && (!r.didLungsExchange || r.blood !== 'clean')) {
      throw pedError(
        'Gaz Değişimi Eksik!',
        'Akciğerlere ulaştın ama kanı temizlemedin! Önce [Akciğerlerde Gaz Değişimi Yap] ve [Kan Durumu: Temiz Kan] bloklarını kullanmalısın.'
      );
    }

    r.edgeId = activeEdge.id;
    r.unitOffset = 0;
    r.nodeId = null;
  }

  r.lineColor = activeEdge.color;
  const a = NODES[activeEdge.from];
  const b = NODES[activeEdge.to];
  const nextUnit = r.unitOffset + 1;
  const targetX = a.x + (b.x - a.x) * (nextUnit / activeEdge.units);
  const targetY = a.y + (b.y - a.y) * (nextUnit / activeEdge.units);

  await animateUnitSegment(targetX, targetY, activeEdge.color);
  r.unitOffset = nextUnit;

  if (r.unitOffset >= activeEdge.units) {
    r.nodeId = activeEdge.to;
    r.edgeId = null;
    r.unitOffset = 0;
    r.x = b.x;
    r.y = b.y;
  }
  updateRobotDOM();
  updateTelemetry();
}

function evaluateMissionEnd() {
  const m = MISSIONS[state.missionId];
  const r = state.robot;

  if (!r.nodeId || !m.targetNodes.includes(r.nodeId)) {
    const loc = r.nodeId ? NODES[r.nodeId]?.label : 'Damar Hattı Ortası';
    const msg = `Algoritman bitti ancak robot hedef noktaya ulaşamadı. Şu anki konum: ${loc}. Birim sayılarını kontrol et!`;
    showFeedback('error', 'Hedefe Ulaşılamadı', msg);
    addProcessLog('Hata', `Hedefe Ulaşılamadı (${loc})`, '50', '-');
    return;
  }

  if (state.missionId === 1 && !r.didBodyExchange) {
    const msg = 'Vücut organlarında madde alışverişi yapmayı unuttun!';
    showFeedback('error', 'Eksik Adım', msg);
    addProcessLog('Hata', msg, '50', '-');
    return;
  }
  if (state.missionId === 2 && !r.didLungsExchange) {
    const msg = 'Akciğerlerde gaz değişimi yapmayı unuttun!';
    showFeedback('error', 'Eksik Adım', msg);
    addProcessLog('Hata', msg, '50', '-');
    return;
  }
  if (state.missionId === 3 && (!r.didBodyExchange || !r.didLungsExchange)) {
    const msg = 'Tam tur için hem vücut organlarında hem de akciğerlerde değişim yapmalısın!';
    showFeedback('error', 'Eksik Adım', msg);
    addProcessLog('Hata', msg, '50', '-');
    return;
  }

  const usedBlocks = countBlocks(state.program);
  const scienceScore = 100;
  const diff = Math.max(0, usedBlocks - m.optimalBlocks);
  const efficiencyScore = Math.max(60, Math.round(100 - diff * 3));
  const stars = efficiencyScore >= 90 ? 3 : efficiencyScore >= 75 ? 2 : 1;

  addProcessLog('Başarılı', `${stars} Yıldız ile tamamlandı.`, String(scienceScore), String(efficiencyScore));

  el.resultStars.textContent = '⭐'.repeat(stars) + '☆'.repeat(3 - stars);
  el.resultTitle.textContent = 'Tebrikler! Görev Başarıyla Tamamlandı!';
  el.resultSubtitle.textContent = m.title;
  el.scoreScience.textContent = `${scienceScore} / 100`;
  el.scoreEfficiency.textContent = `${efficiencyScore} / 100`;
  el.scoreBlocks.textContent = `${usedBlocks} (Hedef: ≤${m.optimalBlocks})`;
  el.resultTip.textContent = 'Harika! Birimleri doğru saydın ve dolaşım sistemindeki tüm fen adımlarını eksiksiz uyguladın.';

  el.btnModalNext.textContent = state.missionId < 3 ? '➡️ Sonraki Görev' : '🔄 Başa Dön';
  el.resultModal.classList.remove('hidden');
}

// --- 12. ANİMASYON VE YAVAŞ O2/CO2 EFEKTLERİ ---
function sleep(ms) {
  return new Promise(res => setTimeout(res, ms));
}

async function animateUnitSegment(tx, ty, color) {
  const r = state.robot;
  const sx = r.x, sy = r.y;

  const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
  line.setAttribute('x1', sx);
  line.setAttribute('y1', sy);
  line.setAttribute('x2', sx);
  line.setAttribute('y2', sy);
  line.setAttribute('stroke', color === 'red' ? 'rgba(239, 68, 68, 0.72)' : 'rgba(59, 130, 246, 0.72)');
  line.setAttribute('stroke-width', '1.8');
  line.setAttribute('stroke-linecap', 'round');
  el.trailLayer.appendChild(line);

  const duration = 260 / state.speed;
  const t0 = performance.now();
  return new Promise(resolve => {
    function step(now) {
      if (state.abortFlag) return resolve();
      const p = Math.min(1, (now - t0) / duration);
      r.x = sx + (tx - sx) * p;
      r.y = sy + (ty - sy) * p;
      line.setAttribute('x2', r.x);
      line.setAttribute('y2', r.y);
      updateRobotDOM();
      if (p < 1) requestAnimationFrame(step);
      else resolve();
    }
    requestAnimationFrame(step);
  });
}

async function animateLinear(tx, ty, baseMs) {
  const r = state.robot;
  const sx = r.x, sy = r.y;
  const dur = baseMs / state.speed;
  const t0 = performance.now();
  return new Promise(resolve => {
    function step(now) {
      if (state.abortFlag) return resolve();
      const p = Math.min(1, (now - t0) / dur);
      r.x = sx + (tx - sx) * p;
      r.y = sy + (ty - sy) * p;
      updateRobotDOM();
      if (p < 1) requestAnimationFrame(step);
      else resolve();
    }
    requestAnimationFrame(step);
  });
}

async function animateRotate(targetAngle, baseMs) {
  const r = state.robot;
  const startAngle = r.angle;
  const dur = baseMs / state.speed;
  const t0 = performance.now();
  return new Promise(resolve => {
    function step(now) {
      if (state.abortFlag) return resolve();
      const p = Math.min(1, (now - t0) / dur);
      r.angle = startAngle + (targetAngle - startAngle) * p;
      updateRobotDOM();
      if (p < 1) requestAnimationFrame(step);
      else resolve();
    }
    requestAnimationFrame(step);
  });
}

function showOrganExchangeEffect(x, y, mode) {
  const halo = document.createElement('div');
  halo.className = 'organ-halo';
  halo.style.left = (mode === 'lungs' ? 50 : 54) + '%';
  halo.style.top = y + '%';
  el.fxLayer.appendChild(halo);
  setTimeout(() => halo.remove(), 2900);

  const card = document.createElement('div');
  card.className = 'exchange-card';
  card.style.left = '50%';
  card.style.top = (mode === 'lungs' ? 24 : 74) + '%';
  if (mode === 'lungs') {
    card.innerHTML = `
      <div class="ex-title">🫁 Akciğerlerde Gaz Değişimi</div>
      <div class="ex-step" style="color:#60a5fa;">🔵 CO₂ Dışarı Bırakılıyor...</div>
      <div class="ex-step" style="color:#f87171;">🔴 O₂ Kana Alınıyor...</div>
    `;
  } else {
    card.innerHTML = `
      <div class="ex-title">🧬 Vücut Hücrelerinde Alışveriş</div>
      <div class="ex-step" style="color:#f87171;">🔴 O₂ Hücrelere Bırakılıyor...</div>
      <div class="ex-step" style="color:#60a5fa;">🔵 CO₂ Kana Alınıyor...</div>
    `;
  }
  el.fxLayer.appendChild(card);
  setTimeout(() => card.remove(), 2900);

  const items = mode === 'lungs'
    ? [{ text: 'CO₂ ↑ Bırakıldı', cls: 'gas-co2', dx: -8 }, { text: 'O₂ ↓ Alındı', cls: 'gas-o2', dx: 12 }]
    : [{ text: 'O₂ ↓ Hücrelere', cls: 'gas-o2', dx: -8 }, { text: 'CO₂ ↑ Kana', cls: 'gas-co2', dx: 12 }];

  items.forEach((item, idx) => {
    setTimeout(() => {
      const b = document.createElement('div');
      b.className = `gas-bubble ${item.cls}`;
      b.style.left = (x + item.dx) + '%';
      b.style.top = y + '%';
      b.textContent = item.text;
      el.fxLayer.appendChild(b);
      setTimeout(() => b.remove(), 3100);
    }, idx * 650);
  });
}

function highlightBlock(id) {
  clearExecutingHighlights();
  const target = document.querySelector(`.code-block[data-block-id="${id}"]`);
  if (target) {
    target.classList.add('executing');
    target.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
}

function clearExecutingHighlights() {
  document.querySelectorAll('.code-block.executing').forEach(b => b.classList.remove('executing'));
}

function showFeedback(type, title, message) {
  el.feedbackToast.className = `feedback-toast ${type}`;
  el.feedbackIcon.textContent = type === 'error' ? '⚠️' : type === 'success' ? '🎉' : '💡';
  el.feedbackTitle.textContent = title;
  el.feedbackMessage.textContent = message;
  el.feedbackToast.classList.remove('hidden');
}

function hideFeedback() {
  el.feedbackToast.classList.add('hidden');
}

init();
