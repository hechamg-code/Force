/* =========================================================
   محرك «اختبر نفسك» + مولّد شهادة الإنجاز عالية الدقة (PNG + طباعة)
   يتضمن شعار مدرسة المعارف + توقيع أ. هشام غنوم وأ. نوال غريب
   ========================================================= */
(function () {
  'use strict';

  window.PhysicsApp = window.PhysicsApp || {};

  var currentQuizId = 'q1';
  var userAnswers = {};
  var quizSubmitted = {};
  var quizTimers = {};
  var quizElapsed = { q1: 0, q2: 0 };
  var activeTimerInterval = null;
  var certLogoImage = null;

  // Preload school logo safely
  function preloadLogo(callback) {
    if (certLogoImage && certLogoImage.complete && certLogoImage.naturalWidth > 0) {
      callback(certLogoImage);
      return;
    }
    var img = new Image();
    img.onload = function () {
      certLogoImage = img;
      callback(img);
    };
    img.onerror = function () {
      callback(null);
    };
    img.src = 'assets/school-logo.jpg';
  }

  function formatDuration(sec) {
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  function startTimer(quizId) {
    stopTimer();
    activeTimerInterval = setInterval(function () {
      if (quizSubmitted[quizId]) {
        stopTimer();
        return;
      }
      quizElapsed[quizId] = (quizElapsed[quizId] || 0) + 1;
      var tEl = document.getElementById('quiz-timer');
      if (tEl && currentQuizId === quizId) {
        tEl.textContent = formatDuration(quizElapsed[quizId]);
      }
    }, 1000);
  }

  function stopTimer() {
    if (activeTimerInterval) {
      clearInterval(activeTimerInterval);
      activeTimerInterval = null;
    }
  }

  function getGradeLabel(pct) {
    if (pct >= 90) return 'ممتاز مرتفع (نجم المعارف)';
    if (pct >= 80) return 'ممتاز';
    if (pct >= 70) return 'جيد جداً';
    if (pct >= 60) return 'جيد — مجتاز بنجاح';
    return 'يحتاج مراجعة إضافية';
  }

  function renderCertificateCanvas(canvas, info) {
    var ctx = canvas.getContext('2d');
    var W = 1400;
    var H = 990;
    canvas.width = W;
    canvas.height = H;

    // 1. Rich cream/ivory certificate base with subtle radial glow
    var bg = ctx.createRadialGradient(W / 2, H / 2, 120, W / 2, H / 2, 920);
    bg.addColorStop(0, '#fffdf7');
    bg.addColorStop(0.65, '#f9f3e3');
    bg.addColorStop(1, '#ede1c4');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle geometric watermarks in corners
    ctx.save();
    ctx.strokeStyle = 'rgba(180, 130, 38, 0.14)';
    ctx.lineWidth = 2;
    for (var r = 60; r <= 240; r += 45) {
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(W, 0, r, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, H, r, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(W, H, r, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();

    // 2. Outer deep navy royal border + inner gold borders
    ctx.strokeStyle = '#0f1f3d';
    ctx.lineWidth = 18;
    ctx.strokeRect(24, 24, W - 48, H - 48);

    ctx.strokeStyle = '#b9892a';
    ctx.lineWidth = 6;
    ctx.strokeRect(48, 48, W - 96, H - 96);

    ctx.strokeStyle = '#d4a853';
    ctx.lineWidth = 2;
    ctx.strokeRect(60, 60, W - 120, H - 120);

    // Corner ornamental diamonds
    var corners = [[60, 60], [W - 60, 60], [60, H - 60], [W - 60, H - 60]];
    corners.forEach(function (c) {
      ctx.fillStyle = '#0f1f3d';
      ctx.beginPath();
      ctx.moveTo(c[0], c[1] - 14);
      ctx.lineTo(c[0] + 14, c[1]);
      ctx.lineTo(c[0], c[1] + 14);
      ctx.lineTo(c[0] - 14, c[1]);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#d4a853';
      ctx.beginPath(); ctx.arc(c[0], c[1], 4.5, 0, Math.PI * 2); ctx.fill();
    });

    // 3. Top Header Band & School Logo
    ctx.textAlign = 'center';
    ctx.fillStyle = '#0f1f3d';
    ctx.font = 'bold 24px Cairo, Tahoma, sans-serif';
    ctx.fillText('دولة الإمارات العربية المتحدة  |  مدرسة المعارف حلقة ثالثة بنين', W / 2, 118);

    // School Logo box centered
    var logoW = 140;
    var logoH = 140;
    var lx = W / 2 - logoW / 2;
    var ly = 136;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#d4a853';
    ctx.lineWidth = 3;
    ctx.fillRect(lx, ly, logoW, logoH);
    ctx.strokeRect(lx, ly, logoW, logoH);

    if (info.logoImg && !info.skipLogoForTaint) {
      try {
        ctx.drawImage(info.logoImg, lx + 8, ly + 8, logoW - 16, logoH - 16);
      } catch (e) {
        drawFallbackLogoText(ctx, W / 2, ly + 78);
      }
    } else {
      drawFallbackLogoText(ctx, W / 2, ly + 78);
    }

    // 4. Motto ribbon
    ctx.fillStyle = '#0f1f3d';
    ctx.fillRect(W / 2 - 220, 290, 440, 42);
    ctx.strokeStyle = '#d4a853';
    ctx.lineWidth = 2;
    ctx.strokeRect(W / 2 - 220, 290, 440, 42);
    ctx.fillStyle = '#f2d28b';
    ctx.font = 'bold 22px Cairo, Tahoma, sans-serif';
    ctx.fillText('✦  بالميثاق نبلغ الآفاق  ✦', W / 2, 319);

    // 5. Certificate Title
    ctx.fillStyle = '#8b6318';
    ctx.font = '900 58px Cairo, Tahoma, sans-serif';
    ctx.fillText('شهادة تقدير وإنجاز', W / 2, 412);

    ctx.strokeStyle = '#d4a853';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 240, 434);
    ctx.lineTo(W / 2 + 240, 434);
    ctx.stroke();

    // 6. Body text
    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 28px Tajawal, Tahoma, sans-serif';
    ctx.fillText('تشهد مدرسة المعارف حلقة ثالثة بنين بأن الطالب المتميز:', W / 2, 492);

    // Student Name Box
    ctx.fillStyle = '#0f1f3d';
    ctx.font = '900 46px Cairo, Tahoma, sans-serif';
    ctx.fillText(info.studentName, W / 2, 560);

    ctx.strokeStyle = '#b9892a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 290, 578);
    ctx.lineTo(W / 2 + 290, 578);
    ctx.stroke();

    ctx.fillStyle = '#334155';
    ctx.font = 'bold 25px Tajawal, Tahoma, sans-serif';
    ctx.fillText('من الصف الثاني عشر عام — قد أتمّ بنجاح وتميّز اختبار', W / 2, 626);

    ctx.fillStyle = '#0284c7';
    ctx.font = '900 30px Cairo, Tahoma, sans-serif';
    ctx.fillText(info.lessonTitle, W / 2, 672);

    // Score badges
    ctx.fillStyle = '#0f1f3d';
    ctx.font = 'bold 24px Cairo, Tahoma, sans-serif';
    ctx.fillText(
      'الدرجة: ' + info.score + ' / ' + info.total +
      '   |   النسبة المئوية: ' + info.percent + '%' +
      '   |   التقدير: ' + info.grade,
      W / 2,
      724
    );

    // Date & Verification code
    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 19px "JetBrains Mono", Tahoma, sans-serif';
    ctx.fillText('التاريخ: ' + info.dateStr + '    •    رمز التحقق: ' + info.code, W / 2, 766);

    // 7. Signatures (Principal & Teacher)
    ctx.fillStyle = '#0f1f3d';
    ctx.font = 'bold 24px Cairo, Tahoma, sans-serif';
    ctx.fillText('مدرس المادة', W - 290, 825);
    ctx.fillText('مديرة المدرسة', 290, 825);

    ctx.fillStyle = '#8b6318';
    ctx.font = '900 28px Cairo, Tahoma, sans-serif';
    ctx.fillText('أ. هشام غنوم', W - 290, 868);
    ctx.fillText('أ. نوال غريب', 290, 868);

    // Gold Seal in Center Bottom
    ctx.save();
    ctx.fillStyle = '#b9892a';
    ctx.beginPath(); ctx.arc(W / 2, 858, 52, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#0f1f3d'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(W / 2, 858, 43, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px Cairo, Tahoma, sans-serif';
    ctx.fillText('ختم التميز', W / 2, 853);
    ctx.font = 'bold 13px "JetBrains Mono", sans-serif';
    ctx.fillText('PHY-12', W / 2, 875);
    ctx.restore();

    ctx.fillStyle = '#64748b';
    ctx.font = '15px Tajawal, sans-serif';
    ctx.fillText('وحدة دوائر التوالي والتوازي — منصة الفيزياء التفاعلية', W / 2, 932);
  }

  function drawFallbackLogoText(ctx, cx, cy) {
    ctx.fillStyle = '#8b6318';
    ctx.font = '900 28px Cairo, Tahoma, sans-serif';
    ctx.fillText('المعارف', cx, cy);
    ctx.font = 'bold 12px Cairo, Tahoma, sans-serif';
    ctx.fillText('بنين - ح3', cx, cy + 26);
  }

  function renderQuiz(quizId) {
    var quizData = window.PhysicsApp.Data && window.PhysicsApp.Data.QUIZZES[quizId];
    var container = document.getElementById('quiz-container');
    if (!quizData || !container) return;

    currentQuizId = quizId;
    var Security = window.PhysicsApp.Security;
    var esc = window.PhysicsApp.escapeHTML;

    // Update active selector buttons
    document.querySelectorAll('[data-quiz-select]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-quiz-select') === quizId);
    });

    var answers = userAnswers[quizId] || {};
    var isDone = Boolean(quizSubmitted[quizId]);

    // Enable Integrity Shield only when not yet submitted
    Security.setQuizShield(!isDone, function (count) {
      var warnEl = document.getElementById('quiz-integrity-warn');
      if (warnEl) {
        warnEl.classList.remove('hidden');
        warnEl.textContent = '⚠️ تنبيه أمانة علمية (بالميثاق نبلغ الآفاق): تم رصد مغادرة صفحة الاختبار ' + count + ' مرة.';
      }
    });

    var html = '' +
      '<div class="quiz-shield-banner">' +
      '  <div><strong>🛡️ حماية النزاهة العلمية:</strong> ' + (isDone ? 'تم تسليم الاختبار وإظهار الشرح العلمي.' : 'النسخ والقائمة اليمنى معطّلان مؤقتاً داخل الاختبار فقط.') + '</div>' +
      '  <div style="display:flex;align-items:center;gap:0.75rem;">' +
      '    <span>الزمن: <strong id="quiz-timer" style="font-family:var(--font-mono);direction:ltr">' + formatDuration(quizElapsed[quizId] || 0) + '</strong></span>' +
      '    <button type="button" class="btn btn-outline btn-sm" id="quiz-reset-btn">🔄 إعادة الاختبار</button>' +
      '  </div>' +
      '</div>' +
      '<div id="quiz-integrity-warn" class="callout danger ' + (Security.getTabSwitches() > 0 && !isDone ? '' : 'hidden') + '"></div>' +
      '<div class="card gold-border" style="margin-bottom:1.1rem">' +
      '  <h3 style="color:var(--gold-light);margin-bottom:0.2rem">' + esc(quizData.title) + '</h3>' +
      '  <p style="color:var(--text-muted);margin:0;font-size:0.93rem">' + esc(quizData.subtitle) + '</p>' +
      '</div>' +
      '<div class="quiz-questions-wrap ' + (isDone ? '' : 'quiz-protected') + '">';

    var score = 0;

    quizData.questions.forEach(function (item, qIdx) {
      var chosen = answers[qIdx];
      var correctIdx = -1;
      for (var ci = 0; ci < item.options.length; ci++) {
        if (Security.hashAnswer(quizId, qIdx, ci) === item.hash) {
          correctIdx = ci;
          break;
        }
      }
      var isCorrect = isDone && chosen === correctIdx;
      if (isCorrect) score += 1;

      var cardCls = 'quiz-q-card';
      if (isDone) cardCls += isCorrect ? ' correct' : ' wrong';

      html += '<div class="' + cardCls + '">';
      html += '<div class="q-meta"><span class="pill cyan">سؤال ' + (qIdx + 1) + ' من ' + quizData.questions.length + '</span>';
      if (isDone) {
        html += isCorrect
          ? '<span class="pill emerald">✓ إجابة صحيحة</span>'
          : '<span class="pill danger">✗ إجابة غير صحيحة</span>';
      }
      html += '</div>';
      html += '<div class="q-text">' + item.q + '</div>';
      html += '<div class="quiz-options">';

      item.options.forEach(function (optText, optIdx) {
        var optCls = 'quiz-option';
        if (chosen === optIdx && !isDone) optCls += ' selected';
        if (isDone) {
          if (optIdx === correctIdx) optCls += ' opt-correct';
          else if (chosen === optIdx && chosen !== correctIdx) optCls += ' opt-wrong';
        }
        html += '<label class="' + optCls + '">' +
          '<input type="radio" name="q_' + quizId + '_' + qIdx + '" value="' + optIdx + '"' +
          (chosen === optIdx ? ' checked' : '') + (isDone ? ' disabled' : '') + '>' +
          '<span>' + optText + '</span>' +
          '</label>';
      });

      html += '</div>';
      if (isDone) {
        html += '<div class="q-solution open" style="margin-top:0.8rem"><strong>التفسير العلمي:</strong> ' + item.explain + '</div>';
      }
      html += '</div>';
    });

    html += '</div>';

    if (!isDone) {
      html += '<div style="text-align:center;margin:1.3rem 0">' +
        '<button type="button" class="btn btn-primary" id="quiz-submit-btn" style="padding:0.8rem 2.2rem;font-size:1.02rem">✅ تسليم الاختبار وتصحيح الإجابات</button>' +
        '</div>';
    } else {
      var total = quizData.questions.length;
      var pct = Math.round((score / total) * 100);
      var passed = pct >= quizData.passPercent;
      var grade = getGradeLabel(pct);

      // Save best score in localStorage
      var bestKey = 'maarif_phy12_best_' + quizId;
      var prevBest = parseInt(Security.storageGet(bestKey, '0'), 10) || 0;
      if (pct > prevBest) Security.storageSet(bestKey, pct);

      html += '<div class="quiz-result-panel">' +
        '<div class="score-circle">' + score + '/' + total + '</div>' +
        '<h3 style="color:var(--gold-light)">' + (passed ? '🎉 مبارك لك! لقد اجتزت الاختبار بنجاح' : '💪 أحسنت المحاولة! راجع الشروحات ثم أعد الاختبار') + '</h3>' +
        '<p style="font-size:1.05rem;color:var(--text-soft)">النسبة: <strong>' + pct + '%</strong> | التقدير: <strong>' + esc(grade) + '</strong> | الزمن: <strong>' + formatDuration(quizElapsed[quizId] || 0) + '</strong></p>';

      if (passed) {
        var savedName = Security.sanitizeText(Security.storageGet('maarif_phy12_student_name', ''), 60);
        html += '<div class="cert-box">' +
          '<h4 style="color:var(--gold-light);margin-bottom:0.4rem">🏅 إصدار شهادة الإنجاز الرسمية — مدرسة المعارف</h4>' +
          '<p style="color:var(--text-muted);font-size:0.9rem">أدخل اسمك الثلاثي ليُطبع على شهادة الإنجاز المعتمدة باسم مدرس المادة ومديرة المدرسة:</p>' +
          '<div style="display:flex;flex-wrap:wrap;gap:0.65rem;justify-content:center;margin:0.8rem 0">' +
          '  <input type="text" id="cert-student-name" class="search-input" style="max-width:340px" placeholder="اكتب اسم الطالب الثلاثي هنا..." value="' + esc(savedName) + '">' +
          '  <button type="button" class="btn btn-primary" id="cert-generate-btn">✨ إنشاء الشهادة</button>' +
          '</div>' +
          '<div id="cert-output-area" class="hidden">' +
          '  <div class="cert-canvas-wrap"><canvas id="cert-canvas"></canvas></div>' +
          '  <div style="display:flex;flex-wrap:wrap;gap:0.65rem;justify-content:center;margin-top:0.85rem">' +
          '    <button type="button" class="btn btn-emerald" id="cert-download-btn">⬇️ تحميل الشهادة (PNG عالية الدقة)</button>' +
          '    <button type="button" class="btn btn-cyan" id="cert-print-btn">🖨️ طباعة الشهادة</button>' +
          '  </div>' +
          '</div>' +
          '</div>';
      }
      html += '</div>';
    }

    container.innerHTML = html;

    // Render all math equations properly
    if (window.PhysicsApp.renderMathInElementSafe) {
      window.PhysicsApp.renderMathInElementSafe(container);
    }

    // Bind option changes
    if (!isDone) {
      startTimer(quizId);
      container.querySelectorAll('input[type="radio"]').forEach(function (radio) {
        radio.addEventListener('change', function () {
          var parts = radio.name.split('_');
          var qIndex = parseInt(parts[2], 10);
          userAnswers[quizId] = userAnswers[quizId] || {};
          userAnswers[quizId][qIndex] = parseInt(radio.value, 10);
          var parentOpts = radio.closest('.quiz-options');
          if (parentOpts) {
            parentOpts.querySelectorAll('.quiz-option').forEach(function (lbl) { lbl.classList.remove('selected'); });
          }
          radio.closest('.quiz-option').classList.add('selected');
        });
      });

      var submitBtn = document.getElementById('quiz-submit-btn');
      if (submitBtn) {
        submitBtn.addEventListener('click', function () {
          var ansMap = userAnswers[quizId] || {};
          var answeredCount = Object.keys(ansMap).length;
          if (answeredCount < quizData.questions.length) {
            var remaining = quizData.questions.length - answeredCount;
            if (!window.confirm('تبقّى ' + remaining + ' سؤال دون إجابة. هل تريد تسليم الاختبار الآن؟')) {
              return;
            }
          }
          quizSubmitted[quizId] = true;
          stopTimer();
          Security.setQuizShield(false);
          renderQuiz(quizId);
          if (window.PhysicsApp.updateGlobalProgress) window.PhysicsApp.updateGlobalProgress();
        });
      }
    } else {
      stopTimer();
      var genBtn = document.getElementById('cert-generate-btn');
      if (genBtn) {
        var currentScore = score;
        var currentTotal = quizData.questions.length;
        var currentPct = Math.round((currentScore / currentTotal) * 100);
        genBtn.addEventListener('click', function () {
          var nameInput = document.getElementById('cert-student-name');
          var studentName = Security.sanitizeText(nameInput ? nameInput.value : '', 60);
          if (!studentName || studentName.length < 3) {
            window.PhysicsApp.showToast('الرجاء كتابة اسم الطالب الثلاثي أولاً لإصدار الشهادة.');
            if (nameInput) nameInput.focus();
            return;
          }
          Security.storageSet('maarif_phy12_student_name', studentName);
          var outArea = document.getElementById('cert-output-area');
          var canvas = document.getElementById('cert-canvas');
          if (!canvas || !outArea) return;

          var certCode = Security.generateCertCode(studentName, quizId);
          var today = new Date().toLocaleDateString('ar-AE', { year: 'numeric', month: 'long', day: 'numeric' });
          var info = {
            studentName: studentName,
            lessonTitle: quizId === 'q1' ? 'الدرس الأول: الدوائر الكهربائية البسيطة' : 'الدرس الثاني: تطبيقات الدوائر الكهربائية',
            score: currentScore,
            total: currentTotal,
            percent: currentPct,
            grade: getGradeLabel(currentPct),
            dateStr: today,
            code: certCode,
            logoImg: null,
            skipLogoForTaint: false
          };

          preloadLogo(function (img) {
            info.logoImg = img;
            renderCertificateCanvas(canvas, info);
            outArea.classList.remove('hidden');
            outArea.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            window.PhysicsApp.showToast('تم إنشاء شهادة الإنجاز باسم: ' + studentName);
          });

          var dlBtn = document.getElementById('cert-download-btn');
          if (dlBtn) {
            dlBtn.onclick = function () {
              try {
                var dataUrl = canvas.toDataURL('image/png');
                var a = document.createElement('a');
                a.href = dataUrl;
                a.download = 'شهادة-فيزياء-' + quizId + '.png';
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                window.PhysicsApp.showToast('بدأ تحميل شهادة الإنجاز بصيغة PNG.');
              } catch (err) {
                // Fallback if opened via file:// causing tainted canvas
                info.skipLogoForTaint = true;
                renderCertificateCanvas(canvas, info);
                try {
                  var safeUrl = canvas.toDataURL('image/png');
                  var link = document.createElement('a');
                  link.href = safeUrl;
                  link.download = 'شهادة-فيزياء-' + quizId + '.png';
                  document.body.appendChild(link);
                  link.click();
                  document.body.removeChild(link);
                  window.PhysicsApp.showToast('تم تحميل الشهادة. للنسخة المرفقة بالشعار افتح الموقع عبر GitHub Pages أو خادم محلي.');
                } catch (e2) {
                  window.print();
                }
              }
            };
          }

          var printBtn = document.getElementById('cert-print-btn');
          if (printBtn) {
            printBtn.onclick = function () {
              window.print();
            };
          }
        });
      }
    }

    var resetBtn = document.getElementById('quiz-reset-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        userAnswers[quizId] = {};
        quizSubmitted[quizId] = false;
        quizElapsed[quizId] = 0;
        renderQuiz(quizId);
      });
    }
  }

  window.PhysicsApp.initQuizzes = function () {
    document.querySelectorAll('[data-quiz-select]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var targetId = btn.getAttribute('data-quiz-select');
        renderQuiz(targetId);
      });
    });
    renderQuiz('q1');
  };

  window.PhysicsApp.onQuizTabVisibility = function (isActive) {
    if (!isActive) {
      stopTimer();
      window.PhysicsApp.Security.setQuizShield(false);
    } else if (!quizSubmitted[currentQuizId]) {
      renderQuiz(currentQuizId);
    }
  };
})();
