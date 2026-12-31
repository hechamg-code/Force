/* =========================================================
   مختبرات القسم الأول ثلاثية الأبعاد (3D):
   1) دوائر التوالي والتوازي 3D + نموذج النهر والشلالات والتوربينات 3D
   2) مجزئ الجهد 3D + مشهد شارع الإمارات الذكي (نهار ↔ ليل LDR) 3D
   ========================================================= */
(function () {
  'use strict';

  window.PhysicsApp = window.PhysicsApp || {};

  function fmt(num, digits) {
    var d = typeof digits === 'number' ? digits : 2;
    if (!isFinite(num)) return '0';
    return Number(num).toFixed(d);
  }

  // =========================================================
  // المختبر 1: التوالي / التوازي / نموذج النهر المائي (3D)
  // =========================================================
  function initLab1() {
    var canvas = document.getElementById('lab1-canvas');
    if (!canvas || !window.PhysicsApp.Lab3D) return;

    var L3 = window.PhysicsApp.Lab3D;
    var stage = L3.create3DStage(canvas, {
      width: 720, height: 390,
      yaw: -0.26, pitch: 0.56,
      dist: 560, fov: 760, centerY: 0.56
    });
    L3.bindCameraButtons(stage, 'lab1');
    var ctx = stage.ctx;

    var state = {
      mode: 'series', // 'series' | 'parallel' | 'river'
      voltage: 12,
      count: 3,
      r: [10, 20, 30],
      closed: [true, true, true],
      phase: 0,
      wheelAngle: 0,
      missionDone: false
    };

    var modeBtns = document.querySelectorAll('[data-lab1-mode]');
    var vSlider = document.getElementById('lab1-v');
    var vVal = document.getElementById('lab1-v-val');
    var countBtns = document.querySelectorAll('[data-lab1-count]');
    var rSliders = [document.getElementById('lab1-r1'), document.getElementById('lab1-r2'), document.getElementById('lab1-r3')];
    var rVals = [document.getElementById('lab1-r1-val'), document.getElementById('lab1-r2-val'), document.getElementById('lab1-r3-val')];
    var rGroups = [document.getElementById('lab1-r1-group'), document.getElementById('lab1-r2-group'), document.getElementById('lab1-r3-group')];
    var swBtns = [document.getElementById('lab1-sw1'), document.getElementById('lab1-sw2'), document.getElementById('lab1-sw3')];
    var readoutsEl = document.getElementById('lab1-readouts');
    var formulaEl = document.getElementById('lab1-formula');
    var kirchhoffEl = document.getElementById('lab1-kirchhoff');
    var missionEl = document.getElementById('lab1-mission');

    function computePhysics() {
      var n = state.count;
      var activeR = state.r.slice(0, n);
      var activeC = state.closed.slice(0, n);
      var iBranch = [0, 0, 0], vBranch = [0, 0, 0], pBranch = [0, 0, 0];
      var req = Infinity, iTotal = 0, isOpenSeries = false;

      if (state.mode === 'series' || state.mode === 'river') {
        var allClosed = true;
        for (var s = 0; s < n; s++) if (!activeC[s]) allClosed = false;
        if (allClosed) {
          req = 0;
          for (var j = 0; j < n; j++) req += activeR[j];
          iTotal = req > 0 ? state.voltage / req : 0;
          for (var k = 0; k < n; k++) {
            iBranch[k] = iTotal;
            vBranch[k] = iTotal * activeR[k];
            pBranch[k] = iTotal * vBranch[k];
          }
        } else {
          isOpenSeries = true;
        }
      } else {
        var invSum = 0;
        for (var p = 0; p < n; p++) {
          if (activeC[p]) {
            invSum += 1 / activeR[p];
            iBranch[p] = state.voltage / activeR[p];
            vBranch[p] = state.voltage;
            pBranch[p] = iBranch[p] * state.voltage;
            iTotal += iBranch[p];
          }
        }
        req = invSum > 0 ? 1 / invSum : Infinity;
      }
      return { n: n, req: req, iTotal: iTotal, pTotal: state.voltage * iTotal, iBranch: iBranch, vBranch: vBranch, pBranch: pBranch, isOpenSeries: isOpenSeries };
    }

    function checkMission() {
      if (state.missionDone) return;
      var anyOpen = false, anyClosed = false;
      for (var i = 0; i < state.count; i++) {
        if (!state.closed[i]) anyOpen = true;
        else anyClosed = true;
      }
      if (state.mode === 'parallel' && anyOpen && anyClosed) {
        state.missionDone = true;
        L3.SoundFX.success();
        if (missionEl) {
          missionEl.classList.add('done');
          missionEl.innerHTML = '🏆 <strong>أحسنت! أتممت المهمة الاستقصائية:</strong> في التوازي تظل بقية المصابيح مضاءة بكامل سطوعها عند فصل أحد الفروع!';
        }
      }
    }

    function updatePanels(res) {
      var renderTex = window.PhysicsApp.renderTex;
      if (vVal) vVal.textContent = state.voltage + ' V';
      for (var i = 0; i < 3; i++) {
        if (rVals[i]) rVals[i].textContent = state.r[i] + ' Ω';
        if (rGroups[i]) rGroups[i].classList.toggle('hidden', i >= state.count);
        if (swBtns[i]) {
          swBtns[i].classList.toggle('hidden', i >= state.count);
          swBtns[i].classList.toggle('on', state.closed[i]);
          swBtns[i].classList.toggle('off', !state.closed[i]);
          swBtns[i].textContent = (state.closed[i] ? '● ' : '○ ') + 'مفتاح R' + (i + 1) + (state.closed[i] ? ' (مغلق)' : ' (مفتوح)');
        }
      }

      var reqStr = isFinite(res.req) ? fmt(res.req, 2) + ' Ω' : '∞ (مفتوحة)';
      var html = '' +
        '<div class="readout-box"><span class="r-label">المقاومة المكافئة</span><span class="r-val">' + reqStr + '</span></div>' +
        '<div class="readout-box cyan"><span class="r-label">التيار الكلي I</span><span class="r-val">' + fmt(res.iTotal, 2) + ' A</span></div>' +
        '<div class="readout-box emerald"><span class="r-label">القدرة الكلية P</span><span class="r-val">' + fmt(res.pTotal, 2) + ' W</span></div>';
      for (var b = 0; b < res.n; b++) {
        html += '<div class="readout-box"><span class="r-label">R' + (b + 1) + ' (' + state.r[b] + 'Ω)</span><span class="r-val" style="font-size:0.82rem">' + fmt(res.vBranch[b], 1) + 'V | ' + fmt(res.iBranch[b], 2) + 'A</span></div>';
      }
      if (readoutsEl) readoutsEl.innerHTML = html;

      var tex = '';
      if (state.mode === 'series' || state.mode === 'river') {
        tex = res.isOpenSeries
          ? 'I_{\\text{total}} = 0\\text{ A} \\quad (\\text{مسار التوالي مفتوح})'
          : 'R_{\\text{eq}} = ' + state.r.slice(0, res.n).join(' + ') + ' = ' + fmt(res.req, 2) + '\\ \\Omega, \\quad I = \\frac{' + state.voltage + '}{' + fmt(res.req, 2) + '} = ' + fmt(res.iTotal, 2) + '\\text{ A}';
      } else {
        var fracTerms = [];
        for (var q = 0; q < res.n; q++) if (state.closed[q]) fracTerms.push('\\frac{1}{' + state.r[q] + '}');
        tex = fracTerms.length === 0
          ? 'I_{\\text{total}} = 0\\text{ A} \\quad (\\text{جميع الفروع مفتوحة})'
          : '\\frac{1}{R_{\\text{eq}}} = ' + fracTerms.join(' + ') + ' \\Rightarrow R_{\\text{eq}} = ' + fmt(res.req, 2) + '\\ \\Omega, \\quad I = \\frac{' + state.voltage + '}{' + fmt(res.req, 2) + '} = ' + fmt(res.iTotal, 2) + '\\text{ A}';
      }
      if (formulaEl) formulaEl.innerHTML = renderTex(tex, true);

      if (kirchhoffEl) {
        if (state.mode === 'series' || state.mode === 'river') {
          if (res.isOpenSeries) {
            kirchhoffEl.innerHTML = '<strong>التحقق من كيرشوف:</strong> المسار مفتوح، ينعدم التيار في جميع المقاومات ($I = 0\\text{ A}$).';
          } else {
            var vSum = 0, vParts = [];
            for (var kv = 0; kv < res.n; kv++) { vSum += res.vBranch[kv]; vParts.push(fmt(res.vBranch[kv], 2)); }
            kirchhoffEl.innerHTML = '<strong>✓ التحقق من قاعدة الحلقة لكيرشوف (حفظ الطاقة):</strong> ' +
              renderTex('\\sum \\Delta V = ' + vParts.join(' + ') + ' = ' + fmt(vSum, 2) + '\\text{ V}', false);
          }
        } else {
          var iParts = [];
          for (var ki = 0; ki < res.n; ki++) if (state.closed[ki]) iParts.push(fmt(res.iBranch[ki], 2));
          kirchhoffEl.innerHTML = '<strong>✓ التحقق من قاعدة الوصلة لكيرشوف (حفظ الشحنة):</strong> ' +
            renderTex('I_{\\text{in}} = ' + fmt(res.iTotal, 2) + '\\text{ A} = ' + (iParts.length ? iParts.join(' + ') : '0') + '\\text{ A}', false);
        }
      }
    }

    function drawRiver3D(res) {
      stage.clearBackdrop('#0a1b36', '#040a17', 'rgba(56, 189, 248, 0.22)');
      stage.drawWorkbench(255, 130, 18, { top: '#0e243d', side: '#071426', rim: 'rgba(56,189,248,0.45)' });

      // Pump height reflects ΔV
      var pumpH = 44 + (state.voltage / 24) * 90;
      var xLeft = -210, xRight = 210;
      var stepCount = res.n;
      var stepW = (xRight - xLeft - 70) / stepCount;

      // 3D Terraced Mountain / Waterfall blocks
      var curH = pumpH;
      var waterPts = [[xLeft + 20, 0, pumpH + 10]];
      for (var i = 0; i < stepCount; i++) {
        var bx0 = xLeft + 52 + i * stepW;
        var drop = res.isOpenSeries ? (pumpH / stepCount) : ((res.vBranch[i] / (state.voltage || 1)) * pumpH);
        var nextH = Math.max(8, curH - drop);
        var bCx = bx0 + stepW * 0.5;
        // Rock terrace
        stage.drawBox3D(bCx, 0, 0, stepW + 2, 118, Math.max(8, curH), '#334155', 'rgba(148,163,184,0.28)');
        // Water channel on top of terrace
        stage.drawBox3D(bCx, 0, curH, stepW - 2, 42, 4, res.isOpenSeries ? '#475569' : '#0284c7', '#38bdf8');
        waterPts.push([bx0 + stepW * 0.85, 0, curH + 6]);
        waterPts.push([bx0 + stepW, 0, nextH + 6]);

        // Rotating 3D Water Turbine (speed proportional to current)
        var wp = stage.project(bCx, -26, curH + 22);
        var wr = Math.max(10, 16 * wp.scale);
        ctx.save();
        ctx.strokeStyle = state.closed[i] ? '#fde047' : '#ef4444';
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.arc(wp.x, wp.y, wr, 0, Math.PI * 2); ctx.stroke();
        for (var bl = 0; bl < 4; bl++) {
          var ba = state.wheelAngle + (bl * Math.PI) / 2;
          ctx.beginPath();
          ctx.moveTo(wp.x, wp.y);
          ctx.lineTo(wp.x + Math.cos(ba) * wr, wp.y + Math.sin(ba) * wr);
          ctx.stroke();
        }
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 10.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('R' + (i + 1) + ':' + state.r[i] + 'Ω', wp.x, wp.y - wr - 7);
        ctx.restore();

        // Red closed Dam if switch open
        if (!state.closed[i]) {
          stage.drawBox3D(bx0 + stepW * 0.25, 0, curH + 2, 12, 48, 28, '#dc2626', '#fca5a5');
          var dp = stage.project(bx0 + stepW * 0.25, 0, curH + 38);
          ctx.fillStyle = '#fca5a5';
          ctx.font = 'bold 11px Cairo, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('سدّ مغلق!', dp.x, dp.y);
        }

        curH = nextH;
      }

      // Return basin at bottom
      stage.drawBox3D(0, 48, 0, 440, 26, 8, res.isOpenSeries ? '#334155' : '#0369a1', '#38bdf8');
      waterPts.push([xRight, 48, 12]);
      waterPts.push([xLeft + 10, 48, 12]);
      waterPts.push([xLeft + 10, 0, pumpH + 10]);

      // Flowing glowing water droplets (speed ∝ current)
      stage.drawWire3D(waterPts, res.isOpenSeries ? 'rgba(100,116,139,0.5)' : 'rgba(56,189,248,0.65)', 5, state.phase, 38, '#e0f2fe', !res.isOpenSeries && res.iTotal > 0.001);

      // Pump tower (Battery analogy)
      stage.drawCylinder3D(xLeft, 0, 0, 24, pumpH + 10, '#1e3a5f', '#d4a853');
      stage.drawCylinder3D(xLeft, 0, pumpH * 0.45, 25, 10, '#00e5ff', '#bae6fd');
      var pl = stage.project(xLeft, 0, pumpH + 26);
      ctx.fillStyle = '#f2d28b'; ctx.font = 'bold 11.5px Cairo, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('مضخة = ' + state.voltage + 'V', pl.x, pl.y);

      stage.drawHintBadge('🖱️ اسحب لتدوير الشلال 3D  |  سرعة التوربين = التيار');
    }

    function draw3DScene(res) {
      if (state.mode === 'river') {
        drawRiver3D(res);
        return;
      }

      stage.clearBackdrop('#071226', '#020611', 'rgba(0, 229, 255, 0.14)');
      stage.drawWorkbench(255, 130, 18);

      if (state.mode === 'series') {
        var topY = 66, botY = -66, xL = -205, xR = 205;
        var loopPts = [[xL, botY, 16], [xL, topY, 16], [xR, topY, 16], [xR, botY, 16], [xL, botY, 16]];
        stage.drawWire3D(loopPts, res.isOpenSeries ? '#64748b' : '#38bdf8', 4.2, state.phase, 44, '#fde047', !res.isOpenSeries && res.iTotal > 0.001);

        stage.drawBattery3D(xL, 0, 0, state.voltage);

        var span = (xR - xL - 80) / res.n;
        for (var i = 0; i < res.n; i++) {
          var bx = xL + 40 + span * i + span / 2;
          stage.drawBulb3D(bx, topY, 0, res.pBranch[i], 'R' + (i + 1) + ' (' + state.r[i] + 'Ω)', fmt(res.vBranch[i], 1) + 'V | ' + fmt(res.iBranch[i], 2) + 'A', state.closed[i]);
          stage.drawSwitch3D(bx, botY + 18, 0, state.closed[i], state.closed[i] ? 'مغلق' : 'مفتوح');
        }

        stage.drawLCD3D(0, botY - 12, 0, fmt(res.iTotal, 2) + ' A', 'أميتر التيار', '#10b981');
      } else {
        // 3D Parallel Circuit Bench
        var railTop = 76, railBot = -76, pL = -210;
        var branchXs = res.n === 2 ? [-20, 145] : [-65, 55, 175];
        var pR = branchXs[branchXs.length - 1];

        stage.drawWire3D([[pL, railBot, 16], [pL, railTop, 16], [pR, railTop, 16]], res.iTotal > 0.001 ? '#38bdf8' : '#64748b', 4.6, state.phase, 42, '#fde047', res.iTotal > 0.001);
        stage.drawWire3D([[pR, railBot, 16], [pL, railBot, 16]], res.iTotal > 0.001 ? '#0ea5e9' : '#64748b', 4.2, state.phase, 42, '#38bdf8', res.iTotal > 0.001);

        for (var j = 0; j < res.n; j++) {
          var x = branchXs[j];
          var closed = state.closed[j];
          stage.drawWire3D([[x, railTop, 16], [x, railBot, 16]], closed ? '#38bdf8' : '#475569', 3.6, state.phase * (0.45 + res.iBranch[j] / (res.iTotal || 1)), 36, '#00e5ff', closed && res.iBranch[j] > 0.001);
          stage.drawBulb3D(x, 12, 0, res.pBranch[j], 'R' + (j + 1) + ' (' + state.r[j] + 'Ω)', fmt(res.vBranch[j], 1) + 'V | ' + fmt(res.iBranch[j], 2) + 'A', closed);
          stage.drawSwitch3D(x, -48, 0, closed, closed ? 'مغلق' : 'مفتوح');
        }

        stage.drawBattery3D(pL, 0, 0, state.voltage);
        stage.drawLCD3D(-138, railTop - 4, 0, fmt(res.iTotal, 2) + ' A', 'التيار الكلي', '#10b981');
      }

      stage.drawHintBadge();
    }

    function syncPanels() {
      checkMission();
      updatePanels(computePhysics());
    }

    modeBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        L3.SoundFX.click();
        modeBtns.forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        state.mode = btn.getAttribute('data-lab1-mode') || 'series';
        syncPanels();
      });
    });

    countBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        L3.SoundFX.click();
        countBtns.forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        state.count = parseInt(btn.getAttribute('data-lab1-count'), 10) || 3;
        syncPanels();
      });
    });

    if (vSlider) vSlider.addEventListener('input', function () { state.voltage = parseFloat(vSlider.value) || 12; syncPanels(); });
    rSliders.forEach(function (sl, idx) {
      if (sl) sl.addEventListener('input', function () { state.r[idx] = parseFloat(sl.value) || 10; syncPanels(); });
    });
    swBtns.forEach(function (btn, idx) {
      if (btn) btn.addEventListener('click', function () {
        state.closed[idx] = !state.closed[idx];
        L3.SoundFX.click();
        syncPanels();
      });
    });

    var last = 0;
    function loop(ts) {
      var dt = last ? Math.min(0.05, (ts - last) / 1000) : 0.016;
      last = ts;
      stage.tickCamera(dt);
      var res = computePhysics();
      if (res.iTotal > 0.001) {
        state.phase += Math.min(240, 26 + res.iTotal * 46) * dt;
        state.wheelAngle += Math.min(10, 0.9 + res.iTotal * 2.2) * dt;
      }
      draw3DScene(res);
      window.requestAnimationFrame(loop);
    }

    syncPanels();
    window.requestAnimationFrame(loop);
  }

  // =========================================================
  // المختبر 2: مجزئ الجهد 3D + شارع الإمارات الذكي (LDR)
  // =========================================================
  function initLab2() {
    var canvas = document.getElementById('lab2-canvas');
    if (!canvas || !window.PhysicsApp.Lab3D) return;

    var L3 = window.PhysicsApp.Lab3D;
    var stage = L3.create3DStage(canvas, {
      width: 720, height: 380,
      yaw: -0.24, pitch: 0.44,
      dist: 560, fov: 760, centerY: 0.56
    });
    L3.bindCameraButtons(stage, 'lab2');
    var ctx = stage.ctx;

    var vSlider = document.getElementById('lab2-v');
    var r1Slider = document.getElementById('lab2-r1');
    var r2Slider = document.getElementById('lab2-r2');
    var ldrToggle = document.getElementById('lab2-ldr-toggle');
    var lightSliderWrap = document.getElementById('lab2-light-wrap');
    var lightSlider = document.getElementById('lab2-light');
    var vVal = document.getElementById('lab2-v-val');
    var r1Val = document.getElementById('lab2-r1-val');
    var r2Val = document.getElementById('lab2-r2-val');
    var lightVal = document.getElementById('lab2-light-val');
    var readouts = document.getElementById('lab2-readouts');
    var formula = document.getElementById('lab2-formula');
    var missionEl = document.getElementById('lab2-mission');

    var ldrMode = false;
    var missionDone = false;
    var phase = 0;

    function getState() {
      var V = parseFloat(vSlider.value) || 9;
      var R1 = parseFloat(r1Slider.value) || 400;
      var R2 = parseFloat(r2Slider.value) || 500;
      var luxPct = parseFloat(lightSlider.value) || 50;
      if (ldrMode) R2 = Math.round(1000 - luxPct * 9.5);
      var I = V / (R1 + R2);
      var V1 = I * R1;
      var V2 = V * (R2 / (R1 + R2));
      var lampOn = ldrMode ? (V2 >= V * 0.5) : (V2 >= V * 0.55);
      return { V: V, R1: R1, R2: R2, I: I, V1: V1, V2: V2, luxPct: luxPct, lampOn: lampOn };
    }

    function updatePanels() {
      var s = getState();
      if (ldrMode) {
        r2Slider.value = String(Math.min(1000, Math.max(50, s.R2)));
        if (lightVal) lightVal.textContent = s.luxPct + '% (' + (s.luxPct < 35 ? 'ليل — تضيء!' : 'نهار — مطفأة') + ')';
        if (!missionDone && s.lampOn && s.luxPct < 35) {
          missionDone = true;
          L3.SoundFX.success();
          if (missionEl) {
            missionEl.classList.add('done');
            missionEl.innerHTML = '🏆 <strong>أحسنت! أتممت المهمة:</strong> ارتفعت مقاومة LDR في الظلام فزاد $\\Delta V_2$ وأضاءت إنارة الشارع الذكية تلقائياً!';
            if (window.PhysicsApp.renderMathInElementSafe) window.PhysicsApp.renderMathInElementSafe(missionEl);
          }
        }
      }
      if (vVal) vVal.textContent = s.V.toFixed(1) + ' V';
      if (r1Val) r1Val.textContent = s.R1 + ' Ω';
      if (r2Val) r2Val.textContent = s.R2 + ' Ω';

      if (readouts) {
        readouts.innerHTML = '' +
          '<div class="readout-box"><span class="r-label">التيار I</span><span class="r-val">' + (s.I * 1000).toFixed(1) + ' mA</span></div>' +
          '<div class="readout-box"><span class="r-label">ΔV₁</span><span class="r-val">' + s.V1.toFixed(2) + ' V</span></div>' +
          '<div class="readout-box cyan"><span class="r-label">ΔV₂ (المخرج)</span><span class="r-val">' + s.V2.toFixed(2) + ' V</span></div>' +
          '<div class="readout-box ' + (s.lampOn ? 'emerald' : '') + '"><span class="r-label">إنارة الشارع 3D</span><span class="r-val" style="font-size:0.86rem">' + (s.lampOn ? 'مضاءة' : 'مطفأة') + '</span></div>';
      }
      if (formula && window.PhysicsApp.renderTex) {
        formula.innerHTML = window.PhysicsApp.renderTex('\\Delta V_2 = ' + s.V.toFixed(1) + ' \\cdot \\frac{' + s.R2 + '}{' + s.R1 + ' + ' + s.R2 + '} = ' + s.V2.toFixed(2) + '\\text{ V}', true);
      }
    }

    function draw3DScene(s) {
      // Dynamic sky color based on luxPct (when LDR active)
      var dayF = ldrMode ? (s.luxPct / 100) : 0.15;
      var skyTop = dayF > 0.55 ? '#0c4a6e' : (dayF > 0.3 ? '#3b2e5a' : '#050b18');
      var skyBot = dayF > 0.55 ? '#1e3a5f' : (dayF > 0.3 ? '#1e293b' : '#091124');
      stage.clearBackdrop(skyTop, skyBot, dayF > 0.5 ? 'rgba(253, 224, 71, 0.22)' : 'rgba(0, 229, 255, 0.14)');

      // Stars at night / Sun in day
      if (dayF < 0.45) {
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        for (var st = 0; st < 20; st++) {
          var sx = ((st * 173) % 690) + 15;
          var sy = ((st * 79) % 100) + 14;
          ctx.beginPath(); ctx.arc(sx, sy, (st % 3 === 0 ? 1.8 : 1.1), 0, Math.PI * 2); ctx.fill();
        }
      } else {
        ctx.save();
        var sunY = 42 + (1 - dayF) * 58;
        var sg = ctx.createRadialGradient(640, sunY, 6, 640, sunY, 44);
        sg.addColorStop(0, '#fef08a');
        sg.addColorStop(0.5, 'rgba(251,191,36,0.45)');
        sg.addColorStop(1, 'rgba(251,191,36,0)');
        ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(640, sunY, 44, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // Main 3D Platform
      stage.drawWorkbench(265, 130, 18, { top: '#0e1d36', side: '#071122' });

      // Asphalt Road strip on the right side for Smart Streetlight
      stage.drawBox3D(152, 0, 0.4, 180, 220, 4, '#1e293b', 'rgba(148,163,184,0.25)');
      // Road dashed markings
      for (var dy = -80; dy <= 80; dy += 40) {
        stage.drawBox3D(152, dy, 4.6, 8, 22, 0.8, '#e2e8f0');
      }

      // 3D Circuit Side (Left)
      var cLoop = [[-205, -60, 16], [-205, 65, 16], [-45, 65, 16], [-45, -60, 16], [-205, -60, 16]];
      stage.drawWire3D(cLoop, '#38bdf8', 3.8, phase, 42, '#fde047', true);
      stage.drawBattery3D(-205, 0, 0, s.V.toFixed(1));
      stage.drawResistor3D(-115, 65, 0, 'R1', s.R1 + 'Ω', '#d6b98c', 0);
      stage.drawResistor3D(-45, 0, 0, ldrMode ? 'LDR' : 'R2', s.R2 + 'Ω', ldrMode ? '#10b981' : '#38bdf8', s.lampOn ? 0.1 : 0);
      stage.drawLCD3D(-122, -62, 0, s.V2.toFixed(2) + ' V', 'مخرج ΔV₂', '#00e5ff');

      // Signal wire from Voltage Divider to Streetlight controller
      stage.drawWire3D([[-45, -30, 16], [62, -30, 16], [100, -10, 16]], s.lampOn ? '#10b981' : '#64748b', 3.2, phase * 0.7, 36, '#34d399', s.lampOn);

      // 3D Smart UAE Streetlamp
      stage.drawBox3D(98, 25, 4, 24, 24, 14, '#334155', '#d4a853');
      stage.drawCylinder3D(98, 25, 18, 5.5, 132, '#94a3b8', '#f2d28b');
      // Curved lamp arm
      stage.drawWire3D([[98, 25, 146], [126, 25, 152], [150, 25, 146]], '#cbd5e1', 5, 0, 40, '#fff', false);
      stage.drawBox3D(150, 25, 141, 28, 16, 8, '#0f172a', s.lampOn ? '#fde047' : '#64748b');

      if (s.lampOn) {
        var lampP = stage.project(150, 25, 140);
        var roadL = stage.project(92, 25, 5);
        var roadR = stage.project(212, 25, 5);
        var roadC = stage.project(152, 25, 5);
        // Volumetric light cone
        ctx.save();
        var cg = ctx.createLinearGradient(lampP.x, lampP.y, roadC.x, roadC.y);
        cg.addColorStop(0, 'rgba(254, 240, 138, 0.52)');
        cg.addColorStop(1, 'rgba(253, 224, 71, 0.06)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.moveTo(lampP.x - 10, lampP.y);
        ctx.lineTo(lampP.x + 10, lampP.y);
        ctx.lineTo(roadR.x, roadR.y);
        ctx.lineTo(roadL.x, roadL.y);
        ctx.closePath();
        ctx.fill();
        // Ground light pool on road
        var rg = ctx.createRadialGradient(roadC.x, roadC.y, 4, roadC.x, roadC.y, 58);
        rg.addColorStop(0, 'rgba(253, 224, 71, 0.45)');
        rg.addColorStop(1, 'rgba(253, 224, 71, 0)');
        ctx.fillStyle = rg;
        ctx.beginPath(); ctx.ellipse(roadC.x, roadC.y, 58, 24, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // Floating mini ΔV₂ vs R₂ curve overlay (top-right corner)
      var gx = stage.width - 178, gy = 14, gw = 164, gh = 78;
      ctx.save();
      ctx.fillStyle = 'rgba(7, 13, 26, 0.82)';
      ctx.strokeStyle = 'rgba(0, 229, 255, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.fillRect(gx, gy, gw, gh);
      ctx.strokeRect(gx, gy, gw, gh);
      ctx.fillStyle = '#f2d28b'; ctx.font = 'bold 9.5px Cairo, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('منحنى ΔV₂ مع R₂', gx + gw / 2, gy + 13);
      ctx.strokeStyle = '#00e5ff'; ctx.lineWidth = 2;
      ctx.beginPath();
      for (var rx = 50; rx <= 1000; rx += 25) {
        var vy = s.V * (rx / (s.R1 + rx));
        var px = gx + 10 + ((rx - 50) / 950) * (gw - 20);
        var py = gy + gh - 10 - (vy / s.V) * (gh - 30);
        if (rx === 50) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      var cxDot = gx + 10 + ((Math.min(1000, Math.max(50, s.R2)) - 50) / 950) * (gw - 20);
      var cyDot = gy + gh - 10 - (s.V2 / s.V) * (gh - 30);
      ctx.fillStyle = '#fde047';
      ctx.beginPath(); ctx.arc(cxDot, cyDot, 4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      stage.drawHintBadge('🖱️ اسحب لتدوير مشهد الشارع الذكي 3D');
    }

    if (vSlider) vSlider.addEventListener('input', updatePanels);
    if (r1Slider) r1Slider.addEventListener('input', updatePanels);
    if (r2Slider) r2Slider.addEventListener('input', function () {
      if (ldrMode) {
        ldrMode = false;
        if (ldrToggle) ldrToggle.classList.remove('active');
        if (lightSliderWrap) lightSliderWrap.classList.add('hidden');
      }
      updatePanels();
    });
    if (lightSlider) lightSlider.addEventListener('input', updatePanels);
    if (ldrToggle) ldrToggle.addEventListener('click', function () {
      L3.SoundFX.click();
      ldrMode = !ldrMode;
      ldrToggle.classList.toggle('active', ldrMode);
      if (lightSliderWrap) lightSliderWrap.classList.toggle('hidden', !ldrMode);
      updatePanels();
    });

    var last = 0;
    function loop(ts) {
      var dt = last ? Math.min(0.05, (ts - last) / 1000) : 0.016;
      last = ts;
      stage.tickCamera(dt);
      var s = getState();
      phase += (30 + s.I * 1800) * dt;
      draw3DScene(s);
      window.requestAnimationFrame(loop);
    }

    updatePanels();
    window.requestAnimationFrame(loop);
  }

  window.PhysicsApp.initCircuitsLabs = function () {
    initLab1();
    initLab2();
  };
})();
