/* =========================================================
   وحدة التحكم الرئيسية في المنصة (Navigation, Theme, Tilt, Data Views)
   مدرسة المعارف حلقة ثالثة بنين | بالميثاق نبلغ الآفاق
   ========================================================= */
(function () {
  'use strict';

  window.PhysicsApp = window.PhysicsApp || {};

  // Toast helper
  function showToast(message) {
    var container = document.getElementById('toast-container');
    if (!container) return;
    var el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    container.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 3400);
  }
  window.PhysicsApp.showToast = showToast;

  // Theme Toggle (Dark default / Light)
  function initTheme() {
    var Security = window.PhysicsApp.Security;
    var saved = Security.storageGet('maarif_phy12_theme', 'dark');
    var btn = document.getElementById('theme-toggle-btn');

    function apply(theme) {
      document.documentElement.setAttribute('data-theme', theme);
      if (btn) {
        btn.textContent = theme === 'light' ? '🌙 وضع ليلي' : '☀️ وضع نهاري';
        btn.setAttribute('aria-label', theme === 'light' ? 'التبديل إلى الوضع الليلي' : 'التبديل إلى الوضع النهاري');
      }
      Security.storageSet('maarif_phy12_theme', theme);
    }

    apply(saved === 'light' ? 'light' : 'dark');
    if (btn) {
      btn.addEventListener('click', function () {
        var cur = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
        apply(cur === 'light' ? 'dark' : 'light');
      });
    }
  }

  // 3D Hologram Interactive Mouse + Touch Tilt (Laptop, Tablet, iPad & Mobile)
  function initHologramTilt() {
    var stages = document.querySelectorAll('.holo-stage');
    stages.forEach(function (stage) {
      var card = stage.querySelector('.holo-card');
      if (!card) return;

      function applyTilt(clientX, clientY) {
        var rect = stage.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        var x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
        var y = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
        var tiltY = (x - 0.5) * 24;
        var tiltX = (0.5 - y) * 18;
        card.style.setProperty('--tilt-x', tiltX.toFixed(1) + 'deg');
        card.style.setProperty('--tilt-y', tiltY.toFixed(1) + 'deg');
        card.style.setProperty('--glow-x', (x * 100).toFixed(0) + '%');
        card.style.setProperty('--glow-y', (y * 100).toFixed(0) + '%');
      }

      function resetTilt() {
        card.style.setProperty('--tilt-x', '0deg');
        card.style.setProperty('--tilt-y', '0deg');
        card.style.setProperty('--glow-x', '50%');
        card.style.setProperty('--glow-y', '50%');
      }

      stage.addEventListener('mousemove', function (e) {
        applyTilt(e.clientX, e.clientY);
      });
      stage.addEventListener('mouseleave', resetTilt);

      stage.addEventListener('touchmove', function (e) {
        if (e.touches && e.touches.length > 0) {
          applyTilt(e.touches[0].clientX, e.touches[0].clientY);
        }
      }, { passive: true });
      stage.addEventListener('touchend', resetTilt, { passive: true });
      stage.addEventListener('touchcancel', resetTilt, { passive: true });
    });
  }

  // Section Navigation (Tabs + Collapsible Mobile Menu)
  function switchSection(sectionId) {
    var valid = document.getElementById(sectionId);
    if (!valid) return;

    document.querySelectorAll('.page-section').forEach(function (sec) {
      sec.classList.toggle('active', sec.id === sectionId);
    });

    var activeTabEl = null;
    document.querySelectorAll('.nav-tab').forEach(function (tab) {
      var isActive = tab.getAttribute('data-target') === sectionId;
      tab.classList.toggle('active', isActive);
      if (isActive) activeTabEl = tab;
    });

    // Sync mobile menu toggle label & close expanded menu
    var currentLabel = document.getElementById('nav-current-label');
    if (currentLabel && activeTabEl) {
      currentLabel.textContent = activeTabEl.textContent.trim();
    }
    var navInner = document.getElementById('nav-inner-tabs');
    var mobileToggle = document.getElementById('nav-mobile-toggle');
    if (navInner && navInner.classList.contains('menu-open')) {
      navInner.classList.remove('menu-open');
      if (mobileToggle) mobileToggle.setAttribute('aria-expanded', 'false');
    }

    // Center active tab smoothly inside mobile horizontal strip
    if (activeTabEl && window.innerWidth <= 720 && typeof activeTabEl.scrollIntoView === 'function') {
      activeTabEl.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }

    if (window.PhysicsApp.onQuizTabVisibility) {
      window.PhysicsApp.onQuizTabVisibility(sectionId === 'sec-quiz');
    }

    if (sectionId === 'sec-virtual-lab' && window.PhysicsApp.onVirtualLabVisible) {
      window.PhysicsApp.onVirtualLabVisible();
    }

    if (window.PhysicsApp.renderMathInElementSafe) {
      window.PhysicsApp.renderMathInElementSafe(valid);
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  window.PhysicsApp.switchSection = switchSection;

  function initNavigation() {
    document.querySelectorAll('[data-target]').forEach(function (el) {
      el.addEventListener('click', function () {
        var target = el.getAttribute('data-target');
        if (target) switchSection(target);
      });
    });

    var mobileToggle = document.getElementById('nav-mobile-toggle');
    var navInner = document.getElementById('nav-inner-tabs');
    if (mobileToggle && navInner) {
      mobileToggle.addEventListener('click', function () {
        var isOpen = navInner.classList.toggle('menu-open');
        mobileToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      });
    }
  }

  // Render Learning Outcomes Checklists (26 verbatim indicators)
  function getOutcomeProgress() {
    var Security = window.PhysicsApp.Security;
    try {
      return JSON.parse(Security.storageGet('maarif_phy12_outcomes', '{}')) || {};
    } catch (e) {
      return {};
    }
  }

  function updateGlobalProgress() {
    var Data = window.PhysicsApp.Data;
    var Security = window.PhysicsApp.Security;
    var saved = getOutcomeProgress();
    var totalInd = 0;
    var doneInd = 0;

    Data.LEARNING_OUTCOMES.forEach(function (grp) {
      grp.indicators.forEach(function (ind) {
        totalInd += 1;
        if (saved[ind.id]) doneInd += 1;
      });
    });

    var q1Best = parseInt(Security.storageGet('maarif_phy12_best_q1', '0'), 10) || 0;
    var q2Best = parseInt(Security.storageGet('maarif_phy12_best_q2', '0'), 10) || 0;
    var quizBonus = (q1Best >= 60 ? 15 : 0) + (q2Best >= 60 ? 15 : 0);
    var indPct = totalInd > 0 ? Math.round((doneInd / totalInd) * 70) : 0;
    var overall = Math.min(100, indPct + quizBonus);

    var ribbon = document.getElementById('global-progress-fill');
    if (ribbon) ribbon.style.width = overall + '%';

    var homeProg = document.getElementById('home-progress-stat');
    if (homeProg) homeProg.textContent = overall + '%';
    var indStat = document.getElementById('home-outcomes-stat');
    if (indStat) indStat.textContent = doneInd + '/' + totalInd;
  }
  window.PhysicsApp.updateGlobalProgress = updateGlobalProgress;

  function renderLearningOutcomes() {
    var Data = window.PhysicsApp.Data;
    var Security = window.PhysicsApp.Security;
    var esc = window.PhysicsApp.escapeHTML;
    var saved = getOutcomeProgress();

    [1, 2].forEach(function (lessonNum) {
      var target = document.getElementById('outcomes-lesson-' + lessonNum);
      if (!target) return;
      var groups = Data.LEARNING_OUTCOMES.filter(function (g) { return g.lesson === lessonNum; });
      var html = '';

      groups.forEach(function (grp) {
        html += '<div class="outcome-group">';
        html += '<span class="outcome-code">' + esc(grp.code) + '</span>';
        html += '<p style="font-weight:700;margin:0.25rem 0 0.45rem;font-size:0.95rem">' + esc(grp.text) + '</p>';
        html += '<ul class="outcome-list">';
        grp.indicators.forEach(function (ind) {
          var checked = Boolean(saved[ind.id]);
          html += '<li class="outcome-item ' + (checked ? 'checked' : '') + '">' +
            '<label><input type="checkbox" data-ind-id="' + esc(ind.id) + '"' + (checked ? ' checked' : '') + '>' +
            '<span><strong>(' + ind.num + ')</strong> ' + esc(ind.text) + '</span></label></li>';
        });
        html += '</ul></div>';
      });

      target.innerHTML = html;
      target.querySelectorAll('input[data-ind-id]').forEach(function (cb) {
        cb.addEventListener('change', function () {
          var map = getOutcomeProgress();
          map[cb.getAttribute('data-ind-id')] = cb.checked;
          Security.storageSet('maarif_phy12_outcomes', JSON.stringify(map));
          cb.closest('.outcome-item').classList.toggle('checked', cb.checked);
          updateGlobalProgress();
        });
      });
    });

    updateGlobalProgress();
  }

  // Render Question Bank (28 problems) with Search & Filters
  function renderQuestionBank() {
    var Data = window.PhysicsApp.Data;
    var esc = window.PhysicsApp.escapeHTML;
    var listEl = document.getElementById('qbank-list');
    var searchEl = document.getElementById('qbank-search');
    var lessonEl = document.getElementById('qbank-lesson');
    var levelEl = document.getElementById('qbank-level');
    var countEl = document.getElementById('qbank-count');
    if (!listEl) return;

    function draw() {
      var q = (searchEl ? searchEl.value : '').trim().toLowerCase();
      var lessonF = lessonEl ? lessonEl.value : 'all';
      var levelF = levelEl ? levelEl.value : 'all';

      var filtered = Data.QUESTION_BANK.filter(function (item) {
        if (lessonF !== 'all' && String(item.lesson) !== lessonF) return false;
        if (levelF !== 'all' && item.level !== levelF) return false;
        if (q) {
          var blob = (item.id + ' ' + item.question + ' ' + item.solution).toLowerCase();
          if (blob.indexOf(q) === -1) return false;
        }
        return true;
      });

      if (countEl) countEl.textContent = filtered.length + ' سؤال';

      if (filtered.length === 0) {
        listEl.innerHTML = '<div class="card"><p style="margin:0;text-align:center;color:var(--text-muted)">لا توجد أسئلة مطابقة لخيارات البحث الحالية.</p></div>';
        return;
      }

      var html = '';
      filtered.forEach(function (item) {
        var lvlCls = item.level === 'أساسي' ? 'emerald' : (item.level === 'تطبيقي' ? 'cyan' : 'violet');
        html += '<article class="question-card">' +
          '<div class="q-meta">' +
          '<span class="pill">' + esc(item.id) + '</span>' +
          '<span class="pill cyan">الدرس ' + item.lesson + '</span>' +
          '<span class="pill ' + lvlCls + '">' + esc(item.level) + '</span>' +
          '</div>' +
          '<div class="q-text">' + item.question + '</div>' +
          '<button type="button" class="btn btn-outline btn-sm" data-toggle-sol="' + esc(item.id) + '">👁️ إظهار / إخفاء الحل النموذجي</button>' +
          '<div class="q-solution" id="sol-' + esc(item.id) + '">' + item.solution + '</div>' +
          '</article>';
      });

      listEl.innerHTML = html;
      if (window.PhysicsApp.renderMathInElementSafe) {
        window.PhysicsApp.renderMathInElementSafe(listEl);
      }

      listEl.querySelectorAll('[data-toggle-sol]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id = btn.getAttribute('data-toggle-sol');
          var sol = document.getElementById('sol-' + id);
          if (sol) sol.classList.toggle('open');
        });
      });
    }

    if (searchEl) searchEl.addEventListener('input', draw);
    if (lessonEl) lessonEl.addEventListener('change', draw);
    if (levelEl) levelEl.addEventListener('change', draw);
    draw();
  }

  // Render Bilingual Scientific Glossary (20 terms + Flashcard flip / List mode)
  function renderGlossary() {
    var Data = window.PhysicsApp.Data;
    var esc = window.PhysicsApp.escapeHTML;
    var gridEl = document.getElementById('glossary-grid');
    var searchEl = document.getElementById('glossary-search');
    var lessonEl = document.getElementById('glossary-lesson');
    var modeBtn = document.getElementById('glossary-view-toggle');
    var countEl = document.getElementById('glossary-count');
    if (!gridEl) return;

    var listMode = false;

    function draw() {
      var q = (searchEl ? searchEl.value : '').trim().toLowerCase();
      var lF = lessonEl ? lessonEl.value : 'all';

      var filtered = Data.GLOSSARY.filter(function (t) {
        if (lF !== 'all' && String(t.lesson) !== lF) return false;
        if (q) {
          var blob = (t.ar + ' ' + t.en + ' ' + t.def + ' ' + t.example).toLowerCase();
          if (blob.indexOf(q) === -1) return false;
        }
        return true;
      });

      if (countEl) countEl.textContent = filtered.length + ' مصطلح';
      gridEl.classList.toggle('list-mode', listMode);

      var html = '';
      filtered.forEach(function (t) {
        html += '<div class="term-card" tabindex="0" role="button" aria-label="' + esc(t.ar) + '">' +
          '<div class="term-card-inner">' +
          '  <div class="term-face term-front">' +
          '    <div>' +
          '      <span class="pill ' + (t.lesson === 1 ? 'cyan' : 'emerald') + '">الدرس ' + t.lesson + '</span>' +
          '      <div class="term-ar">' + esc(t.ar) + '</div>' +
          '      <div class="term-en">' + esc(t.en) + '</div>' +
          '    </div>' +
          '    <div class="math-block" style="margin:0.5rem 0;padding:0.42rem;font-size:0.95rem">' + t.symbol + '</div>' +
          '    <div class="term-hint">' + (listMode ? '📌 البطاقة معروضة كاملة' : '↻ اضغط لقلب البطاقة وعرض التعريف') + '</div>' +
          '  </div>' +
          '  <div class="term-face term-back">' +
          '    <div>' +
          '      <strong style="color:var(--gold-light);font-size:0.96rem">' + esc(t.ar) + '</strong>' +
          '      <p style="font-size:0.9rem;margin:0.45rem 0;color:var(--text-main)">' + esc(t.def) + '</p>' +
          '    </div>' +
          '    <div style="font-size:0.83rem;color:var(--emerald);border-top:1px solid var(--border-subtle);padding-top:0.45rem">' +
          '      <strong>مثال تطبيقي:</strong> ' + t.example +
          '    </div>' +
          '  </div>' +
          '</div>' +
          '</div>';
      });

      gridEl.innerHTML = html;
      if (window.PhysicsApp.renderMathInElementSafe) {
        window.PhysicsApp.renderMathInElementSafe(gridEl);
      }

      if (!listMode) {
        gridEl.querySelectorAll('.term-card').forEach(function (card) {
          card.addEventListener('click', function () {
            card.classList.toggle('flipped');
          });
          card.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              card.classList.toggle('flipped');
            }
          });
        });
      }
    }

    if (searchEl) searchEl.addEventListener('input', draw);
    if (lessonEl) lessonEl.addEventListener('change', draw);
    if (modeBtn) {
      modeBtn.addEventListener('click', function () {
        listMode = !listMode;
        modeBtn.textContent = listMode ? '🗂️ عرض بطاقات قلابة' : '📋 عرض كقائمة مفصلة';
        draw();
      });
    }
    draw();
  }

  // Render 4-Way Connections & References
  function renderConnectionsAndRefs() {
    var Data = window.PhysicsApp.Data;
    var esc = window.PhysicsApp.escapeHTML;
    var connGrid = document.getElementById('connections-grid');
    if (connGrid) {
      var html = '';
      Data.CONNECTIONS.forEach(function (c) {
        html += '<div class="conn-card">' +
          '<div class="conn-icon">' + c.icon + '</div>' +
          '<span class="pill" style="margin-bottom:0.4rem">' + esc(c.tag) + '</span>' +
          '<h3>' + esc(c.title) + '</h3>' +
          '<ul>' + c.points.map(function (p) { return '<li>' + p + '</li>'; }).join('') + '</ul>' +
          '</div>';
      });
      connGrid.innerHTML = html;
      if (window.PhysicsApp.renderMathInElementSafe) {
        window.PhysicsApp.renderMathInElementSafe(connGrid);
      }
    }

    var refList = document.getElementById('references-list');
    if (refList) {
      refList.innerHTML = Data.REFERENCES.map(function (r) {
        return '<div class="card" style="padding:0.9rem 1.1rem;margin-bottom:0.7rem">' +
          '<strong style="color:var(--gold-light)">📚 ' + esc(r.title) + '</strong>' +
          '<p style="margin:0.2rem 0 0;font-size:0.9rem;color:var(--text-muted)">' + esc(r.detail) + '</p>' +
          '</div>';
      }).join('');
    }
  }

  // Boot everything safely when DOM is ready
  function boot() {
    initTheme();
    initHologramTilt();
    initNavigation();
    window.PhysicsApp.Security.initVisitorCounter();
    renderLearningOutcomes();
    renderQuestionBank();
    renderGlossary();
    renderConnectionsAndRefs();
    if (window.PhysicsApp.initCircuitsLabs) window.PhysicsApp.initCircuitsLabs();
    if (window.PhysicsApp.initApplicationsLabs) window.PhysicsApp.initApplicationsLabs();
    if (window.PhysicsApp.initVirtualBuilderLab) window.PhysicsApp.initVirtualBuilderLab();
    if (window.PhysicsApp.initQuizzes) window.PhysicsApp.initQuizzes();
    if (window.PhysicsApp.renderMathInElementSafe) {
      window.PhysicsApp.renderMathInElementSafe(document.body);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  // Re-run KaTeX once deferred CDN script finishes loading
  window.addEventListener('load', function () {
    if (window.katex && window.PhysicsApp.renderMathInElementSafe) {
      window.PhysicsApp.renderMathInElementSafe(document.body);
    }
  });
})();
