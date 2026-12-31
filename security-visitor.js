/* =========================================================
   طبقة الحماية والأمان + عداد زوار الموقع الهجين
   Security Shield, Answer Hashing & Hybrid Visitor Counter
   ========================================================= */
(function () {
  'use strict';

  window.PhysicsApp = window.PhysicsApp || {};

  // 1. Frame-Busting (Clickjacking Protection)
  try {
    if (window.top !== window.self) {
      window.top.location = window.self.location;
    }
  } catch (e) {
    // Cross-origin frame access blocked; keep safe without console noise
  }

  // 2. Input sanitization helper
  function sanitizeText(input, maxLen) {
    var limit = typeof maxLen === 'number' ? maxLen : 80;
    return String(input || '')
      .replace(/[<>`"'\\]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, limit);
  }

  // 3. FNV-1a 32-bit hash for quiz answer integrity (no plaintext answer index in DOM)
  function fnv1aHex(str) {
    var hash = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) {
      hash ^= str.charCodeAt(i);
      hash = (hash + ((hash << 1) + (hash << 4) + (hash << 7) + (hash << 8) + (hash << 24))) >>> 0;
    }
    return ('00000000' + hash.toString(16)).slice(-8);
  }

  function hashAnswer(quizId, questionIndex, choiceIndex) {
    return fnv1aHex('MAARIF-PHY12|' + String(quizId) + '|' + String(questionIndex) + '|' + String(choiceIndex));
  }

  // 4. Quiz Integrity Shield (activates only while user is inside an active quiz)
  var quizShieldState = {
    active: false,
    tabSwitches: 0,
    onWarning: null
  };

  function setQuizShield(active, onWarningCallback) {
    quizShieldState.active = Boolean(active);
    if (active) {
      quizShieldState.tabSwitches = 0;
      quizShieldState.onWarning = typeof onWarningCallback === 'function' ? onWarningCallback : null;
    } else {
      quizShieldState.onWarning = null;
    }
  }

  function getTabSwitches() {
    return quizShieldState.tabSwitches;
  }

  document.addEventListener('visibilitychange', function () {
    if (quizShieldState.active && document.hidden) {
      quizShieldState.tabSwitches += 1;
      if (quizShieldState.onWarning) {
        quizShieldState.onWarning(quizShieldState.tabSwitches);
      }
    }
  });

  // Protect copy / context menu only inside elements with .quiz-protected
  document.addEventListener('contextmenu', function (e) {
    if (quizShieldState.active && e.target && e.target.closest && e.target.closest('.quiz-protected')) {
      e.preventDefault();
      if (window.PhysicsApp.showToast) {
        window.PhysicsApp.showToast('تم تفعيل حماية النزاهة العلمية داخل الاختبار النشط.');
      }
    }
  });

  document.addEventListener('copy', function (e) {
    if (quizShieldState.active && e.target && e.target.closest && e.target.closest('.quiz-protected')) {
      e.preventDefault();
      if (window.PhysicsApp.showToast) {
        window.PhysicsApp.showToast('بالميثاق نبلغ الآفاق: النسخ معطّل أثناء الاختبار تعزيزاً للأمانة العلمية.');
      }
    }
  });

  // 5. Safe localStorage wrappers
  function storageGet(key, fallback) {
    try {
      var val = window.localStorage.getItem(key);
      return val !== null ? val : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function storageSet(key, value) {
    try {
      window.localStorage.setItem(key, String(value));
    } catch (e) {
      // Ignore storage quota or private mode issues
    }
  }

  function sessionGet(key) {
    try {
      return window.sessionStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }

  function sessionSet(key, value) {
    try {
      window.sessionStorage.setItem(key, String(value));
    } catch (e) {
      // Ignore
    }
  }

  // 6. Hybrid Visitor Counter (Global CounterAPI + graceful local fallback)
  function initVisitorCounter() {
    var totalEl = document.getElementById('visitor-total-count');
    var personalEl = document.getElementById('visitor-personal-count');
    var modeEl = document.getElementById('visitor-mode-label');

    var localVisitsKey = 'maarif_phy12_personal_visits';
    var totalFallbackKey = 'maarif_phy12_real_visits_v2';
    var legacyFakeKey = 'maarif_phy12_total_visits_cache';
    var sessionFlagKey = 'maarif_phy12_session_counted';

    // Remove legacy placeholder cache so 1429 never reappears
    try {
      window.localStorage.removeItem(legacyFakeKey);
    } catch (e) {
      // Ignore storage restrictions
    }

    var personalCount = parseInt(storageGet(localVisitsKey, '0'), 10);
    if (isNaN(personalCount) || personalCount < 0) personalCount = 0;

    var alreadyCounted = sessionGet(sessionFlagKey) === '1';
    if (!alreadyCounted) {
      personalCount += 1;
      storageSet(localVisitsKey, personalCount);
    }

    var baseLocal = parseInt(storageGet(totalFallbackKey, '0'), 10);
    if (isNaN(baseLocal) || baseLocal < 0) baseLocal = 0;
    if (!alreadyCounted) {
      baseLocal += 1;
      storageSet(totalFallbackKey, baseLocal);
    } else if (baseLocal < personalCount) {
      baseLocal = personalCount;
      storageSet(totalFallbackKey, baseLocal);
    }

    function updateUI(totalVal, isOnline) {
      var formattedTotal = Number(totalVal).toLocaleString('en-US');
      if (totalEl) totalEl.textContent = formattedTotal;
      if (personalEl) personalEl.textContent = Number(personalCount).toLocaleString('en-US');
      if (modeEl) modeEl.textContent = isOnline ? 'عداد مباشر' : 'عداد محلي';
      var homeTotalEl = document.getElementById('home-visitor-stat');
      if (homeTotalEl) homeTotalEl.textContent = formattedTotal;
    }

    updateUI(baseLocal, false);
    sessionSet(sessionFlagKey, '1');

    // Attempt global counter fetch only if http/https and online (never spam errors offline or file://)
    var canFetchRemote = (window.location.protocol === 'https:' || window.location.protocol === 'http:') &&
      navigator.onLine !== false &&
      typeof window.fetch === 'function';

    if (!canFetchRemote) return;

    var endpoint = alreadyCounted
      ? 'https://api.counterapi.dev/v1/almaarif-physics-g12/visits'
      : 'https://api.counterapi.dev/v1/almaarif-physics-g12/visits/up';

    var controller = typeof AbortController === 'function' ? new AbortController() : null;
    var timeoutId = controller ? setTimeout(function () { controller.abort(); }, 3000) : null;

    fetch(endpoint, controller ? { signal: controller.signal } : {})
      .then(function (res) {
        if (timeoutId) clearTimeout(timeoutId);
        if (!res.ok) throw new Error('status');
        return res.json();
      })
      .then(function (data) {
        if (data && typeof data.count === 'number' && isFinite(data.count)) {
          var displayCount = Math.max(data.count, 1);
          storageSet(totalFallbackKey, displayCount);
          updateUI(displayCount, true);
        }
      })
      .catch(function () {
        if (timeoutId) clearTimeout(timeoutId);
        // Silent graceful fallback to local cached counter
      });
  }

  // Unique certificate verification code generator
  function generateCertCode(studentName, quizId) {
    var seed = String(studentName) + '|' + String(quizId) + '|' + Date.now();
    var h = fnv1aHex(seed).toUpperCase();
    return 'MAARIF-PHY12-' + h.slice(0, 6);
  }

  window.PhysicsApp.Security = {
    sanitizeText: sanitizeText,
    hashAnswer: hashAnswer,
    fnv1aHex: fnv1aHex,
    setQuizShield: setQuizShield,
    getTabSwitches: getTabSwitches,
    storageGet: storageGet,
    storageSet: storageSet,
    initVisitorCounter: initVisitorCounter,
    generateCertCode: generateCertCode
  };
})();
