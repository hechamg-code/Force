/* =========================================================
   مختبرات القسم الثاني ثلاثية الأبعاد (3D):
   3) لوحة الأمان والمنزل الذكي 3D (منصهر زجاجي / شريط ثنائي الفلز / قصر / GFCI)
   4أ) الدائرة المركبة وخفوت المصباح 3D (مجفف بمروحة دوّارة + 3 خطوات)
   4ب) الملتيميتر الرقمي 3D (أميتر / فولتميتر + شرارات الخطأ)
   ========================================================= */
(function () {
  'use strict';

  window.PhysicsApp = window.PhysicsApp || {};

  function fmt(n, d) {
    return isFinite(n) ? Number(n).toFixed(typeof d === 'number' ? d : 2) : '0';
  }

  // =========================================================
  // المختبر 3: الدائرة المنزلية وأجهزة الأمان 3D
  // =========================================================
  function initLab3() {
    var canvas = document.getElementById('lab3-canvas');
    if (!canvas || !window.PhysicsApp.Lab3D) return;
    var L3 = window.PhysicsApp.Lab3D;
    var stage = L3.create3DStage(canvas, {
      width: 720, height: 390,
      yaw: -0.22, pitch: 0.52,
      dist: 565, fov: 760, centerY: 0.57
    });
    L3.bindCameraButtons(stage, 'lab3');
    var ctx = stage.ctx;

    var appliances = [
      { id: 'tv', name: 'تلفزيون', watts: 240, on: true, icon: '📺', x: -30 },
      { id: 'iron', name: 'مكواة شعر', watts: 720, on: true, icon: '💨', x: 52 },
      { id: 'dryer', name: 'مجفف شعر', watts: 1440, on: false, icon: '🌀', x: 134 },
      { id: 'toaster', name: 'محمصة خبز', watts: 1080, on: false, icon: '🍞', x: 216 }
    ];

    var state = {
      voltage: 120,
      limit: 15,
      tripped: false,
      tripReason: '', // '' | 'overload' | 'short' | 'gfci'
      sawOverload120: false,
      missionDone: false,
      phase: 0,
      fanAngle: 0,
      sparkTimer: 0
    };

    var voltBtns = document.querySelectorAll('[data-lab3-v]');
    var fuseBtns = document.querySelectorAll('[data-lab3-fuse]');
    var appGrid = document.getElementById('lab3-appliances');
    var shortBtn = document.getElementById('lab3-short-btn');
    var gfciBtn = document.getElementById('lab3-gfci-btn');
    var resetBtn = document.getElementById('lab3-reset-btn');
    var alertBar = document.getElementById('lab3-alert');
    var readouts = document.getElementById('lab3-readouts');
    var formula = document.getElementById('lab3-formula');
    var missionEl = document.getElementById('lab3-mission');

    function calcTotalCurrent() {
      var sum = 0;
      appliances.forEach(function (ap) { if (ap.on) sum += ap.watts / state.voltage; });
      return sum;
    }

    function renderApplianceButtons() {
      if (!appGrid) return;
      appGrid.innerHTML = '';
      appliances.forEach(function (ap) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'appliance-btn' + (ap.on ? ' active' : '');
        btn.innerHTML = '<span class="app-name">' + ap.icon + ' ' + ap.name + ' (' + (ap.on ? 'يعمل' : 'مطفأ') + ')</span>' +
          '<span class="app-spec">' + ap.watts + ' W  |  I = ' + fmt(ap.watts / state.voltage, 2) + ' A</span>';
        btn.addEventListener('click', function () {
          L3.SoundFX.click();
          ap.on = !ap.on;
          if (state.tripReason === 'overload' && calcTotalCurrent() <= state.limit) {
            state.tripped = false; state.tripReason = '';
          }
          checkAndUpdate();
        });
        appGrid.appendChild(btn);
      });
    }

    function checkAndUpdate() {
      var totalI = calcTotalCurrent();
      if (!state.tripped && totalI > state.limit) {
        state.tripped = true;
        state.tripReason = 'overload';
        stage.spawnSparks(-120, 62, 34, 24, '#fbbf24');
        L3.SoundFX.fusePop();
        if (state.voltage === 120) state.sawOverload120 = true;
      }
      if (state.sawOverload120 && state.voltage === 230 && !state.tripped && !state.missionDone) {
        state.missionDone = true;
        L3.SoundFX.success();
        if (missionEl) {
          missionEl.classList.add('done');
          missionEl.innerHTML = '🏆 <strong>أتممت المهمة!</strong> انظر كيف انخفض التيار إلى النصف تقريباً على شبكة الإمارات 230 V وأصبح آمناً تماماً!';
        }
      }

      var heatPct = state.tripReason === 'short' ? 100 : Math.min(120, (totalI / state.limit) * 100);
      renderApplianceButtons();

      var totalW = appliances.reduce(function (acc, a) { return acc + (a.on ? a.watts : 0); }, 0);
      if (readouts) {
        readouts.innerHTML = '' +
          '<div class="readout-box"><span class="r-label">الجهد المقنن</span><span class="r-val">' + state.voltage + ' V</span></div>' +
          '<div class="readout-box cyan"><span class="r-label">مجموع التيار</span><span class="r-val">' + fmt(totalI, 2) + ' A</span></div>' +
          '<div class="readout-box ' + (state.tripped ? 'danger' : 'emerald') + '"><span class="r-label">حد القاطع</span><span class="r-val">' + state.limit + ' A</span></div>' +
          '<div class="readout-box"><span class="r-label">القدرة الكلية</span><span class="r-val">' + totalW + ' W</span></div>';
      }
      if (formula && window.PhysicsApp.renderTex) {
        var terms = appliances.filter(function (a) { return a.on; }).map(function (a) { return '\\frac{' + a.watts + '}{' + state.voltage + '}'; });
        formula.innerHTML = window.PhysicsApp.renderTex(terms.length ? 'I_{\\text{total}} = ' + terms.join(' + ') + ' = ' + fmt(totalI, 2) + '\\text{ A}' : 'I_{\\text{total}} = 0\\text{ A}', true);
      }
      if (alertBar) {
        if (!state.tripped) {
          alertBar.className = 'safety-alert-bar';
          alertBar.textContent = '✓ الدائرة تعمل بأمان: التيار الكلي (' + fmt(totalI, 2) + ' A) ضمن الحد المسموح (' + state.limit + ' A).';
        } else if (state.tripReason === 'overload') {
          alertBar.className = 'safety-alert-bar tripped';
          alertBar.textContent = '⚠️ حمل زائد! انصهر المنصهر / تقوّس الشريط ثنائي الفلز لأن التيار (' + fmt(totalI, 2) + ' A) تجاوز الحد (' + state.limit + ' A).';
        } else if (state.tripReason === 'short') {
          alertBar.className = 'safety-alert-bar tripped';
          alertBar.textContent = '⚡ دائرة قصر! انخفضت المقاومة فقفز التيار وفصل القاطع فوراً مع قوس برق لمنع الحريق.';
        } else if (state.tripReason === 'gfci') {
          alertBar.className = 'safety-alert-bar tripped';
          alertBar.textContent = '💧 عطل أرضي (تسرب ماء)! استشعر قاطع GFCI فرقاً > 5 mA وفصل الدائرة خلال أقل من 0.02 ثانية!';
        }
      }
    }

    function draw3DScene() {
      var totalI = calcTotalCurrent();
      var heatPct = state.tripReason === 'short' ? 100 : Math.min(100, (totalI / state.limit) * 100);
      var railColor = state.tripped ? '#64748b' : (heatPct > 80 ? '#ef4444' : '#38bdf8');

      stage.clearBackdrop(state.tripped ? '#1f0d16' : '#081428', '#030812', state.tripped ? 'rgba(239,68,68,0.18)' : 'rgba(16,185,129,0.14)');
      stage.drawWorkbench(268, 132, 18, { top: '#0f1c32', side: '#070f1f' });

      // Main Power Source Unit (Left)
      stage.drawBox3D(-220, 0, 0, 56, 76, 58, '#1e293b', '#d4a853');
      stage.drawLCD3D(-220, -24, 16, state.voltage + ' V', state.voltage === 230 ? 'الإمارات' : 'الكتاب', '#f2d28b');

      // Main Rails
      stage.drawWire3D([[-220, 38, 18], [-220, 68, 18], [-156, 68, 18]], railColor, 4.4, state.phase, 36, '#fde047', !state.tripped && totalI > 0.01);
      stage.drawWire3D([[-84, 68, 18], [216, 68, 18]], railColor, 4.4, state.phase, 36, '#fde047', !state.tripped && totalI > 0.01);
      stage.drawWire3D([[216, -68, 18], [-220, -68, 18], [-220, -38, 18]], state.tripped ? '#64748b' : '#0ea5e9', 4, state.phase, 36, '#38bdf8', !state.tripped && totalI > 0.01);

      // 3D Transparent Glass Fuse + Bimetallic Breaker Box
      stage.drawBox3D(-120, 68, 0, 74, 34, 44, state.tripped ? '#3f1515' : '#0f233a', state.tripped ? '#ef4444' : '#10b981');
      // Bimetallic strip / filament curving with heat
      var bend = (heatPct / 100) * 14;
      if (!state.tripped) {
        stage.drawWire3D([[-148, 68, 24], [-120, 68, 24 + bend], [-92, 68, 24]], heatPct > 80 ? '#f97316' : '#34d399', 4.5, 0, 30, '#fff', false);
      } else {
        stage.drawWire3D([[-148, 68, 24], [-132, 68, 24]], '#ef4444', 4.5, 0, 30, '#fff', false);
        stage.drawWire3D([[-116, 68, 24], [-96, 68, 42]], '#ef4444', 4.5, 0, 30, '#fff', false);
      }
      var fl = stage.project(-120, 68, 56);
      ctx.fillStyle = state.tripped ? '#fca5a5' : '#34d399';
      ctx.font = 'bold 11px Cairo, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(state.tripReason === 'gfci' ? 'GFCI مفصول!' : ('منصهر/قاطع ' + state.limit + 'A'), fl.x, fl.y);

      // 4 Realistic 3D Appliances on Parallel Branches
      appliances.forEach(function (ap) {
        var on = ap.on && !state.tripped;
        var col = on ? '#10b981' : '#475569';
        stage.drawWire3D([[ap.x, 68, 18], [ap.x, -68, 18]], col, 3.2, state.phase * 0.8, 34, '#34d399', on);

        if (ap.id === 'tv') {
          stage.drawBox3D(ap.x, 0, 0, 56, 18, 46, '#0f172a', on ? '#38bdf8' : '#475569');
          var sp = stage.project(ap.x, -9.5, 24);
          ctx.fillStyle = on ? '#0284c7' : '#1e293b';
          ctx.fillRect(sp.x - 19 * sp.scale, sp.y - 12 * sp.scale, 38 * sp.scale, 24 * sp.scale);
        } else if (ap.id === 'iron') {
          stage.drawBox3D(ap.x, 0, 0, 40, 30, 26, on ? '#b45309' : '#334155', on ? '#fbbf24' : '#475569');
          stage.drawBox3D(ap.x, 0, 26, 26, 12, 14, '#1e293b');
        } else if (ap.id === 'dryer') {
          stage.drawCylinder3D(ap.x, 0, 0, 18, 40, on ? '#0f766e' : '#334155', '#34d399');
          // Spinning fan blades
          var fp = stage.project(ap.x, -19, 24);
          ctx.save();
          ctx.strokeStyle = on ? '#fef08a' : '#64748b'; ctx.lineWidth = 2.6;
          for (var fb = 0; fb < 3; fb++) {
            var fa = state.fanAngle + fb * (Math.PI * 2 / 3);
            ctx.beginPath(); ctx.moveTo(fp.x, fp.y); ctx.lineTo(fp.x + Math.cos(fa) * 11 * fp.scale, fp.y + Math.sin(fa) * 11 * fp.scale); ctx.stroke();
          }
          ctx.restore();
        } else {
          stage.drawBox3D(ap.x, 0, 0, 46, 28, 30, on ? '#991b1b' : '#334155', on ? '#fca5a5' : '#475569');
          if (on) stage.drawBox3D(ap.x, 0, 30, 34, 10, 8, '#f59e0b');
        }

        var lp = stage.project(ap.x, 0, 58);
        ctx.fillStyle = on ? '#f8fafc' : '#94a3b8';
        ctx.font = 'bold 10.5px Cairo, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(ap.name, lp.x, lp.y);
        ctx.fillStyle = on ? '#34d399' : '#64748b';
        ctx.font = 'bold 9.5px "JetBrains Mono", monospace';
        ctx.fillText(fmt(ap.watts / state.voltage, 1) + 'A', lp.x, lp.y + 13);
      });

      // Short Circuit 3D Lightning Arc & sparks
      if (state.tripReason === 'short') {
        stage.drawSparkArc3D([235, 68, 22], [235, -68, 22], '#fef08a');
        stage.drawSparkArc3D([235, 30, 26], [235, -30, 14], '#f97316');
      }

      // GFCI falling water drops
      if (state.tripReason === 'gfci') {
        var wy = ((Date.now() * 0.08) % 52);
        var wp = stage.project(235, 0, 62 - wy);
        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 22px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('💧', wp.x, wp.y);
      }

      stage.drawSparks();
      stage.drawHintBadge('🖱️ اسحب لتدوير لوحة الأمان 3D  |  حمل حراري: ' + Math.round(heatPct) + '%');
    }

    voltBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        L3.SoundFX.click();
        voltBtns.forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        state.voltage = parseInt(btn.getAttribute('data-lab3-v'), 10) || 120;
        state.tripped = false; state.tripReason = '';
        checkAndUpdate();
      });
    });

    fuseBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        L3.SoundFX.click();
        fuseBtns.forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        state.limit = parseInt(btn.getAttribute('data-lab3-fuse'), 10) || 15;
        state.tripped = false; state.tripReason = '';
        checkAndUpdate();
      });
    });

    if (shortBtn) shortBtn.addEventListener('click', function () {
      state.tripped = true; state.tripReason = 'short';
      stage.spawnSparks(235, 0, 24, 34, '#fde047');
      L3.SoundFX.shortZap();
      checkAndUpdate();
    });
    if (gfciBtn) gfciBtn.addEventListener('click', function () {
      state.tripped = true; state.tripReason = 'gfci';
      stage.spawnSparks(-120, 68, 30, 14, '#38bdf8');
      L3.SoundFX.gfciTrip();
      checkAndUpdate();
    });
    if (resetBtn) resetBtn.addEventListener('click', function () {
      L3.SoundFX.click();
      state.tripped = false; state.tripReason = '';
      if (calcTotalCurrent() > state.limit) { appliances[2].on = false; appliances[3].on = false; }
      checkAndUpdate();
    });

    var last = 0;
    function loop(ts) {
      var dt = last ? Math.min(0.05, (ts - last) / 1000) : 0.016;
      last = ts;
      stage.tickCamera(dt);
      var totalI = calcTotalCurrent();
      if (!state.tripped) {
        state.phase += (24 + totalI * 11) * dt;
        if (appliances[2].on) state.fanAngle += 10 * dt;
      }
      if (state.tripReason === 'short') {
        state.sparkTimer += dt;
        if (state.sparkTimer > 0.25) { state.sparkTimer = 0; stage.spawnSparks(235, 0, 24, 8, '#fde047'); }
      }
      draw3DScene();
      window.requestAnimationFrame(loop);
    }

    checkAndUpdate();
    window.requestAnimationFrame(loop);
  }

  // =========================================================
  // المختبر 4أ: الدائرة المركبة وخفوت المصباح 3D
  // =========================================================
  function initLab4Combo() {
    var canvas = document.getElementById('lab4a-canvas');
    if (!canvas || !window.PhysicsApp.Lab3D) return;
    var L3 = window.PhysicsApp.Lab3D;
    var stage = L3.create3DStage(canvas, {
      width: 720, height: 380,
      yaw: -0.25, pitch: 0.54,
      dist: 560, fov: 760, centerY: 0.56
    });
    L3.bindCameraButtons(stage, 'lab4a');
    var ctx = stage.ctx;

    var vSl = document.getElementById('lab4a-v');
    var rsSl = document.getElementById('lab4a-rs');
    var r1Sl = document.getElementById('lab4a-r1');
    var r2Sl = document.getElementById('lab4a-r2');
    var dryerToggle = document.getElementById('lab4a-dryer-toggle');
    var stepBtns = document.querySelectorAll('[data-lab4a-step]');
    var readouts = document.getElementById('lab4a-readouts');
    var formula = document.getElementById('lab4a-formula');

    var dryerOn = true, step = 1, phase = 0, fanAngle = 0;

    function getState() {
      var V = parseFloat(vSl.value) || 125;
      var Rs = parseFloat(rsSl.value) || 1.5;
      var R1 = parseFloat(r1Sl.value) || 125;
      var R2 = parseFloat(r2Sl.value) || 12;
      var Rp = dryerOn ? (R1 * R2) / (R1 + R2) : R1;
      var Req = Rs + Rp;
      var Itot = V / Req;
      var Vs = Itot * Rs;
      var Vp = V - Vs;
      var I1 = Vp / R1;
      var I2 = dryerOn ? Vp / R2 : 0;
      var P1 = I1 * Vp;
      var P1Off = Math.pow(V / (Rs + R1), 2) * R1;
      var dimPct = P1Off > 0 ? Math.round((P1 / P1Off) * 100) : 100;
      return { V: V, Rs: Rs, R1: R1, R2: R2, Rp: Rp, Req: Req, Itot: Itot, Vs: Vs, Vp: Vp, I1: I1, I2: I2, dimPct: dimPct };
    }

    function updatePanels() {
      var s = getState();
      document.getElementById('lab4a-v-val').textContent = s.V + ' V';
      document.getElementById('lab4a-rs-val').textContent = s.Rs.toFixed(2) + ' Ω';
      document.getElementById('lab4a-r1-val').textContent = s.R1 + ' Ω';
      document.getElementById('lab4a-r2-val').textContent = s.R2 + ' Ω';
      if (dryerToggle) {
        dryerToggle.className = 'toggle-chip ' + (dryerOn ? 'on' : 'off');
        dryerToggle.textContent = dryerOn ? '🌀 المجفف يعمل (لاحظ خفوت المصباح!)' : '🌀 المجفف مطفأ (سطوع المصباح كامل)';
      }
      if (readouts) {
        readouts.innerHTML = '' +
          '<div class="readout-box"><span class="r-label">Rₚ</span><span class="r-val">' + fmt(s.Rp, 2) + ' Ω</span></div>' +
          '<div class="readout-box"><span class="r-label">Rₑq</span><span class="r-val">' + fmt(s.Req, 2) + ' Ω</span></div>' +
          '<div class="readout-box cyan"><span class="r-label">التيار الكلي I</span><span class="r-val">' + fmt(s.Itot, 2) + ' A</span></div>' +
          '<div class="readout-box danger"><span class="r-label">ΔVₛ (السلك)</span><span class="r-val">' + fmt(s.Vs, 2) + ' V</span></div>' +
          '<div class="readout-box emerald"><span class="r-label">تيار المصباح I₁</span><span class="r-val">' + fmt(s.I1, 3) + ' A</span></div>' +
          '<div class="readout-box"><span class="r-label">سطوع المصباح</span><span class="r-val">' + s.dimPct + '%</span></div>';
      }
      if (formula && window.PhysicsApp.renderTex) {
        var tex = step === 1
          ? 'R_p = \\frac{' + s.R1 + ' \\times ' + s.R2 + '}{' + s.R1 + ' + ' + s.R2 + '} = ' + fmt(s.Rp, 2) + '\\ \\Omega'
          : (step === 2
            ? 'R_{\\text{eq}} = ' + s.Rs.toFixed(2) + ' + ' + fmt(s.Rp, 2) + ' = ' + fmt(s.Req, 2) + '\\ \\Omega'
            : 'I = \\frac{' + s.V + '}{' + fmt(s.Req, 2) + '} = ' + fmt(s.Itot, 2) + '\\text{ A}, \\quad \\Delta V_1 = ' + fmt(s.Vp, 2) + '\\text{ V}, \\quad I_1 = ' + fmt(s.I1, 3) + '\\text{ A}');
        formula.innerHTML = window.PhysicsApp.renderTex(tex, true);
      }
    }

    function draw3DScene(s) {
      stage.clearBackdrop('#071226', '#020611', 'rgba(212, 168, 83, 0.14)');
      stage.drawWorkbench(255, 130, 18);

      // Outer Loop
      stage.drawWire3D([[-200, -68, 16], [-200, 68, 16], [185, 68, 16], [185, -68, 16], [-200, -68, 16]], '#38bdf8', 4, phase, 40, '#fde047', true);
      stage.drawBattery3D(-200, 0, 0, s.V);

      if (step === 1) {
        // Heated series wire resistor Rs
        stage.drawResistor3D(-72, 68, 0, 'Rₛ', s.Rs.toFixed(1) + 'Ω | ' + fmt(s.Vs, 1) + 'V', '#ef4444', Math.min(1, s.Vs / 18));
        // Parallel branch 1: Glass Bulb (dims visibly when dryer runs!)
        stage.drawWire3D([[68, 68, 16], [68, -68, 16]], '#38bdf8', 3.4, phase * 0.5, 34, '#00e5ff', true);
        stage.drawBulb3D(68, 0, 0, (s.dimPct / 100) * 12, 'مصباح R₁', fmt(s.Vp, 1) + 'V | ' + s.dimPct + '%', true);
        // Parallel branch 2: 3D Hairdryer with spinning blades & hot air ribbons
        stage.drawCylinder3D(185, 0, 0, 22, 46, dryerOn ? '#0f766e' : '#334155', '#34d399');
        var fp = stage.project(185, -24, 28);
        ctx.save();
        ctx.strokeStyle = dryerOn ? '#fef08a' : '#64748b'; ctx.lineWidth = 3;
        for (var fb = 0; fb < 3; fb++) {
          var fa = fanAngle + fb * (Math.PI * 2 / 3);
          ctx.beginPath(); ctx.moveTo(fp.x, fp.y); ctx.lineTo(fp.x + Math.cos(fa) * 13 * fp.scale, fp.y + Math.sin(fa) * 13 * fp.scale); ctx.stroke();
        }
        ctx.fillStyle = dryerOn ? '#34d399' : '#fca5a5'; ctx.font = 'bold 10.5px Cairo, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(dryerOn ? ('مجفف R₂ (' + fmt(s.I2, 1) + 'A)') : 'مجفف (OFF)', fp.x, fp.y - 38);
        ctx.restore();
      } else if (step === 2) {
        stage.drawResistor3D(-68, 68, 0, 'Rₛ', s.Rs.toFixed(2) + 'Ω', '#ef4444', Math.min(1, s.Vs / 18));
        stage.drawResistor3D(185, 0, 0, 'Rₚ', fmt(s.Rp, 2) + 'Ω (مكافئ التوازي)', '#10b981', 0.15);
      } else {
        stage.drawResistor3D(185, 0, 0, 'Rₑq', fmt(s.Req, 2) + 'Ω', '#00e5ff', 0.2);
        stage.drawLCD3D(-40, -68, 0, fmt(s.Itot, 2) + ' A', 'التيار الكلي I', '#00e5ff');
      }

      stage.drawHintBadge('🖱️ اسحب لتدوير الدائرة المركبة 3D  |  الخطوة ' + step + ' من 3');
    }

    [vSl, rsSl, r1Sl, r2Sl].forEach(function (sl) { if (sl) sl.addEventListener('input', updatePanels); });
    if (dryerToggle) dryerToggle.addEventListener('click', function () { L3.SoundFX.click(); dryerOn = !dryerOn; updatePanels(); });
    stepBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        L3.SoundFX.click();
        stepBtns.forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        step = parseInt(btn.getAttribute('data-lab4a-step'), 10) || 1;
        updatePanels();
      });
    });

    var last = 0;
    function loop(ts) {
      var dt = last ? Math.min(0.05, (ts - last) / 1000) : 0.016;
      last = ts;
      stage.tickCamera(dt);
      var s = getState();
      phase += (24 + s.Itot * 12) * dt;
      if (dryerOn) fanAngle += 12 * dt;
      draw3DScene(s);
      window.requestAnimationFrame(loop);
    }

    updatePanels();
    window.requestAnimationFrame(loop);
  }

  // =========================================================
  // المختبر 4ب: الملتيميتر الرقمي 3D (الأميتر والفولتميتر)
  // =========================================================
  function initLab4Meters() {
    var meterSel = document.getElementById('lab4b-meter');
    var connSel = document.getElementById('lab4b-conn');
    var resSel = document.getElementById('lab4b-res');
    var outBox = document.getElementById('lab4b-output');
    var canvas = document.getElementById('lab4b-canvas');
    if (!meterSel || !connSel || !resSel || !outBox) return;

    var L3 = window.PhysicsApp.Lab3D;
    var stage = canvas && L3 ? L3.create3DStage(canvas, {
      width: 720, height: 360,
      yaw: -0.22, pitch: 0.50,
      dist: 540, fov: 760, centerY: 0.56
    }) : null;
    if (stage) L3.bindCameraButtons(stage, 'lab4b');

    var phase = 0, lastResult = { reading: '1.000 A', isDanger: false, isShort: false, meter: 'ammeter', conn: 'series', Rm: 0.01 };

    function populateResistanceOptions() {
      var isAmmeter = meterSel.value === 'ammeter';
      resSel.innerHTML = isAmmeter
        ? '<option value="0.01">أميتر قياسي: 0.01 Ω</option><option value="1">أميتر بمقاومة ملحوظة: 1.0 Ω</option>'
        : '<option value="10000">فولتميتر تعليمي: 10 kΩ</option><option value="10000000">فولتميتر قياسي: 10 MΩ</option>';
    }

    function evaluate() {
      var V = 20, R1 = 10, R2 = 10;
      var idealI = V / (R1 + R2), idealV2 = 10;
      var meter = meterSel.value, conn = connSel.value, Rm = parseFloat(resSel.value) || 0.01;
      var statusClass = 'emerald', title = '', detail = '', readingStr = '', idealStr = '', errStr = '';
      var isShort = false;

      if (meter === 'ammeter' && conn === 'series') {
        var req = R1 + R2 + Rm, measI = V / req, err = Math.abs((idealI - measI) / idealI) * 100;
        statusClass = err < 1 ? 'emerald' : 'gold';
        title = '✓ توصيل صحيح: الأميتر على التوالي';
        idealStr = fmt(idealI, 4) + ' A'; readingStr = fmt(measI, 4) + ' A'; errStr = fmt(err, 2) + '%';
        detail = 'المقاومة الكلية أصبحت ' + fmt(req, 2) + ' Ω — دقة ممتازة!';
        lastResult = { reading: fmt(measI, 3) + ' A', isDanger: false, isShort: false, meter: meter, conn: conn, Rm: Rm };
      } else if (meter === 'ammeter' && conn === 'parallel') {
        statusClass = 'danger'; isShort = true;
        title = '⛔ توصيل خطر! الأميتر على التوازي يُنشئ دائرة قصر';
        idealStr = fmt(idealI, 2) + ' A';
        var iShort = V / (R1 + (R2 * Rm) / (R2 + Rm));
        readingStr = fmt(iShort, 2) + ' A (تيار مدمّر)'; errStr = 'خطأ جسيم!';
        detail = 'بسبب مقاومته الصغيرة جداً (' + Rm + ' Ω)، ينشأ مسار قصر قد يحرق الجهاز!';
        lastResult = { reading: 'SHORT!', isDanger: true, isShort: true, meter: meter, conn: conn, Rm: Rm };
        if (stage) { stage.spawnSparks(85, -5, 24, 28, '#fde047'); L3.SoundFX.shortZap(); }
      } else if (meter === 'voltmeter' && conn === 'parallel') {
        var r2v = (R2 * Rm) / (R2 + Rm), measV2 = V * (r2v / (R1 + r2v));
        var vErr = Math.abs((idealV2 - measV2) / idealV2) * 100;
        statusClass = vErr < 0.5 ? 'emerald' : 'gold';
        title = '✓ توصيل صحيح: الفولتميتر على التوازي مع R₂';
        idealStr = fmt(idealV2, 4) + ' V'; readingStr = fmt(measV2, 4) + ' V'; errStr = fmt(vErr, 4) + '%';
        detail = 'مقاومته العالية تمنع تسرب التيار وتحفظ دقة قياس الجهد.';
        lastResult = { reading: fmt(measV2, 3) + ' V', isDanger: false, isShort: false, meter: meter, conn: conn, Rm: Rm };
      } else {
        var measVS = V * (Rm / (R1 + R2 + Rm));
        statusClass = 'danger';
        title = '⚠️ توصيل غير صحيح: الفولتميتر على التوالي يقطع التيار';
        idealStr = '1.000 A'; readingStr = fmt(measVS, 2) + ' V (التيار ≈ ' + fmt((V / (R1 + R2 + Rm)) * 1000, 3) + ' mA)';
        errStr = 'تعطل الدائرة!';
        detail = 'مقاومة الفولتميتر العالية تمنع مرور التيار في بقية المقاومات.';
        lastResult = { reading: '0.002 A', isDanger: true, isShort: false, meter: meter, conn: conn, Rm: Rm };
      }

      outBox.innerHTML =
        '<div class="callout ' + statusClass + '" style="margin-top:0.35rem">' +
        '<h4>' + title + '</h4><p style="margin:0.25rem 0 0;font-size:0.86rem">' + detail + '</p></div>' +
        '<div class="readout-grid">' +
        '<div class="readout-box"><span class="r-label">النظرية</span><span class="r-val" style="font-size:0.85rem">' + idealStr + '</span></div>' +
        '<div class="readout-box cyan"><span class="r-label">الفعلية</span><span class="r-val" style="font-size:0.85rem">' + readingStr + '</span></div>' +
        '<div class="readout-box ' + (statusClass === 'danger' ? 'danger' : 'emerald') + '"><span class="r-label">الخطأ</span><span class="r-val" style="font-size:0.85rem">' + errStr + '</span></div></div>';
    }

    function draw3DScene() {
      if (!stage) return;
      var ctx = stage.ctx;
      stage.clearBackdrop(lastResult.isShort ? '#220a0f' : '#071226', '#020611', lastResult.isShort ? 'rgba(239,68,68,0.22)' : 'rgba(0,229,255,0.14)');
      stage.drawWorkbench(255, 125, 18);

      // Reference Circuit (Left side)
      var wireOk = !(lastResult.meter === 'voltmeter' && lastResult.conn === 'series');
      stage.drawWire3D([[-210, -58, 16], [-210, 58, 16], [25, 58, 16], [25, -58, 16], [-210, -58, 16]], wireOk ? '#38bdf8' : '#64748b', 4, phase, 38, '#fde047', wireOk);
      stage.drawBattery3D(-210, 0, 0, '20');
      stage.drawResistor3D(-92, 58, 0, 'R₁', '10 Ω', '#d6b98c', 0);
      stage.drawResistor3D(-92, -58, 0, 'R₂', '10 Ω', '#d6b98c', 0);

      // 3D Yellow Digital Multimeter Body (Right side)
      stage.drawBox3D(165, 0, 0, 96, 130, 34, '#eab308', '#fef08a');
      stage.drawLCD3D(165, 22, 34, lastResult.reading, lastResult.meter === 'ammeter' ? 'أميتر (A)' : 'فولتميتر (V)', lastResult.isDanger ? '#ef4444' : '#34d399');

      // Rotary Dial
      stage.drawCylinder3D(165, -28, 34, 22, 8, '#1e293b', '#94a3b8');
      var dialP = stage.project(165, -28, 43);
      var dialA = lastResult.meter === 'ammeter' ? -0.6 : 0.6;
      ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(dialP.x, dialP.y); ctx.lineTo(dialP.x + Math.cos(dialA) * 14 * dialP.scale, dialP.y + Math.sin(dialA) * 14 * dialP.scale); ctx.stroke();

      // Animated Red/Black 3D Probe Leads
      var redEnd = lastResult.conn === 'series' ? [25, 20, 16] : [-55, -58, 16];
      var blkEnd = lastResult.conn === 'series' ? [25, -20, 16] : [-128, -58, 16];
      stage.drawWire3D([[142, -52, 22], [90, -25, 52], redEnd], '#ef4444', 3.4, 0, 30, '#fff', false);
      stage.drawWire3D([[188, -52, 22], [110, -72, 48], blkEnd], '#94a3b8', 3.4, 0, 30, '#fff', false);

      if (lastResult.isShort) {
        stage.drawSparkArc3D(redEnd, blkEnd, '#fef08a');
      }
      stage.drawSparks();
      stage.drawHintBadge('🖱️ اسحب لتدوير جهاز الملتيميتر الرقمي 3D');
    }

    meterSel.addEventListener('change', function () { L3.SoundFX.click(); populateResistanceOptions(); evaluate(); });
    connSel.addEventListener('change', function () { L3.SoundFX.click(); evaluate(); });
    resSel.addEventListener('change', function () { L3.SoundFX.click(); evaluate(); });

    populateResistanceOptions();
    evaluate();

    if (stage) {
      var last = 0;
      function loop(ts) {
        var dt = last ? Math.min(0.05, (ts - last) / 1000) : 0.016;
        last = ts;
        stage.tickCamera(dt);
        if (lastResult.meter === 'ammeter' && lastResult.conn === 'series') phase += 48 * dt;
        else if (lastResult.meter === 'voltmeter' && lastResult.conn === 'parallel') phase += 48 * dt;
        if (lastResult.isShort && Math.random() < 0.08) stage.spawnSparks(-92, -58, 22, 6, '#fde047');
        draw3DScene();
        window.requestAnimationFrame(loop);
      }
      window.requestAnimationFrame(loop);
    }
  }

  window.PhysicsApp.initApplicationsLabs = function () {
    initLab3();
    initLab4Combo();
    initLab4Meters();
  };
})();
