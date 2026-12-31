/* =========================================================
   المختبر الافتراضي لبناء الدوائر الكهربائية وإجراء التجارب
   Exact DC Modified Nodal Analysis (MNA) Solver + Workbench + Data Table + Grapher
   مدرسة المعارف حلقة ثالثة بنين | الصف الثاني عشر عام - الإمارات
   ========================================================= */
(function () {
  'use strict';

  window.PhysicsApp = window.PhysicsApp || {};

  // Logical dimensions (work reliably even when section starts display:none)
  var WB_W = 900;
  var WB_H = 520;
  var GRID = 40;
  var MIN_X = 60;
  var MAX_X = 860;
  var MIN_Y = 60;
  var MAX_Y = 460;
  var RIGID_LEN = 120; // 3 * GRID

  var GR_W = 680;
  var GR_H = 400;

  var STORAGE_ROWS_KEY = 'maarif_phy12_vlab_rows_v1';
  var STORAGE_CIRCUIT_KEY = 'maarif_phy12_vlab_circuit_v1';

  // Standard resistor color code palette (0..9)
  var BAND_COLORS = [
    '#111827', // 0 Black
    '#7c2d12', // 1 Brown
    '#dc2626', // 2 Red
    '#ea580c', // 3 Orange
    '#eab308', // 4 Yellow
    '#16a34a', // 5 Green
    '#2563eb', // 6 Blue
    '#7c3aed', // 7 Violet
    '#6b7280', // 8 Grey
    '#f8fafc'  // 9 White
  ];

  // Experiment guides (Arabic)
  var EXPERIMENTS = {
    free: {
      title: 'وضع البناء الحر (ابنِ دائرتك بنفسك)',
      goal: 'صمّم أي دائرة توالي أو توازي أو مركبة، غيّر قيم البطاريات والمقاومات والمصابيح، وأضف الأميتر والفولتميتر لرصد النتائج ورسم الخطوط البيانية.',
      steps: [
        'أضف البطارية والمقاومات أو المصابيح من شريط الأدوات.',
        'اسحب من الدوائر الطرفية للعناصر لمدّ الأسلاك (أو فعّل «وضع مدّ الأسلاك» للنقرتين).',
        'اضبط القيم من لوحة الخصائص، ورصد القراءات في الجدول لرسم الخط البياني.'
      ],
      defaultX: 'I',
      defaultY: 'V'
    },
    ohm: {
      title: 'تجربة 1: تحقيق قانون أوم (ΔV مقابل I)',
      goal: 'ثبّت مقاومة واحدة (مثل 10 Ω)، وصِل الأميتر على التوالي والفولتميتر على التوازي، ثم غيّر جهد البطارية 5 مرات ورصد القراءات لتحسب الميل (المقاومة).',
      steps: [
        'ابنِ حلقة مغلقة من: بطارية + أميتر + مقاوم + أسلاك، ثم صِل الفولتميتر على التوازي مع المقاوم.',
        'غيّر جهد البطارية (مثلاً: 4, 8, 12, 16, 20 V) واضغط «رصد القراءة الحالية» عند كل جهد.',
        'راقب الرسم البياني (ΔV مقابل I): يجب أن يعطي خطاً مستقيماً ميله يساوي قيمة المقاومة!'
      ],
      defaultX: 'I',
      defaultY: 'V'
    },
    series: {
      title: 'تجربة 2: استقصاء دوائر التوالي (Req مقابل N)',
      goal: 'تحقق من ثبات التيار وتوزيع فرق الجهد (∑ΔV = ΔV_source) وازدياد المقاومة المكافئة عند إضافة مقاومات على التوالي.',
      steps: [
        'ابدأ بمقاوم واحد (أو مقاومتين) على التوالي مع البطارية والأميتر وسجّل القراءة.',
        'استخدم الفولتميتر أو المجسّين الحرّين لقياس ΔV عبر كل مقاوم وقارن المجموع بجهد البطارية.',
        'أضف مقاوماً ثالثاً وسجّل Req مقابل عدد المقاومات N.'
      ],
      defaultX: 'N',
      defaultY: 'Req'
    },
    parallel: {
      title: 'تجربة 3: استقصاء دوائر التوازي (I مقابل 1/R)',
      goal: 'تحقق من ثبات فرق الجهد عبر الفروع المتوازية وتوزّع التيار (قاعدة الوصلة لكيرشوف: ∑I_branch = I_total).',
      steps: [
        'وصّل مقاومتين أو مصباحين على التوازي مع البطارية وضع أميتراً في الخط الرئيسي وأميتراً في كل فرع.',
        'قارن مجموع قراءات أميترات الفروع بقراءة الأميتر الرئيسي.',
        'غيّر قيمة المقاومة ورصد العلاقة بين التيار I ومقلوب المقاومة 1/R.'
      ],
      defaultX: 'invR',
      defaultY: 'I'
    },
    combo: {
      title: 'تجربة 4: الدائرة المركبة وسطوع المصابيح',
      goal: 'استكشف أثر المقاومة الموصولة على التوالي (مثل مقاومة الأسلاك) على هبوط الجهد وسطوع المصابيح الموصولة على التوازي.',
      steps: [
        'اضبط مقاومة على التوالي مع فرعين متوازيين يحويان مصباحين (أو افتح/أغلق مفتاح أحد المصباحين).',
        'قارن سطوع المصباحين وقدرتهما (P) وفرق الجهد عبرهما قبل وبعد إغلاق المفتاح.',
        'استخدم مجسّي الفولتميتر الحرّين لقياس هبوط الجهد عبر المقاوم المتوالي والمصابيح.'
      ],
      defaultX: 'I',
      defaultY: 'P'
    }
  };

  var AXIS_META = {
    I: { label: 'شدة التيار I', unit: 'A', short: 'I (A)', tex: 'I' },
    V: { label: 'فرق الجهد ΔV', unit: 'V', short: 'ΔV (V)', tex: '\\Delta V' },
    R: { label: 'المقاومة R', unit: 'Ω', short: 'R (Ω)', tex: 'R' },
    invR: { label: 'مقلوب المقاومة 1/R', unit: 'Ω⁻¹', short: '1/R (Ω⁻¹)', tex: '\\frac{1}{R}' },
    Req: { label: 'المقاومة المكافئة Req', unit: 'Ω', short: 'Req (Ω)', tex: 'R_{\\text{eq}}' },
    P: { label: 'القدرة الكهربائية P', unit: 'W', short: 'P (W)', tex: 'P' },
    N: { label: 'عدد العناصر N', unit: 'عنصر', short: 'N', tex: 'N' }
  };

  function isLightTheme() {
    return document.documentElement.getAttribute('data-theme') === 'light';
  }

  function snap(val, minVal, maxVal) {
    var snapped = Math.round((val - 20) / GRID) * GRID + 20;
    if (typeof minVal === 'number') snapped = Math.max(minVal, snapped);
    if (typeof maxVal === 'number') snapped = Math.min(maxVal, snapped);
    return snapped;
  }

  function snapCoordX(val) {
    return snap(val, MIN_X, MAX_X);
  }

  function snapCoordY(val) {
    return snap(val, MIN_Y, MAX_Y);
  }

  function nodeKey(x, y) {
    return Math.round(x) + ',' + Math.round(y);
  }

  function parseNodeKey(k) {
    var parts = k.split(',');
    return { x: Number(parts[0]), y: Number(parts[1]) };
  }

  function fmt(num, digits) {
    var d = typeof digits === 'number' ? digits : 2;
    if (typeof num !== 'number' || !isFinite(num)) return '—';
    var abs = Math.abs(num);
    if (abs > 0 && abs < Math.pow(10, -d)) {
      return num.toExponential(1);
    }
    return num.toFixed(d);
  }

  function fmtShort(num, digits) {
    var s = fmt(num, digits);
    if (s === '—' || s.indexOf('e') !== -1) return s;
    return s.replace(/(\.\d*?[1-9])0+$/, '$1').replace(/\.0+$/, '');
  }

  function distToSegment(px, py, x1, y1, x2, y2) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var lenSq = dx * dx + dy * dy;
    if (lenSq < 1e-6) return Math.hypot(px - x1, py - y1);
    var t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  function getResistorBands(resistance) {
    var r = Math.max(1, Number(resistance) || 10);
    var exp = Math.floor(Math.log10(r));
    var sig = Math.round(r / Math.pow(10, exp - 1));
    if (sig >= 100) { sig = 10; exp += 1; }
    var d1 = Math.floor(sig / 10);
    var d2 = sig % 10;
    var mult = exp - 1;
    var multCol = mult >= 0 && mult <= 9 ? BAND_COLORS[mult] : (mult === -1 ? '#d4a853' : '#94a3b8');
    return [
      BAND_COLORS[Math.max(0, Math.min(9, d1))],
      BAND_COLORS[Math.max(0, Math.min(9, d2))],
      multCol,
      '#d4a853' // tolerance gold
    ];
  }

  function playClick() {
    if (window.PhysicsApp.Lab3D && window.PhysicsApp.Lab3D.SoundFX) {
      window.PhysicsApp.Lab3D.SoundFX.click();
    }
  }

  function playFusePop() {
    if (window.PhysicsApp.Lab3D && window.PhysicsApp.Lab3D.SoundFX) {
      window.PhysicsApp.Lab3D.SoundFX.fusePop();
    }
  }

  function playShortZap() {
    if (window.PhysicsApp.Lab3D && window.PhysicsApp.Lab3D.SoundFX) {
      window.PhysicsApp.Lab3D.SoundFX.shortZap();
    }
  }

  function toast(msg) {
    if (window.PhysicsApp.showToast) window.PhysicsApp.showToast(msg);
  }

  // =========================================================
  // Gaussian Elimination with Partial Pivoting
  // =========================================================
  function solveLinearSystem(A, b) {
    var n = b.length;
    if (n === 0) return [];
    var M = new Array(n);
    for (var i = 0; i < n; i++) {
      M[i] = A[i].slice();
      M[i].push(b[i]);
    }

    for (var col = 0; col < n; col++) {
      var pivotRow = col;
      var maxAbs = Math.abs(M[col][col]);
      for (var r = col + 1; r < n; r++) {
        var val = Math.abs(M[r][col]);
        if (val > maxAbs) {
          maxAbs = val;
          pivotRow = r;
        }
      }
      if (pivotRow !== col) {
        var tmp = M[col];
        M[col] = M[pivotRow];
        M[pivotRow] = tmp;
      }
      if (Math.abs(M[col][col]) < 1e-14) {
        M[col][col] = 1e-12;
      }
      var piv = M[col][col];
      for (var r2 = col + 1; r2 < n; r2++) {
        var factor = M[r2][col] / piv;
        if (factor === 0) continue;
        for (var c2 = col; c2 <= n; c2++) {
          M[r2][c2] -= factor * M[col][c2];
        }
      }
    }

    var x = new Array(n);
    for (var row = n - 1; row >= 0; row--) {
      var sum = M[row][n];
      for (var c3 = row + 1; c3 < n; c3++) {
        sum -= M[row][c3] * x[c3];
      }
      x[row] = sum / M[row][row];
      if (!isFinite(x[row])) x[row] = 0;
    }
    return x;
  }

  // =========================================================
  // Exact DC Modified Nodal Analysis (MNA) Circuit Solver
  // =========================================================
  function solveCircuit(components, probes, allowTripping, depth) {
    var d = depth || 0;
    var nodesMap = {}; // key -> true
    var adj = {};      // key -> array of { comp, otherKey }
    var compResults = {};

    function ensureNode(k) {
      if (!nodesMap[k]) {
        nodesMap[k] = true;
        adj[k] = [];
      }
    }

    var conductive = [];
    for (var i = 0; i < components.length; i++) {
      var c = components[i];
      var k1 = nodeKey(c.x1, c.y1);
      var k2 = nodeKey(c.x2, c.y2);
      ensureNode(k1);
      ensureNode(k2);
      compResults[c.id] = { v: 0, vSigned: 0, i: 0, iSigned: 0, p: 0, open: false, shorted: false };

      if (c.type === 'switch' && !c.closed) {
        compResults[c.id].open = true;
        continue;
      }
      if (c.type === 'bulb' && c.burned) {
        compResults[c.id].open = true;
        continue;
      }
      if (c.type === 'fuse' && c.blown) {
        compResults[c.id].open = true;
        continue;
      }
      if (c.type === 'voltmeter' && c.ideal) {
        continue; // Infinite resistance — read voltage after solve
      }
      if (k1 === k2) continue;

      conductive.push({ comp: c, k1: k1, k2: k2 });
      adj[k1].push({ comp: c, other: k2 });
      adj[k2].push({ comp: c, other: k1 });
    }

    // BFS into connected components
    var visited = {};
    var nodeVoltages = {};
    var allKeys = Object.keys(nodesMap);
    var totalSrcCurrent = 0;
    var totalPassivePower = 0;
    var totalSrcPower = 0;
    var isShortCircuit = false;
    var shortNodes = [];
    var tripped = false;
    var trippedMessages = [];
    var nodeCompId = {};
    var ccIndex = 0;

    for (var nIdx = 0; nIdx < allKeys.length; nIdx++) {
      var startKey = allKeys[nIdx];
      if (visited[startKey]) continue;

      var queue = [startKey];
      visited[startKey] = true;
      var ccNodes = [];
      var ccCompsMap = {};
      var batteriesInCC = [];

      while (queue.length > 0) {
        var cur = queue.shift();
        ccNodes.push(cur);
        nodeCompId[cur] = ccIndex;
        var edges = adj[cur] || [];
        for (var e = 0; e < edges.length; e++) {
          var edge = edges[e];
          if (!ccCompsMap[edge.comp.id]) {
            ccCompsMap[edge.comp.id] = edge.comp;
            if (edge.comp.type === 'battery') {
              batteriesInCC.push(edge.comp);
            }
          }
          if (!visited[edge.other]) {
            visited[edge.other] = true;
            queue.push(edge.other);
          }
        }
      }

      if (batteriesInCC.length === 0) {
        for (var z = 0; z < ccNodes.length; z++) nodeVoltages[ccNodes[z]] = 0;
        ccIndex++;
        continue;
      }

      // Reference ground = negative terminal (x1, y1) of first battery in this connected component
      var refKey = nodeKey(batteriesInCC[0].x1, batteriesInCC[0].y1);
      var idxMap = {};
      var m = 0;
      for (var cni = 0; cni < ccNodes.length; cni++) {
        var nk = ccNodes[cni];
        if (nk === refKey) {
          idxMap[nk] = -1;
          nodeVoltages[nk] = 0;
        } else {
          idxMap[nk] = m++;
        }
      }

      var A = new Array(m);
      var bVec = new Array(m);
      for (var ai = 0; ai < m; ai++) {
        A[ai] = new Array(m).fill(0);
        bVec[ai] = 0;
      }

      var ccComps = Object.keys(ccCompsMap).map(function (id) { return ccCompsMap[id]; });
      for (var ci = 0; ci < ccComps.length; ci++) {
        var comp = ccComps[ci];
        var ck1 = nodeKey(comp.x1, comp.y1);
        var ck2 = nodeKey(comp.x2, comp.y2);
        var i1 = idxMap[ck1];
        var i2 = idxMap[ck2];
        var rEff = 1e-6;
        var g = 0;

        if (comp.type === 'battery') {
          rEff = comp.internalR > 0 ? Number(comp.internalR) : 1e-6;
          g = 1 / rEff;
          // Current source equivalent: flows from k1 (-) to k2 (+) inside battery
          var iN = Number(comp.voltage) * g;
          if (i1 !== -1) bVec[i1] -= iN;
          if (i2 !== -1) bVec[i2] += iN;
        } else if (comp.type === 'wire' || comp.type === 'switch' || comp.type === 'fuse') {
          rEff = 1e-6;
          g = 1 / rEff;
        } else if (comp.type === 'ammeter') {
          rEff = comp.ideal ? 1e-6 : Math.max(1e-5, Number(comp.internalR) || 0.01);
          g = 1 / rEff;
        } else if (comp.type === 'voltmeter') {
          rEff = Math.max(1, Number(comp.internalR) || 1000000);
          g = 1 / rEff;
        } else if (comp.type === 'resistor' || comp.type === 'bulb') {
          rEff = Math.max(0.01, Number(comp.resistance) || 10);
          g = 1 / rEff;
        }

        if (i1 !== -1) A[i1][i1] += g;
        if (i2 !== -1) A[i2][i2] += g;
        if (i1 !== -1 && i2 !== -1) {
          A[i1][i2] -= g;
          A[i2][i1] -= g;
        }
      }

      var vSol = solveLinearSystem(A, bVec);
      for (var vk = 0; vk < ccNodes.length; vk++) {
        var key = ccNodes[vk];
        if (key !== refKey) {
          nodeVoltages[key] = vSol[idxMap[key]];
        }
      }

      // Compute branch voltages, currents, powers
      for (var ri = 0; ri < ccComps.length; ri++) {
        var rc = ccComps[ri];
        var v1 = nodeVoltages[nodeKey(rc.x1, rc.y1)] || 0;
        var v2 = nodeVoltages[nodeKey(rc.x2, rc.y2)] || 0;
        var res = compResults[rc.id];

        if (rc.type === 'battery') {
          var rInt = rc.internalR > 0 ? Number(rc.internalR) : 1e-6;
          var vTerm = v2 - v1; // V+ minus V-
          var iOut = (Number(rc.voltage) - vTerm) / rInt;
          res.vSigned = vTerm;
          res.v = Math.abs(vTerm);
          res.iSigned = iOut; // positive flows inside k1 -> k2, exits k2 (+)
          res.i = Math.abs(iOut);
          res.p = Math.abs(vTerm * iOut);
          if (iOut > 0) {
            totalSrcCurrent += iOut;
            totalSrcPower += Math.max(0, vTerm * iOut);
          }
          if (Math.abs(iOut) > 500) {
            isShortCircuit = true;
            res.shorted = true;
            shortNodes.push({ x: (rc.x1 + rc.x2) / 2, y: (rc.y1 + rc.y2) / 2 });
          }
        } else {
          var rB = 1e-6;
          if (rc.type === 'ammeter') {
            rB = rc.ideal ? 1e-6 : Math.max(1e-5, Number(rc.internalR) || 0.01);
          } else if (rc.type === 'voltmeter') {
            rB = Math.max(1, Number(rc.internalR) || 1000000);
          } else if (rc.type === 'resistor' || rc.type === 'bulb') {
            rB = Math.max(0.01, Number(rc.resistance) || 10);
          }
          var vDrop = v1 - v2;
          var curI = vDrop / rB;
          res.vSigned = vDrop;
          res.v = Math.abs(vDrop);
          res.iSigned = curI; // positive flows k1 -> k2
          res.i = Math.abs(curI);
          res.p = Math.abs(vDrop * curI);

          if (rc.type === 'resistor' || rc.type === 'bulb') {
            totalPassivePower += res.p;
          }
          if ((rc.type === 'wire' || rc.type === 'ammeter' || rc.type === 'switch') && res.i > 500) {
            isShortCircuit = true;
            res.shorted = true;
            shortNodes.push({ x: (rc.x1 + rc.x2) / 2, y: (rc.y1 + rc.y2) / 2 });
          }
          if (allowTripping && d < 2) {
            if (rc.type === 'fuse' && !rc.blown && res.i > Number(rc.maxCurrent) + 1e-4) {
              rc.blown = true;
              tripped = true;
              trippedMessages.push('انصهر المنصهر ' + rc.label + ' لأن التيار تجاوز ' + fmtShort(rc.maxCurrent, 2) + ' A!');
            }
            if (rc.type === 'bulb' && rc.burnoutEnabled && !rc.burned && res.p > Number(rc.maxPower)) {
              rc.burned = true;
              tripped = true;
              trippedMessages.push('احترق المصباح ' + rc.label + ' لتجاوز قدرته العظمى ' + fmtShort(rc.maxPower, 0) + ' W!');
            }
          }
        }
      }

      ccIndex++;
    }

    // Re-solve once if a fuse blew or bulb burned
    if (tripped && d < 2) {
      playFusePop();
      trippedMessages.forEach(toast);
      return solveCircuit(components, probes, false, d + 1);
    }

    // Post-solve ideal voltmeters
    for (var vi = 0; vi < components.length; vi++) {
      var vc = components[vi];
      if (vc.type === 'voltmeter' && vc.ideal) {
        var vk1 = nodeKey(vc.x1, vc.y1);
        var vk2 = nodeKey(vc.x2, vc.y2);
        var vv1 = nodeVoltages[vk1];
        var vv2 = nodeVoltages[vk2];
        var vr = compResults[vc.id];
        if (typeof vv1 === 'number' && typeof vv2 === 'number' && nodeCompId[vk1] === nodeCompId[vk2]) {
          vr.vSigned = vv1 - vv2;
          vr.v = Math.abs(vv1 - vv2);
          vr.connected = true;
        } else {
          vr.vSigned = 0;
          vr.v = 0;
          vr.connected = false;
        }
      }
    }

    // Probe voltage
    var probeReading = { valid: false, v: 0 };
    if (probes && probes.enabled) {
      var pkPlus = nodeKey(probes.plus.x, probes.plus.y);
      var pkMinus = nodeKey(probes.minus.x, probes.minus.y);
      if (
        typeof nodeVoltages[pkPlus] === 'number' &&
        typeof nodeVoltages[pkMinus] === 'number' &&
        nodeCompId[pkPlus] !== undefined &&
        nodeCompId[pkPlus] === nodeCompId[pkMinus]
      ) {
        probeReading = { valid: true, v: nodeVoltages[pkPlus] - nodeVoltages[pkMinus] };
      }
    }

    // Equivalent resistance using exact passive power formula: Req = P_passive / I_src^2
    var req = null;
    if (!isShortCircuit && totalSrcCurrent > 1e-5 && totalPassivePower > 1e-7) {
      req = totalPassivePower / (totalSrcCurrent * totalSrcCurrent);
    }

    var effectiveV = null;
    if (!isShortCircuit && totalSrcCurrent > 1e-5 && totalPassivePower > 1e-7) {
      effectiveV = totalPassivePower / totalSrcCurrent;
    } else {
      var firstBat = components.find(function (cc) { return cc.type === 'battery'; });
      if (firstBat) effectiveV = Number(firstBat.voltage);
    }

    // Active passive component count (connected with non-negligible current or voltage)
    var passiveCount = 0;
    for (var pi = 0; pi < components.length; pi++) {
      var pc = components[pi];
      if (pc.type === 'resistor' || pc.type === 'bulb') {
        if (!compResults[pc.id].open) passiveCount++;
      }
    }

    // Check wrong meter warning (ammeter directly shorting or near-zero voltage drop massive current)
    var warnings = [];
    if (isShortCircuit) {
      warnings.push('⚠️ تحذير دائرة قصر (Short Circuit): تيار خطر جداً يتجاوز الحدود الآمنة! افصل المسار المختصر أو أضف مقاومة/منصهراً.');
    }
    for (var wi = 0; wi < components.length; wi++) {
      var wc = components[wi];
      if (wc.type === 'ammeter' && compResults[wc.id].shorted) {
        warnings.push('⚠️ الأميتر ' + wc.label + ' موصول على التوازي مباشرة مما يسبب دائرة قصر! يجب توصيله على التوالي.');
        break;
      }
    }

    return {
      compResults: compResults,
      nodeVoltages: nodeVoltages,
      probeReading: probeReading,
      totalCurrent: isShortCircuit ? totalSrcCurrent : totalSrcCurrent,
      totalPower: totalPassivePower,
      totalSrcPower: totalSrcPower,
      effectiveVoltage: effectiveV,
      req: req,
      passiveCount: passiveCount,
      isShortCircuit: isShortCircuit,
      shortNodes: shortNodes,
      warnings: warnings
    };
  }

  // =========================================================
  // Nice Axis Tick Generator (1, 2, 5 × 10^k)
  // =========================================================
  function niceStep(range, targetTicks) {
    if (range <= 0 || !isFinite(range)) return 1;
    var rough = range / (targetTicks || 5);
    var pow10 = Math.pow(10, Math.floor(Math.log10(rough)));
    var frac = rough / pow10;
    var nice;
    if (frac <= 1.2) nice = 1;
    else if (frac <= 2.5) nice = 2;
    else if (frac <= 5.5) nice = 5;
    else nice = 10;
    return nice * pow10;
  }

  function linearRegression(points) {
    if (!points || points.length < 2) return null;
    var n = points.length;
    var sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;
    for (var i = 0; i < n; i++) {
      sumX += points[i].x;
      sumY += points[i].y;
      sumXY += points[i].x * points[i].y;
      sumXX += points[i].x * points[i].x;
    }
    var denom = n * sumXX - sumX * sumX;
    if (Math.abs(denom) < 1e-12) return null;
    var m = (n * sumXY - sumX * sumY) / denom;
    var b = (sumY - m * sumX) / n;

    var meanY = sumY / n;
    var ssTot = 0, ssRes = 0;
    for (var j = 0; j < n; j++) {
      var pred = m * points[j].x + b;
      ssTot += Math.pow(points[j].y - meanY, 2);
      ssRes += Math.pow(points[j].y - pred, 2);
    }
    var r2 = ssTot < 1e-12 ? 1 : Math.max(0, 1 - ssRes / ssTot);
    return { m: m, b: b, r2: r2 };
  }

  function interpretSlope(xKey, yKey, m) {
    var absM = Math.abs(m);
    if (xKey === 'I' && yKey === 'V') {
      return { unit: 'Ω', meaning: 'الميل يمثّل <strong>المقاومة الكهربائية (R)</strong> وفق قانون أوم (ΔV = I·R) وتساوي تقريباً <strong>' + fmt(absM, 2) + ' Ω</strong>.' };
    }
    if (xKey === 'V' && yKey === 'I') {
      var rEst = absM > 1e-6 ? 1 / absM : Infinity;
      return { unit: 'S (Ω⁻¹)', meaning: 'الميل يمثّل <strong>مقلوب المقاومة (1/R)</strong>، أي أن المقاومة R ≈ <strong>' + (isFinite(rEst) ? fmt(rEst, 2) + ' Ω' : '—') + '</strong>.' };
    }
    if (xKey === 'invR' && yKey === 'I') {
      return { unit: 'V', meaning: 'الميل يمثّل <strong>فرق الجهد الثابت (ΔV)</strong> عبر المقاومة وتساوي تقريباً <strong>' + fmt(absM, 2) + ' V</strong>.' };
    }
    if (xKey === 'N' && yKey === 'Req') {
      return { unit: 'Ω/عنصر', meaning: 'الميل يمثّل <strong>متوسط قيمة المقاومة المضافة</strong> على التوالي في كل خطوة (<strong>' + fmt(absM, 2) + ' Ω</strong>).' };
    }
    if (xKey === 'I' && yKey === 'P') {
      return { unit: 'V', meaning: 'عند ثبات الجهد، يمثّل الميل <strong>فرق الجهد (ΔV)</strong> لأن P = I·ΔV.' };
    }
    var ux = AXIS_META[xKey] ? AXIS_META[xKey].unit : '';
    var uy = AXIS_META[yKey] ? AXIS_META[yKey].unit : '';
    return { unit: (uy && ux ? uy + '/' + ux : ''), meaning: 'يمثّل الميل معدل تغيّر <strong>' + (AXIS_META[yKey] ? AXIS_META[yKey].label : yKey) + '</strong> بالنسبة إلى <strong>' + (AXIS_META[xKey] ? AXIS_META[xKey].label : xKey) + '</strong>.' };
  }

  // =========================================================
  // Main Virtual Lab Controller
  // =========================================================
  window.PhysicsApp.initVirtualBuilderLab = function () {
    var wbCanvas = document.getElementById('vlab-canvas');
    var grCanvas = document.getElementById('vlab-graph-canvas');
    if (!wbCanvas || !grCanvas) return;

    var wbCtx = wbCanvas.getContext('2d');
    var grCtx = grCanvas.getContext('2d');

    function setupCanvasDPR(canvas, ctx, w, h) {
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    setupCanvasDPR(wbCanvas, wbCtx, WB_W, WB_H);
    setupCanvasDPR(grCanvas, grCtx, GR_W, GR_H);

    var Security = window.PhysicsApp.Security;
    var esc = window.PhysicsApp.escapeHTML;

    // Lab state
    var state = {
      components: [],
      nextId: 1,
      labelCounters: { battery: 1, resistor: 1, bulb: 1, switch: 1, fuse: 1, ammeter: 1, voltmeter: 1, wire: 1 },
      selectedId: null,
      wireMode: false,
      wireStartNode: null,
      viewMode: 'lifelike', // 'lifelike' | 'schematic'
      flowMode: 'electron', // 'electron' | 'conventional' | 'none'
      showValues: true,
      probes: {
        enabled: false,
        plus: { x: 460, y: 140 },
        minus: { x: 580, y: 140 }
      },
      undoStack: [],
      activeExp: 'free',
      phase: 0,
      lastShortBeep: 0,
      solution: null,
      // Graph & Data state
      rows: [],
      graph: {
        xAxis: 'I',
        yAxis: 'V',
        connect: true,
        bestFit: true,
        startZero: true,
        hoverIdx: -1,
        screenPts: []
      }
    };

    // Load saved rows & circuit gently
    try {
      var savedRows = JSON.parse(Security.storageGet(STORAGE_ROWS_KEY, '[]'));
      if (Array.isArray(savedRows)) state.rows = savedRows;
    } catch (e) {
      state.rows = [];
    }

    // Try restore last circuit; if none, leave workbench clean with clear starter hint
    // (or let student load any starter structure or build freely)
    try {
      var savedCirc = JSON.parse(Security.storageGet(STORAGE_CIRCUIT_KEY, 'null'));
      if (savedCirc && Array.isArray(savedCirc.components) && savedCirc.components.length > 0) {
        state.components = savedCirc.components;
        state.nextId = savedCirc.nextId || (state.components.length + 1);
        state.labelCounters = savedCirc.labelCounters || state.labelCounters;
      }
    } catch (e) {}

    // Cache DOM elements
    var elSummary = document.getElementById('vlab-summary');
    var elFormula = document.getElementById('vlab-formula');
    var elWarnings = document.getElementById('vlab-warnings');
    var elInspector = document.getElementById('vlab-inspector');
    var elExpGuide = document.getElementById('vlab-exp-guide');
    var elDataBody = document.getElementById('vlab-data-tbody');
    var elDataCount = document.getElementById('vlab-data-count');
    var elRecordSrc = document.getElementById('vlab-record-source');
    var elAxisX = document.getElementById('vlab-axis-x');
    var elAxisY = document.getElementById('vlab-axis-y');
    var elOptConnect = document.getElementById('vlab-opt-connect');
    var elOptBestFit = document.getElementById('vlab-opt-bestfit');
    var elOptZero = document.getElementById('vlab-opt-zero');
    var elGraphAnalysis = document.getElementById('vlab-graph-analysis');
    var elWireModeBtn = document.getElementById('vlab-wire-mode-btn');
    var elProbeBtn = document.getElementById('vlab-probe-btn');
    var elValuesBtn = document.getElementById('vlab-values-btn');
    var elUndoBtn = document.getElementById('vlab-undo-btn');

    function saveCircuit() {
      Security.storageSet(STORAGE_CIRCUIT_KEY, JSON.stringify({
        components: state.components,
        nextId: state.nextId,
        labelCounters: state.labelCounters
      }));
    }

    function saveRows() {
      Security.storageSet(STORAGE_ROWS_KEY, JSON.stringify(state.rows));
    }

    function pushUndo() {
      state.undoStack.push(JSON.stringify({
        components: state.components,
        nextId: state.nextId,
        labelCounters: state.labelCounters
      }));
      if (state.undoStack.length > 35) state.undoStack.shift();
      if (elUndoBtn) elUndoBtn.disabled = state.undoStack.length === 0;
    }

    function undo() {
      if (state.undoStack.length === 0) return;
      try {
        var snapObj = JSON.parse(state.undoStack.pop());
        state.components = snapObj.components;
        state.nextId = snapObj.nextId;
        state.labelCounters = snapObj.labelCounters;
        state.selectedId = null;
        state.wireStartNode = null;
        if (elUndoBtn) elUndoBtn.disabled = state.undoStack.length === 0;
        recompute(false);
        saveCircuit();
        playClick();
      } catch (e) {}
    }

    function getCompById(id) {
      for (var i = 0; i < state.components.length; i++) {
        if (state.components[i].id === id) return state.components[i];
      }
      return null;
    }

    function makeLabel(type) {
      var prefixMap = {
        battery: 'V',
        resistor: 'R',
        bulb: 'L',
        switch: 'S',
        fuse: 'F',
        ammeter: 'A',
        voltmeter: 'VM',
        wire: 'W'
      };
      var n = state.labelCounters[type] || 1;
      state.labelCounters[type] = n + 1;
      return (prefixMap[type] || 'C') + n;
    }

    function makeComponent(type, x1, y1, x2, y2, overrides) {
      var comp = {
        id: 'c' + (state.nextId++),
        type: type,
        label: makeLabel(type),
        x1: x1, y1: y1, x2: x2, y2: y2
      };
      if (type === 'battery') { comp.voltage = 12; comp.internalR = 0; }
      else if (type === 'resistor') { comp.resistance = 10; }
      else if (type === 'bulb') { comp.resistance = 20; comp.maxPower = 150; comp.burnoutEnabled = false; comp.burned = false; }
      else if (type === 'switch') { comp.closed = true; }
      else if (type === 'fuse') { comp.maxCurrent = 5; comp.blown = false; }
      else if (type === 'ammeter') { comp.ideal = true; comp.internalR = 0.01; }
      else if (type === 'voltmeter') { comp.ideal = true; comp.internalR = 1000000; }

      if (overrides) {
        Object.keys(overrides).forEach(function (k) { comp[k] = overrides[k]; });
      }
      return comp;
    }

    function addComponentAuto(type) {
      pushUndo();
      // Pick a clear horizontal slot near the center
      var baseOffsets = [
        [380, 260], [380, 180], [380, 340], [260, 260], [500, 260],
        [260, 180], [500, 180], [260, 340], [500, 340], [340, 220], [420, 300]
      ];
      var chosen = [380, 260];
      for (var i = 0; i < baseOffsets.length; i++) {
        var cx = baseOffsets[i][0];
        var cy = baseOffsets[i][1];
        var occupied = state.components.some(function (c) {
          var mx = (c.x1 + c.x2) / 2;
          var my = (c.y1 + c.y2) / 2;
          return Math.hypot(mx - (cx + 60), my - cy) < 52;
        });
        if (!occupied) { chosen = [cx, cy]; break; }
      }
      var comp;
      if (type === 'wire') {
        comp = makeComponent('wire', snapCoordX(chosen[0]), snapCoordY(chosen[1]), snapCoordX(chosen[0] + RIGID_LEN), snapCoordY(chosen[1]));
      } else {
        comp = makeComponent(type, snapCoordX(chosen[0]), snapCoordY(chosen[1]), snapCoordX(chosen[0] + RIGID_LEN), snapCoordY(chosen[1]));
      }
      state.components.push(comp);
      state.selectedId = comp.id;
      state.wireMode = false;
      state.wireStartNode = null;
      syncModeButtons();
      recompute(true);
      saveCircuit();
      playClick();
    }

    function rotateSelected() {
      var c = getCompById(state.selectedId);
      if (!c) return;
      pushUndo();
      var cx = (c.x1 + c.x2) / 2;
      var cy = (c.y1 + c.y2) / 2;
      var dx = c.x1 - cx;
      var dy = c.y1 - cy;
      // Rotate 90 degrees clockwise
      var nx1 = snapCoordX(cx - dy);
      var ny1 = snapCoordY(cy + dx);
      var nx2 = snapCoordX(cx + dy);
      var ny2 = snapCoordY(cy - dx);
      if (nx1 === nx2 && ny1 === ny2) {
        nx1 = snapCoordX(cx - 40); nx2 = snapCoordX(cx + 80);
      }
      c.x1 = nx1; c.y1 = ny1; c.x2 = nx2; c.y2 = ny2;
      recompute(true);
      saveCircuit();
      playClick();
    }

    function flipSelected() {
      var c = getCompById(state.selectedId);
      if (!c) return;
      pushUndo();
      var tx = c.x1, ty = c.y1;
      c.x1 = c.x2; c.y1 = c.y2; c.x2 = tx; c.y2 = ty;
      recompute(true);
      saveCircuit();
      playClick();
    }

    function deleteSelected() {
      if (!state.selectedId) return;
      pushUndo();
      state.components = state.components.filter(function (c) { return c.id !== state.selectedId; });
      state.selectedId = null;
      recompute(true);
      saveCircuit();
      playClick();
    }

    function clearBoard() {
      if (state.components.length === 0) return;
      pushUndo();
      state.components = [];
      state.selectedId = null;
      state.wireStartNode = null;
      state.labelCounters = { battery: 1, resistor: 1, bulb: 1, switch: 1, fuse: 1, ammeter: 1, voltmeter: 1, wire: 1 };
      recompute(false);
      saveCircuit();
      toast('تم تفريغ الطاولة. ابدأ ببناء دائرتك الخاصة!');
    }

    // Load editable starter templates for experiments
    function loadTemplate(tpl) {
      pushUndo();
      state.components = [];
      state.selectedId = null;
      state.wireStartNode = null;
      state.labelCounters = { battery: 1, resistor: 1, bulb: 1, switch: 1, fuse: 1, ammeter: 1, voltmeter: 1, wire: 1 };

      if (tpl === 'ohm') {
        // Battery on left (180,340 -> 180,220), Ammeter top left, Resistor top right, Voltmeter across resistor
        state.components.push(
          makeComponent('battery', 180, 340, 180, 220, { voltage: 12 }),
          makeComponent('wire', 180, 220, 180, 140),
          makeComponent('wire', 180, 140, 260, 140),
          makeComponent('ammeter', 260, 140, 380, 140),
          makeComponent('wire', 380, 140, 500, 140),
          makeComponent('resistor', 500, 140, 620, 140, { resistance: 10 }),
          makeComponent('wire', 620, 140, 700, 140),
          makeComponent('wire', 700, 140, 700, 380),
          makeComponent('wire', 700, 380, 180, 380),
          makeComponent('wire', 180, 380, 180, 340),
          // Voltmeter in parallel across R1 (500,140 <-> 620,140)
          makeComponent('wire', 500, 140, 500, 260),
          makeComponent('voltmeter', 500, 260, 620, 260),
          makeComponent('wire', 620, 260, 620, 140)
        );
        state.graph.xAxis = 'I'; state.graph.yAxis = 'V';
      } else if (tpl === 'series') {
        state.components.push(
          makeComponent('battery', 140, 340, 140, 220, { voltage: 12 }),
          makeComponent('wire', 140, 220, 140, 140),
          makeComponent('ammeter', 140, 140, 260, 140),
          makeComponent('resistor', 260, 140, 380, 140, { resistance: 10 }),
          makeComponent('wire', 380, 140, 460, 140),
          makeComponent('resistor', 460, 140, 580, 140, { resistance: 20 }),
          makeComponent('wire', 580, 140, 660, 140),
          makeComponent('bulb', 660, 140, 780, 140, { resistance: 30 }),
          makeComponent('wire', 780, 140, 780, 380),
          makeComponent('switch', 500, 380, 380, 380, { closed: true }),
          makeComponent('wire', 780, 380, 500, 380),
          makeComponent('wire', 380, 380, 140, 380),
          makeComponent('wire', 140, 380, 140, 340),
          // Voltmeter across R1
          makeComponent('wire', 260, 140, 260, 260),
          makeComponent('voltmeter', 260, 260, 380, 260),
          makeComponent('wire', 380, 260, 380, 140)
        );
        state.graph.xAxis = 'N'; state.graph.yAxis = 'Req';
      } else if (tpl === 'parallel') {
        state.components.push(
          makeComponent('battery', 140, 340, 140, 220, { voltage: 12 }),
          makeComponent('wire', 140, 220, 140, 100),
          makeComponent('ammeter', 140, 100, 260, 100),
          makeComponent('wire', 260, 100, 380, 100),
          makeComponent('wire', 380, 100, 580, 100),
          makeComponent('wire', 580, 100, 740, 100),
          // Branch 1: Ammeter + Resistor 60 Ω
          makeComponent('ammeter', 380, 100, 380, 220),
          makeComponent('resistor', 380, 220, 380, 340, { resistance: 60 }),
          makeComponent('wire', 380, 340, 380, 420),
          // Branch 2: Ammeter + Resistor 30 Ω
          makeComponent('ammeter', 580, 100, 580, 220),
          makeComponent('resistor', 580, 220, 580, 340, { resistance: 30 }),
          makeComponent('wire', 580, 340, 580, 420),
          // Branch 3: Bulb 20 Ω
          makeComponent('switch', 740, 100, 740, 220, { closed: true }),
          makeComponent('bulb', 740, 220, 740, 340, { resistance: 20 }),
          makeComponent('wire', 740, 340, 740, 420),
          // Bottom return rail
          makeComponent('wire', 740, 420, 580, 420),
          makeComponent('wire', 580, 420, 380, 420),
          makeComponent('wire', 380, 420, 140, 420),
          makeComponent('wire', 140, 420, 140, 340)
        );
        state.graph.xAxis = 'invR'; state.graph.yAxis = 'I';
      } else if (tpl === 'combo') {
        state.components.push(
          makeComponent('battery', 140, 340, 140, 220, { voltage: 24 }),
          makeComponent('wire', 140, 220, 140, 140),
          makeComponent('ammeter', 140, 140, 260, 140),
          makeComponent('resistor', 260, 140, 380, 140, { resistance: 6 }),
          makeComponent('wire', 380, 140, 500, 140),
          makeComponent('wire', 500, 140, 700, 140),
          // Parallel branch 1: Bulb L1 (always on)
          makeComponent('bulb', 500, 140, 500, 260, { resistance: 24 }),
          makeComponent('wire', 500, 260, 500, 380),
          // Parallel branch 2: Switch + Bulb L2
          makeComponent('switch', 700, 140, 700, 260, { closed: true }),
          makeComponent('bulb', 700, 260, 700, 380, { resistance: 12 }),
          // Bottom rail
          makeComponent('wire', 700, 380, 500, 380),
          makeComponent('wire', 500, 380, 140, 380),
          makeComponent('wire', 140, 380, 140, 340)
        );
        state.graph.xAxis = 'I'; state.graph.yAxis = 'P';
      }

      if (elAxisX) elAxisX.value = state.graph.xAxis;
      if (elAxisY) elAxisY.value = state.graph.yAxis;
      recompute(true);
      drawGraph();
      saveCircuit();
      playClick();
      toast('تم تحميل الهيكل الاسترشادي — يمكنك التعديل عليه أو إضافة وحذف أي عنصر بحرية!');
    }

    function syncModeButtons() {
      if (elWireModeBtn) {
        elWireModeBtn.classList.toggle('active', state.wireMode);
        elWireModeBtn.textContent = state.wireMode ? '🔌 إنهاء مدّ الأسلاك' : '🔌 وضع مدّ الأسلاك';
      }
      if (elProbeBtn) {
        elProbeBtn.classList.toggle('active', state.probes.enabled);
      }
      if (elValuesBtn) {
        elValuesBtn.classList.toggle('active', state.showValues);
      }
      if (elUndoBtn) elUndoBtn.disabled = state.undoStack.length === 0;
    }

    function recompute(allowTripping) {
      state.solution = solveCircuit(state.components, state.probes, allowTripping);
      if (state.solution.isShortCircuit && Date.now() - state.lastShortBeep > 1500) {
        state.lastShortBeep = Date.now();
        playShortZap();
      }
      updateSummaryUI();
      updateInspectorUI();
      drawWorkbench();
    }

    function updateSummaryUI() {
      var sol = state.solution;
      if (!sol) return;

      if (elSummary) {
        var reqTxt = sol.req !== null ? fmt(sol.req, 2) + ' Ω' : '—';
        var vTxt = sol.effectiveVoltage !== null ? fmt(sol.effectiveVoltage, 2) + ' V' : '—';
        var iTxt = sol.isShortCircuit ? '⚠ خطر (>500 A)' : fmt(sol.totalCurrent, 3) + ' A';
        var pTxt = sol.isShortCircuit ? '⚠ مرتفعة جداً' : fmt(sol.totalPower, 2) + ' W';

        var html = '' +
          '<div class="readout-box"><span class="r-label">جهد المصدر الفعّال</span><span class="r-val">' + vTxt + '</span></div>' +
          '<div class="readout-box cyan"><span class="r-label">التيار الكلي I</span><span class="r-val">' + iTxt + '</span></div>' +
          '<div class="readout-box"><span class="r-label">المقاومة المكافئة</span><span class="r-val">' + reqTxt + '</span></div>' +
          '<div class="readout-box emerald"><span class="r-label">القدرة المستهلكة</span><span class="r-val">' + pTxt + '</span></div>';

        if (state.probes.enabled) {
          var pvTxt = sol.probeReading.valid ? fmt(sol.probeReading.v, 2) + ' V' : 'غير متصل';
          html += '<div class="readout-box violet-box"><span class="r-label">مجسّا الفولتميتر</span><span class="r-val">' + pvTxt + '</span></div>';
        }
        elSummary.innerHTML = html;
      }

      if (elFormula && window.PhysicsApp.renderTex) {
        if (state.components.length === 0) {
          elFormula.innerHTML = window.PhysicsApp.renderTex('I = \\frac{\\Delta V}{R_{\\text{eq}}}, \\quad P = I \\cdot \\Delta V = I^2 R = \\frac{\\Delta V^2}{R}', true);
        } else if (sol.req !== null && sol.effectiveVoltage !== null && !sol.isShortCircuit) {
          var tex = 'R_{\\text{eq}} = ' + fmtShort(sol.req, 2) + '\\ \\Omega, \\quad I = \\frac{' + fmtShort(sol.effectiveVoltage, 2) + '}{' + fmtShort(sol.req, 2) + '} = ' + fmtShort(sol.totalCurrent, 3) + '\\text{ A}, \\quad P = ' + fmtShort(sol.totalPower, 2) + '\\text{ W}';
          elFormula.innerHTML = window.PhysicsApp.renderTex(tex, true);
        } else if (sol.isShortCircuit) {
          elFormula.innerHTML = '<strong style="color:var(--danger)">دائرة قصر: المقاومة الكلية تقترب من الصفر (R → 0) مما يدفع تياراً خطيراً!</strong>';
        } else {
          elFormula.innerHTML = '<span style="color:var(--text-muted)">أغلق مسار الدائرة الكهربائية لعرض الحسابات اللحظية.</span>';
        }
      }

      if (elWarnings) {
        if (sol.warnings.length > 0) {
          elWarnings.classList.remove('hidden');
          elWarnings.classList.add('tripped');
          elWarnings.innerHTML = sol.warnings.map(esc).join('<br>');
        } else {
          elWarnings.classList.add('hidden');
          elWarnings.classList.remove('tripped');
          elWarnings.innerHTML = '';
        }
      }
    }

    function updateInspectorUI() {
      if (!elInspector) return;
      var c = getCompById(state.selectedId);
      if (!c) {
        elInspector.innerHTML =
          '<div class="vlab-inspector-empty">' +
          '<div style="font-size:1.7rem;margin-bottom:0.35rem">🎯</div>' +
          '<strong>لم يتم تحديد أي عنصر</strong>' +
          '<p style="margin:0.3rem 0 0;font-size:0.86rem;color:var(--text-muted)">اضغط على أي عنصر في الطاولة لتعديل قيمته أو تدويره أو حذفه، أو أضف عنصراً جديداً من شريط الأدوات.</p>' +
          '</div>';
        return;
      }

      var typeNames = {
        battery: '🔋 بطارية (مصدر جهد)',
        resistor: '🧱 مقاوم كهربائي',
        bulb: '💡 مصباح كهربائي',
        switch: '⏻ مفتاح كهربائي',
        fuse: '🧯 منصهر أمان',
        ammeter: '🅰️ أميتر (قياس التيار)',
        voltmeter: '🆅 فولتميتر (قياس الجهد)',
        wire: '➖ سلك توصيل'
      };
      var res = state.solution && state.solution.compResults[c.id] ? state.solution.compResults[c.id] : { v: 0, i: 0, p: 0 };

      var html = '<div class="vlab-inspector-head">' +
        '<div><strong>' + (typeNames[c.type] || c.type) + '</strong> <span class="pill cyan" style="padding:0.1rem 0.5rem;font-size:0.74rem">' + esc(c.label) + '</span></div>' +
        '</div>';

      // Live readings for this component
      html += '<div class="readout-grid" style="margin:0.65rem 0">' +
        '<div class="readout-box"><span class="r-label">فرق الجهد</span><span class="r-val" style="font-size:0.88rem">' + (c.type === 'voltmeter' && c.ideal && res.connected === false ? '—' : fmt(res.v, 2) + ' V') + '</span></div>' +
        '<div class="readout-box cyan"><span class="r-label">شدة التيار</span><span class="r-val" style="font-size:0.88rem">' + (res.i > 500 ? '>500 A' : fmt(res.i, 3) + ' A') + '</span></div>' +
        '<div class="readout-box emerald"><span class="r-label">القدرة</span><span class="r-val" style="font-size:0.88rem">' + (res.i > 500 ? 'خطر' : fmt(res.p, 2) + ' W') + '</span></div>' +
        '</div>';

      // Editable parameter controls
      if (c.type === 'battery') {
        html += buildNumberSlider('vlab-prop-v', 'فرق الجهد (ΔV)', c.voltage, 1, 240, 0.5, 'V', [3, 6, 9, 12, 24, 120, 230]);
        html += buildNumberSlider('vlab-prop-ri', 'المقاومة الداخلية (r)', c.internalR, 0, 10, 0.1, 'Ω', [0, 0.5, 1, 2]);
      } else if (c.type === 'resistor') {
        html += buildNumberSlider('vlab-prop-r', 'قيمة المقاومة (R)', c.resistance, 1, 1000, 1, 'Ω', [5, 10, 20, 30, 50, 100, 200]);
      } else if (c.type === 'bulb') {
        html += buildNumberSlider('vlab-prop-r', 'مقاومة المصباح (R)', c.resistance, 2, 200, 1, 'Ω', [10, 15, 20, 30, 60, 125]);
        html += '<label class="vlab-check-row"><input type="checkbox" id="vlab-prop-burn"' + (c.burnoutEnabled ? ' checked' : '') + '> تفعيل احتراق المصباح عند تجاوز ' + fmtShort(c.maxPower, 0) + ' W</label>';
        if (c.burned) {
          html += '<button type="button" class="btn btn-emerald btn-sm" id="vlab-prop-repair" style="width:100%;margin-top:0.4rem">🔄 استبدال المصباح المحترق</button>';
        }
      } else if (c.type === 'switch') {
        html += '<button type="button" class="btn ' + (c.closed ? 'btn-emerald' : 'btn-danger') + ' btn-sm" id="vlab-prop-sw" style="width:100%">' +
          (c.closed ? '● المفتاح مغلق (اضغط للفتح)' : '○ المفتاح مفتوح (اضغط للإغلاق)') + '</button>';
      } else if (c.type === 'fuse') {
        html += buildNumberSlider('vlab-prop-fmax', 'أقصى تيار يتحمله المنصهر', c.maxCurrent, 0.5, 30, 0.5, 'A', [1, 2, 5, 10, 15, 20]);
        if (c.blown) {
          html += '<button type="button" class="btn btn-emerald btn-sm" id="vlab-prop-repair" style="width:100%;margin-top:0.4rem">🔄 استبدال المنصهر المنصهر</button>';
        }
      } else if (c.type === 'ammeter') {
        html += '<label class="vlab-check-row"><input type="checkbox" id="vlab-prop-ideal"' + (c.ideal ? ' checked' : '') + '> أميتر مثالي (مقاومته ≈ 0 Ω)</label>';
        if (!c.ideal) {
          html += buildNumberSlider('vlab-prop-ri', 'المقاومة الداخلية للأميتر', c.internalR, 0.01, 10, 0.01, 'Ω', [0.01, 0.1, 0.5, 1]);
        }
      } else if (c.type === 'voltmeter') {
        html += '<label class="vlab-check-row"><input type="checkbox" id="vlab-prop-ideal"' + (c.ideal ? ' checked' : '') + '> فولتميتر مثالي (مقاومته → ∞)</label>';
        if (!c.ideal) {
          html += buildNumberSlider('vlab-prop-ri', 'المقاومة الداخلية للفولتميتر', c.internalR, 10, 1000000, 10, 'Ω', [100, 1000, 10000, 1000000]);
        }
      }

      // Action buttons
      html += '<div class="vlab-inspector-actions">';
      html += '<button type="button" class="btn btn-outline btn-sm" id="vlab-btn-rot">↻ تدوير 90°</button>';
      html += '<button type="button" class="btn btn-outline btn-sm" id="vlab-btn-flip">⇄ عكس القطبية</button>';
      html += '<button type="button" class="btn btn-danger btn-sm" id="vlab-btn-del">🗑️ حذف</button>';
      html += '</div>';

      elInspector.innerHTML = html;

      // Bind inspector inputs (CSP-safe addEventListener)
      bindSliderAndInput('vlab-prop-v', c, 'voltage', 1, 240);
      bindSliderAndInput('vlab-prop-r', c, 'resistance', c.type === 'bulb' ? 2 : 1, c.type === 'bulb' ? 200 : 1000);
      bindSliderAndInput('vlab-prop-ri', c, 'internalR', c.type === 'voltmeter' ? 10 : 0, c.type === 'voltmeter' ? 1000000 : 10);
      bindSliderAndInput('vlab-prop-fmax', c, 'maxCurrent', 0.5, 30);

      var cbBurn = document.getElementById('vlab-prop-burn');
      if (cbBurn) {
        cbBurn.addEventListener('change', function () {
          c.burnoutEnabled = cbBurn.checked;
          recompute(true); saveCircuit();
        });
      }
      var cbIdeal = document.getElementById('vlab-prop-ideal');
      if (cbIdeal) {
        cbIdeal.addEventListener('change', function () {
          c.ideal = cbIdeal.checked;
          recompute(true); saveCircuit();
        });
      }
      var btnSw = document.getElementById('vlab-prop-sw');
      if (btnSw) {
        btnSw.addEventListener('click', function () {
          c.closed = !c.closed;
          playClick();
          recompute(true); saveCircuit();
        });
      }
      var btnRepair = document.getElementById('vlab-prop-repair');
      if (btnRepair) {
        btnRepair.addEventListener('click', function () {
          if (c.type === 'fuse') c.blown = false;
          if (c.type === 'bulb') c.burned = false;
          playClick();
          recompute(true); saveCircuit();
        });
      }
      var btnRot = document.getElementById('vlab-btn-rot');
      if (btnRot) btnRot.addEventListener('click', rotateSelected);
      var btnFlip = document.getElementById('vlab-btn-flip');
      if (btnFlip) btnFlip.addEventListener('click', flipSelected);
      var btnDel = document.getElementById('vlab-btn-del');
      if (btnDel) btnDel.addEventListener('click', deleteSelected);
    }

    function buildNumberSlider(id, label, val, min, max, step, unit, presets) {
      var presetsHtml = '';
      if (presets && presets.length) {
        presetsHtml = '<div class="vlab-preset-row">' + presets.map(function (p) {
          return '<button type="button" class="vlab-preset-btn" data-for="' + id + '" data-val="' + p + '">' + p + '</button>';
        }).join('') + '</div>';
      }
      return '<div class="control-group" style="margin-bottom:0.65rem">' +
        '<div class="control-row"><span>' + esc(label) + '</span><span class="vlab-num-wrap"><input type="number" class="vlab-num-input" id="' + id + '-num" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '"> <small>' + esc(unit) + '</small></span></div>' +
        '<input type="range" id="' + id + '-range" min="' + min + '" max="' + Math.min(max, max === 1000000 ? 100000 : max) + '" step="' + step + '" value="' + Math.min(val, max === 1000000 ? 100000 : max) + '">' +
        presetsHtml +
        '</div>';
    }

    function bindSliderAndInput(id, comp, prop, min, max) {
      var rangeEl = document.getElementById(id + '-range');
      var numEl = document.getElementById(id + '-num');
      if (!numEl && !rangeEl) return;

      function apply(raw) {
        var v = parseFloat(raw);
        if (isNaN(v)) return;
        v = Math.max(min, Math.min(max, v));
        comp[prop] = v;
        if (numEl && document.activeElement !== numEl) numEl.value = String(v);
        if (rangeEl) rangeEl.value = String(Math.min(v, Number(rangeEl.max)));
        // Live update physics without wiping focused input DOM
        state.solution = solveCircuit(state.components, state.probes, true);
        updateSummaryUI();
        drawWorkbench();
        saveCircuit();
      }

      if (rangeEl) {
        rangeEl.addEventListener('input', function () { apply(rangeEl.value); });
      }
      if (numEl) {
        numEl.addEventListener('input', function () { apply(numEl.value); });
      }
      elInspector.querySelectorAll('.vlab-preset-btn[data-for="' + id + '"]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var v = parseFloat(btn.getAttribute('data-val'));
          comp[prop] = v;
          playClick();
          recompute(true);
          saveCircuit();
        });
      });
    }

    function renderExpGuide() {
      if (!elExpGuide) return;
      var exp = EXPERIMENTS[state.activeExp] || EXPERIMENTS.free;
      var stepsHtml = exp.steps.map(function (s, idx) {
        return '<li><strong>' + (idx + 1) + '.</strong> ' + esc(s) + '</li>';
      }).join('');
      var tplBtn = state.activeExp !== 'free'
        ? '<button type="button" class="btn btn-cyan btn-sm" id="vlab-load-tpl-btn">📥 تحميل هيكل استرشادي للتعديل</button>'
        : '';
      elExpGuide.innerHTML =
        '<div class="vlab-guide-text">' +
        '<strong>🧪 ' + esc(exp.title) + '</strong>' +
        '<p style="margin:0.2rem 0 0.35rem;font-size:0.88rem;color:var(--text-soft)">' + esc(exp.goal) + '</p>' +
        '<ul class="vlab-guide-steps">' + stepsHtml + '</ul>' +
        '</div>' +
        '<div class="vlab-guide-actions">' + tplBtn +
        '<button type="button" class="btn btn-outline btn-sm" id="vlab-guide-clear-btn">🧹 طاولة فارغة</button>' +
        '</div>';

      var btnTpl = document.getElementById('vlab-load-tpl-btn');
      if (btnTpl) {
        btnTpl.addEventListener('click', function () { loadTemplate(state.activeExp); });
      }
      var btnClr = document.getElementById('vlab-guide-clear-btn');
      if (btnClr) {
        btnClr.addEventListener('click', clearBoard);
      }
    }

    // =========================================================
    // Workbench Canvas Drawing (Lifelike + Schematic)
    // =========================================================
    function drawWorkbench() {
      var light = isLightTheme();
      var ctx = wbCtx;
      ctx.clearRect(0, 0, WB_W, WB_H);

      // Background
      if (light) {
        var bgL = ctx.createLinearGradient(0, 0, 0, WB_H);
        bgL.addColorStop(0, '#f4f8fd');
        bgL.addColorStop(1, '#e8f0fa');
        ctx.fillStyle = bgL;
      } else {
        var bgD = ctx.createLinearGradient(0, 0, 0, WB_H);
        bgD.addColorStop(0, '#071226');
        bgD.addColorStop(1, '#040a16');
        ctx.fillStyle = bgD;
      }
      ctx.fillRect(0, 0, WB_W, WB_H);

      // Snap grid dots
      ctx.fillStyle = light ? 'rgba(15, 23, 42, 0.16)' : 'rgba(56, 189, 248, 0.18)';
      for (var gx = MIN_X; gx <= MAX_X; gx += GRID) {
        for (var gy = MIN_Y; gy <= MAX_Y; gy += GRID) {
          ctx.beginPath();
          ctx.arc(gx, gy, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Empty workbench guidance watermark
      if (state.components.length === 0) {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.fillStyle = light ? 'rgba(15, 23, 42, 0.55)' : 'rgba(226, 232, 240, 0.65)';
        ctx.font = 'bold 21px Cairo, sans-serif';
        ctx.fillText('طاولة المختبر الافتراضي جاهزة لبناء دائرتك الكهربائية', WB_W / 2, WB_H / 2 - 26);
        ctx.font = '600 14.5px Tajawal, sans-serif';
        ctx.fillStyle = light ? 'rgba(2, 132, 199, 0.85)' : 'rgba(0, 229, 255, 0.85)';
        ctx.fillText('1) أضف بطارية ومقاومات أو مصابيح وأجهزة قياس من الشريط العلوي', WB_W / 2, WB_H / 2 + 12);
        ctx.fillText('2) اسحب من الدوائر الطرفية لمدّ الأسلاك  •  أو اختر تجربة من الأعلى لتحميل هيكل استرشادي', WB_W / 2, WB_H / 2 + 40);
        ctx.restore();
        if (state.probes.enabled) drawProbes(ctx, light);
        return;
      }

      var sol = state.solution || { compResults: {}, shortNodes: [] };

      // Count terminal connections for glowing solder junctions
      var nodeDegree = {};
      state.components.forEach(function (c) {
        var k1 = nodeKey(c.x1, c.y1);
        var k2 = nodeKey(c.x2, c.y2);
        nodeDegree[k1] = (nodeDegree[k1] || 0) + 1;
        nodeDegree[k2] = (nodeDegree[k2] || 0) + 1;
      });

      // Draw wires first (under components)
      state.components.forEach(function (c) {
        if (c.type !== 'wire') return;
        drawComponent(ctx, c, sol.compResults[c.id], c.id === state.selectedId, light);
      });

      // Draw all other components on top
      state.components.forEach(function (c) {
        if (c.type === 'wire') return;
        drawComponent(ctx, c, sol.compResults[c.id], c.id === state.selectedId, light);
      });

      // Draw active wire preview while dragging / two-click wire mode
      if (state.wirePreview) {
        ctx.save();
        ctx.strokeStyle = light ? '#0284c7' : '#00e5ff';
        ctx.lineWidth = 3;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.moveTo(state.wirePreview.x1, state.wirePreview.y1);
        ctx.lineTo(state.wirePreview.x2, state.wirePreview.y2);
        ctx.stroke();
        ctx.restore();
      }
      if (state.wireStartNode) {
        ctx.save();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(state.wireStartNode.x, state.wireStartNode.y, 13, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Draw terminal solder dots
      Object.keys(nodeDegree).forEach(function (k) {
        var pt = parseNodeKey(k);
        var deg = nodeDegree[k];
        ctx.save();
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, deg >= 2 ? 6.2 : 5.5, 0, Math.PI * 2);
        ctx.fillStyle = deg >= 3 ? '#f59e0b' : (deg === 2 ? '#10b981' : (light ? '#475569' : '#94a3b8'));
        ctx.fill();
        ctx.strokeStyle = light ? '#ffffff' : '#040a16';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.restore();
      });

      // Short circuit sparks visual
      if (sol.isShortCircuit && sol.shortNodes.length > 0) {
        sol.shortNodes.forEach(function (sn) {
          ctx.save();
          ctx.strokeStyle = '#fef08a';
          ctx.shadowColor = '#ef4444';
          ctx.shadowBlur = 14;
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          for (var i = 0; i < 6; i++) {
            var ang = Math.random() * Math.PI * 2;
            var r = 10 + Math.random() * 18;
            ctx.moveTo(sn.x, sn.y);
            ctx.lineTo(sn.x + Math.cos(ang) * r, sn.y + Math.sin(ang) * r);
          }
          ctx.stroke();
          ctx.restore();
        });
      }

      // Floating voltmeter probes
      if (state.probes.enabled) {
        drawProbes(ctx, light);
      }
    }

    function drawFlowDots(ctx, x1, y1, x2, y2, iSigned, isBattery, light) {
      if (state.flowMode === 'none') return;
      var absI = Math.abs(iSigned);
      if (absI < 1e-4) return;
      var len = Math.hypot(x2 - x1, y2 - y1);
      if (len < 12) return;

      // Positive iSigned flows from (x1,y1) -> (x2,y2) for passive, and inside battery from (-) k1 -> (+) k2
      // Conventional current matches iSigned; Electron flow is opposite
      var dir = (state.flowMode === 'conventional') ? (iSigned >= 0 ? 1 : -1) : (iSigned >= 0 ? -1 : 1);
      var speedScale = Math.min(3.5, 0.35 + Math.log10(1 + absI * 4));
      var spacing = 28;
      var shift = ((state.phase * speedScale * dir) % spacing + spacing) % spacing;
      var dx = (x2 - x1) / len;
      var dy = (y2 - y1) / len;

      ctx.save();
      ctx.fillStyle = state.flowMode === 'conventional' ? '#ef4444' : (light ? '#0284c7' : '#fde047');
      for (var d = shift; d < len; d += spacing) {
        if (isBattery && d > len * 0.25 && d < len * 0.75) continue;
        var px = x1 + dx * d;
        var py = y1 + dy * d;
        ctx.beginPath();
        ctx.arc(px, py, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    function drawComponent(ctx, c, res, isSelected, light) {
      var info = res || { v: 0, i: 0, iSigned: 0, p: 0, open: false, shorted: false };
      var len = Math.hypot(c.x2 - c.x1, c.y2 - c.y1);
      var ang = Math.atan2(c.y2 - c.y1, c.x2 - c.x1);
      var mx = (c.x1 + c.x2) / 2;
      var my = (c.y1 + c.y2) / 2;
      var wireStroke = info.shorted ? '#ef4444' : (light ? '#1e3a5f' : '#38bdf8');

      // Wire
      if (c.type === 'wire') {
        ctx.save();
        if (isSelected) {
          ctx.strokeStyle = 'rgba(212, 168, 83, 0.65)';
          ctx.lineWidth = 10;
          ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(c.x1, c.y1); ctx.lineTo(c.x2, c.y2); ctx.stroke();
        }
        ctx.strokeStyle = wireStroke;
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(c.x1, c.y1); ctx.lineTo(c.x2, c.y2); ctx.stroke();
        ctx.restore();
        drawFlowDots(ctx, c.x1, c.y1, c.x2, c.y2, info.iSigned, false, light);
        return;
      }

      // Draw connecting lead wires on sides
      ctx.save();
      ctx.strokeStyle = wireStroke;
      ctx.lineWidth = 3.6;
      ctx.beginPath(); ctx.moveTo(c.x1, c.y1); ctx.lineTo(c.x2, c.y2); ctx.stroke();
      ctx.restore();

      // Current dots along leads
      if (!info.open && c.type !== 'voltmeter') {
        drawFlowDots(ctx, c.x1, c.y1, c.x2, c.y2, info.iSigned, c.type === 'battery', light);
      }

      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(ang);

      // Selection glow halo
      if (isSelected) {
        ctx.fillStyle = 'rgba(212, 168, 83, 0.16)';
        ctx.strokeStyle = '#f2d28b';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.rect(-Math.max(40, len * 0.38), -29, Math.max(80, len * 0.76), 58);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);
      }

      var schematic = state.viewMode === 'schematic';

      // Clear wire behind component symbol
      ctx.fillStyle = light ? '#f0f6fd' : '#060f22';
      if (c.type === 'battery') {
        if (schematic) {
          ctx.fillRect(-14, -22, 28, 44);
          // Negative short thick plate on left (-), Positive long thin plate on right (+)
          ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 5;
          ctx.beginPath(); ctx.moveTo(-7, -11); ctx.lineTo(-7, 11); ctx.stroke();
          ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(7, -22); ctx.lineTo(7, 22); ctx.stroke();
        } else {
          // Lifelike AA/lab battery cylinder
          ctx.fillStyle = '#0f172a';
          ctx.strokeStyle = '#d4a853';
          ctx.lineWidth = 2;
          ctx.fillRect(-30, -17, 56, 34);
          ctx.strokeRect(-30, -17, 56, 34);
          ctx.fillStyle = '#d4a853';
          ctx.fillRect(6, -17, 20, 34);
          ctx.fillStyle = '#94a3b8';
          ctx.fillRect(26, -7, 6, 14); // + cap
          ctx.fillStyle = '#ef4444';
          ctx.font = 'bold 14px monospace'; ctx.textAlign = 'center';
          ctx.fillText('+', 16, 5);
          ctx.fillStyle = '#38bdf8';
          ctx.fillText('−', -14, 5);
        }
      } else if (c.type === 'resistor') {
        if (schematic) {
          ctx.fillRect(-28, -14, 56, 28);
          ctx.strokeStyle = light ? '#0f172a' : '#f2d28b';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(-28, 0); ctx.lineTo(-22, -10); ctx.lineTo(-14, 10); ctx.lineTo(-6, -10);
          ctx.lineTo(2, 10); ctx.lineTo(10, -10); ctx.lineTo(18, 10); ctx.lineTo(24, -10); ctx.lineTo(28, 0);
          ctx.stroke();
        } else {
          var bands = getResistorBands(c.resistance);
          ctx.fillStyle = '#e5cfa3';
          ctx.strokeStyle = '#92400e';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.roundRect ? ctx.roundRect(-28, -12, 56, 24, 6) : ctx.rect(-28, -12, 56, 24);
          ctx.fill(); ctx.stroke();
          var bx = [-17, -7, 3, 15];
          for (var bi = 0; bi < 4; bi++) {
            ctx.fillStyle = bands[bi];
            ctx.fillRect(bx[bi], -11, 5.5, 22);
          }
        }
      } else if (c.type === 'bulb') {
        var glow = (!c.burned && info.p > 0.05) ? Math.min(1, info.p / 24) : 0;
        if (glow > 0.02) {
          ctx.save();
          var rad = 28 + glow * 34;
          var rg = ctx.createRadialGradient(0, 0, 5, 0, 0, rad);
          rg.addColorStop(0, 'rgba(254, 240, 138, ' + (0.45 + glow * 0.5) + ')');
          rg.addColorStop(0.5, 'rgba(245, 158, 11, ' + (0.2 + glow * 0.25) + ')');
          rg.addColorStop(1, 'rgba(245, 158, 11, 0)');
          ctx.fillStyle = rg;
          ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
        ctx.fillStyle = c.burned ? '#334155' : (glow > 0.1 ? '#fef08a' : (light ? '#e2e8f0' : '#1e293b'));
        ctx.strokeStyle = c.burned ? '#ef4444' : (light ? '#334155' : '#f2d28b');
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // Filament
        ctx.strokeStyle = c.burned ? '#ef4444' : (glow > 0.1 ? '#b45309' : '#64748b');
        ctx.lineWidth = 2;
        ctx.beginPath();
        if (c.burned) {
          ctx.moveTo(-8, -8); ctx.lineTo(8, 8);
          ctx.moveTo(8, -8); ctx.lineTo(-8, 8);
        } else {
          ctx.moveTo(-12, 4); ctx.lineTo(-6, -6); ctx.lineTo(0, 4); ctx.lineTo(6, -6); ctx.lineTo(12, 4);
        }
        ctx.stroke();
      } else if (c.type === 'switch') {
        ctx.fillRect(-20, -18, 40, 28);
        ctx.fillStyle = light ? '#0f172a' : '#f8fafc';
        ctx.beginPath(); ctx.arc(-18, 0, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(18, 0, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = c.closed ? '#10b981' : '#ef4444';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-18, 0);
        if (c.closed) ctx.lineTo(18, 0);
        else ctx.lineTo(13, -18);
        ctx.stroke();
      } else if (c.type === 'fuse') {
        ctx.fillStyle = c.blown ? 'rgba(239,68,68,0.18)' : 'rgba(226,232,240,0.22)';
        ctx.strokeStyle = c.blown ? '#ef4444' : '#cbd5e1';
        ctx.lineWidth = 2;
        ctx.fillRect(-26, -11, 52, 22);
        ctx.strokeRect(-26, -11, 52, 22);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(-28, -11, 8, 22);
        ctx.fillRect(20, -11, 8, 22);
        ctx.strokeStyle = c.blown ? '#ef4444' : '#fde047';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        if (c.blown) {
          ctx.moveTo(-20, 0); ctx.lineTo(-6, -4);
          ctx.moveTo(6, 4); ctx.lineTo(20, 0);
        } else {
          ctx.moveTo(-20, 0); ctx.bezierCurveTo(-8, -7, 8, 7, 20, 0);
        }
        ctx.stroke();
      } else if (c.type === 'ammeter' || c.type === 'voltmeter') {
        var isA = c.type === 'ammeter';
        var accent = isA ? '#10b981' : '#00e5ff';
        ctx.fillStyle = light ? '#ffffff' : '#0b162a';
        ctx.strokeStyle = info.shorted ? '#ef4444' : accent;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = info.shorted ? '#ef4444' : accent;
        ctx.font = 'bold 14px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(isA ? 'A' : 'V', 0, -2);
        ctx.fillStyle = light ? '#0f172a' : '#f8fafc';
        ctx.font = 'bold 9.5px "JetBrains Mono", monospace';
        var meterTxt = isA ? (info.i > 500 ? 'MAX!' : fmtShort(info.i, 2) + 'A') : (c.ideal && info.connected === false ? '—' : fmtShort(info.v, 1) + 'V');
        ctx.fillText(meterTxt, 0, 12);
      }

      ctx.restore();

      // Upright readable label above/below component
      if (state.showValues) {
        var labelTxt = c.label;
        if (c.type === 'battery') labelTxt += ' (' + fmtShort(c.voltage, 1) + 'V)';
        else if (c.type === 'resistor' || c.type === 'bulb') labelTxt += ' (' + fmtShort(c.resistance, 1) + 'Ω)';
        else if (c.type === 'fuse') labelTxt += ' (' + fmtShort(c.maxCurrent, 1) + 'A)';
        else if (c.type === 'switch') labelTxt += c.closed ? ' مغلق' : ' مفتوح';

        var vertical = Math.abs(Math.sin(ang)) > 0.7;
        var lx = vertical ? mx + 34 : mx;
        var ly = vertical ? my : my - 28;
        if (ly < 24) ly = my + 38;
        if (lx > WB_W - 55) lx = mx - 40;

        ctx.save();
        ctx.textAlign = vertical ? (lx > mx ? 'left' : 'right') : 'center';
        ctx.font = 'bold 11.5px "JetBrains Mono", "Cairo", sans-serif';
        ctx.fillStyle = light ? '#0f172a' : '#f1f5f9';
        if (!vertical) {
          var tw = ctx.measureText(labelTxt).width + 10;
          ctx.fillStyle = light ? 'rgba(255,255,255,0.85)' : 'rgba(6,15,34,0.82)';
          ctx.fillRect(lx - tw / 2, ly - 12, tw, 17);
        }
        ctx.fillStyle = light ? '#0f172a' : '#f2d28b';
        ctx.fillText(labelTxt, lx, ly);

        if (c.type === 'resistor' || c.type === 'bulb') {
          var sub = fmtShort(info.v, 1) + 'V | ' + fmtShort(info.i, 2) + 'A';
          ctx.font = 'bold 10px "JetBrains Mono", monospace';
          ctx.fillStyle = light ? '#0284c7' : '#00e5ff';
          ctx.fillText(sub, lx, ly + (vertical ? 14 : 58));
        }
        ctx.restore();
      }
    }

    function drawProbes(ctx, light) {
      var sol = state.solution || { probeReading: { valid: false, v: 0 } };
      var plus = state.probes.plus;
      var minus = state.probes.minus;
      var bodyX = (plus.x + minus.x) / 2;
      var bodyY = Math.max(46, Math.min(plus.y, minus.y) - 66);

      // Lead wires to floating voltmeter display
      ctx.save();
      ctx.lineWidth = 2.8;
      ctx.strokeStyle = '#ef4444';
      ctx.beginPath(); ctx.moveTo(bodyX - 24, bodyY + 18); ctx.bezierCurveTo(bodyX - 30, bodyY + 46, plus.x, plus.y - 34, plus.x, plus.y); ctx.stroke();
      ctx.strokeStyle = light ? '#1e293b' : '#94a3b8';
      ctx.beginPath(); ctx.moveTo(bodyX + 24, bodyY + 18); ctx.bezierCurveTo(bodyX + 30, bodyY + 46, minus.x, minus.y - 34, minus.x, minus.y); ctx.stroke();

      // Digital box
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#00e5ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(bodyX - 54, bodyY - 22, 108, 42, 9) : ctx.rect(bodyX - 54, bodyY - 22, 108, 42);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 9px Cairo, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('مجسّا الفولتميتر', bodyX, bodyY - 8);
      ctx.fillStyle = '#00e5ff';
      ctx.font = 'bold 13.5px "JetBrains Mono", monospace';
      ctx.fillText(sol.probeReading.valid ? fmt(sol.probeReading.v, 2) + ' V' : '— V', bodyX, bodyY + 12);

      // Probe tips
      [{ p: plus, col: '#ef4444', sym: '+' }, { p: minus, col: '#334155', sym: '−' }].forEach(function (item) {
        ctx.fillStyle = item.col;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(item.p.x, item.p.y, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 14px monospace'; ctx.textAlign = 'center';
        ctx.fillText(item.sym, item.p.x, item.p.y + 5);
      });
      ctx.restore();
    }

    // =========================================================
    // Pointer Interaction on Workbench Canvas
    // =========================================================
    function getLogicalPoint(canvas, evt, w, h) {
      var rect = canvas.getBoundingClientRect();
      return {
        x: (evt.clientX - rect.left) * (w / (rect.width || 1)),
        y: (evt.clientY - rect.top) * (h / (rect.height || 1))
      };
    }

    var drag = null; // { kind: 'probe+' | 'probe-' | 'wire-new' | 'wire-end1' | 'wire-end2' | 'comp', ... }

    wbCanvas.addEventListener('pointerdown', function (e) {
      var pt = getLogicalPoint(wbCanvas, e, WB_W, WB_H);
      wbCanvas.setPointerCapture && wbCanvas.setPointerCapture(e.pointerId);

      // 1. Check floating probes first
      if (state.probes.enabled) {
        if (Math.hypot(pt.x - state.probes.plus.x, pt.y - state.probes.plus.y) <= 16) {
          drag = { kind: 'probe+' };
          return;
        }
        if (Math.hypot(pt.x - state.probes.minus.x, pt.y - state.probes.minus.y) <= 16) {
          drag = { kind: 'probe-' };
          return;
        }
      }

      // 2. Two-click wire mode (tablet / mobile friendly)
      if (state.wireMode) {
        var gx = snapCoordX(pt.x), gy = snapCoordY(pt.y);
        if (!state.wireStartNode) {
          state.wireStartNode = { x: gx, y: gy };
          state.wirePreview = { x1: gx, y1: gy, x2: gx, y2: gy };
          playClick();
        } else {
          if (state.wireStartNode.x !== gx || state.wireStartNode.y !== gy) {
            pushUndo();
            var w = makeComponent('wire', state.wireStartNode.x, state.wireStartNode.y, gx, gy);
            state.components.push(w);
            state.selectedId = w.id;
            saveCircuit();
            playClick();
          }
          state.wireStartNode = null;
          state.wirePreview = null;
          recompute(true);
        }
        drawWorkbench();
        return;
      }

      // 3. Check selected wire endpoints first (allows resizing a wire)
      var sel = getCompById(state.selectedId);
      if (sel && sel.type === 'wire') {
        if (Math.hypot(pt.x - sel.x1, pt.y - sel.y1) <= 13) {
          pushUndo();
          drag = { kind: 'wire-end1', comp: sel };
          return;
        }
        if (Math.hypot(pt.x - sel.x2, pt.y - sel.y2) <= 13) {
          pushUndo();
          drag = { kind: 'wire-end2', comp: sel };
          return;
        }
      }

      // 4. Drag from any terminal circle to start drawing a new wire
      for (var ti = state.components.length - 1; ti >= 0; ti--) {
        var tc = state.components[ti];
        if (Math.hypot(pt.x - tc.x1, pt.y - tc.y1) <= 12) {
          drag = { kind: 'wire-new', x1: tc.x1, y1: tc.y1 };
          state.wirePreview = { x1: tc.x1, y1: tc.y1, x2: tc.x1, y2: tc.y1 };
          return;
        }
        if (Math.hypot(pt.x - tc.x2, pt.y - tc.y2) <= 12) {
          drag = { kind: 'wire-new', x1: tc.x2, y1: tc.y2 };
          state.wirePreview = { x1: tc.x2, y1: tc.y2, x2: tc.x2, y2: tc.y2 };
          return;
        }
      }

      // 5. Hit test component bodies (non-wires first, then wires)
      var hit = null;
      for (var i = state.components.length - 1; i >= 0; i--) {
        var c = state.components[i];
        if (c.type === 'wire') continue;
        if (distToSegment(pt.x, pt.y, c.x1, c.y1, c.x2, c.y2) <= 24) { hit = c; break; }
      }
      if (!hit) {
        for (var j = state.components.length - 1; j >= 0; j--) {
          var wc = state.components[j];
          if (wc.type !== 'wire') continue;
          if (distToSegment(pt.x, pt.y, wc.x1, wc.y1, wc.x2, wc.y2) <= 12) { hit = wc; break; }
        }
      }

      if (hit) {
        state.selectedId = hit.id;
        drag = {
          kind: 'comp',
          comp: hit,
          startPx: pt.x, startPy: pt.y,
          origX1: hit.x1, origY1: hit.y1,
          origX2: hit.x2, origY2: hit.y2,
          moved: false
        };
        updateInspectorUI();
        drawWorkbench();
      } else {
        state.selectedId = null;
        updateInspectorUI();
        drawWorkbench();
      }
    });

    wbCanvas.addEventListener('pointermove', function (e) {
      var pt = getLogicalPoint(wbCanvas, e, WB_W, WB_H);

      if (state.wireMode && state.wireStartNode) {
        state.wirePreview = { x1: state.wireStartNode.x, y1: state.wireStartNode.y, x2: snapCoordX(pt.x), y2: snapCoordY(pt.y) };
        drawWorkbench();
        return;
      }

      if (!drag) return;

      if (drag.kind === 'probe+') {
        state.probes.plus.x = snapCoordX(pt.x);
        state.probes.plus.y = snapCoordY(pt.y);
        recompute(false);
      } else if (drag.kind === 'probe-') {
        state.probes.minus.x = snapCoordX(pt.x);
        state.probes.minus.y = snapCoordY(pt.y);
        recompute(false);
      } else if (drag.kind === 'wire-new') {
        state.wirePreview = { x1: drag.x1, y1: drag.y1, x2: snapCoordX(pt.x), y2: snapCoordY(pt.y) };
        drawWorkbench();
      } else if (drag.kind === 'wire-end1') {
        drag.comp.x1 = snapCoordX(pt.x);
        drag.comp.y1 = snapCoordY(pt.y);
        recompute(true);
      } else if (drag.kind === 'wire-end2') {
        drag.comp.x2 = snapCoordX(pt.x);
        drag.comp.y2 = snapCoordY(pt.y);
        recompute(true);
      } else if (drag.kind === 'comp') {
        var dx = Math.round((pt.x - drag.startPx) / GRID) * GRID;
        var dy = Math.round((pt.y - drag.startPy) / GRID) * GRID;
        if (!drag.moved && (Math.abs(pt.x - drag.startPx) > 8 || Math.abs(pt.y - drag.startPy) > 8)) {
          pushUndo();
          drag.moved = true;
        }
        var nx1 = drag.origX1 + dx;
        var ny1 = drag.origY1 + dy;
        var nx2 = drag.origX2 + dx;
        var ny2 = drag.origY2 + dy;
        // Clamp whole component inside workbench bounds
        if (nx1 >= MIN_X && nx2 >= MIN_X && nx1 <= MAX_X && nx2 <= MAX_X &&
            ny1 >= MIN_Y && ny2 >= MIN_Y && ny1 <= MAX_Y && ny2 <= MAX_Y) {
          if (drag.comp.x1 !== nx1 || drag.comp.y1 !== ny1) {
            drag.comp.x1 = nx1; drag.comp.y1 = ny1;
            drag.comp.x2 = nx2; drag.comp.y2 = ny2;
            recompute(true);
          }
        }
      }
    });

    function finishDrag() {
      if (!drag) return;
      if (drag.kind === 'wire-new' && state.wirePreview) {
        var wp = state.wirePreview;
        if (wp.x1 !== wp.x2 || wp.y1 !== wp.y2) {
          pushUndo();
          var newW = makeComponent('wire', wp.x1, wp.y1, wp.x2, wp.y2);
          state.components.push(newW);
          state.selectedId = newW.id;
          playClick();
          recompute(true);
          saveCircuit();
        }
        state.wirePreview = null;
        drawWorkbench();
      } else if (drag.kind === 'comp' && !drag.moved && drag.comp.type === 'switch') {
        // Quick click toggles switch!
        drag.comp.closed = !drag.comp.closed;
        playClick();
        recompute(true);
        saveCircuit();
      } else if (drag.kind === 'comp' && drag.moved) {
        saveCircuit();
      } else if (drag.kind === 'wire-end1' || drag.kind === 'wire-end2') {
        saveCircuit();
      }
      drag = null;
    }

    wbCanvas.addEventListener('pointerup', finishDrag);
    wbCanvas.addEventListener('pointercancel', finishDrag);

    // Keyboard shortcuts (Delete / Escape)
    document.addEventListener('keydown', function (e) {
      var sec = document.getElementById('sec-virtual-lab');
      if (!sec || !sec.classList.contains('active')) return;
      var tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'select' || tag === 'textarea') return;
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (state.selectedId) { e.preventDefault(); deleteSelected(); }
      } else if (e.key === 'Escape') {
        state.wireMode = false;
        state.wireStartNode = null;
        state.wirePreview = null;
        syncModeButtons();
        drawWorkbench();
      }
    });

    // =========================================================
    // Data Table Recording & Editing
    // =========================================================
    function recordCurrentReading() {
      var sol = state.solution;
      if (!sol || state.components.length === 0) {
        toast('ابنِ دائرة كهربائية أولاً قبل رصد القراءة!');
        return;
      }
      if (sol.isShortCircuit) {
        toast('لا يمكن رصد قراءة أثناء دائرة القصر! أصلح التوصيل أولاً.');
        return;
      }

      var mode = elRecordSrc ? elRecordSrc.value : 'auto';
      var sel = getCompById(state.selectedId);
      var firstPassive = state.components.find(function (c) { return c.type === 'resistor' || c.type === 'bulb'; });
      var activeR = (sel && (sel.type === 'resistor' || sel.type === 'bulb')) ? Number(sel.resistance) : (firstPassive ? Number(firstPassive.resistance) : 0);

      var V = 0, I = 0;
      if (mode === 'source') {
        V = sol.effectiveVoltage || 0;
        I = sol.totalCurrent || 0;
      } else if (mode === 'selected' && sel) {
        var sr = sol.compResults[sel.id] || { v: 0, i: 0 };
        V = sr.v; I = sr.i;
      } else {
        // Auto: prefer connected voltmeter/probes and first ammeter
        var vm = state.components.find(function (c) {
          return c.type === 'voltmeter' && (!c.ideal || (sol.compResults[c.id] && sol.compResults[c.id].connected));
        });
        if (state.probes.enabled && sol.probeReading.valid) {
          V = Math.abs(sol.probeReading.v);
        } else if (vm && sol.compResults[vm.id]) {
          V = sol.compResults[vm.id].v;
        } else {
          V = sol.effectiveVoltage || 0;
        }
        var am = state.components.find(function (c) { return c.type === 'ammeter'; });
        I = (am && sol.compResults[am.id]) ? sol.compResults[am.id].i : (sol.totalCurrent || 0);
      }

      var P = V * I;
      var Req = sol.req !== null ? sol.req : (I > 1e-5 ? V / I : 0);
      var row = {
        N: sol.passiveCount || 1,
        R: Number(activeR.toFixed(2)),
        Req: Number(Req.toFixed(2)),
        V: Number(V.toFixed(2)),
        I: Number(I.toFixed(3)),
        P: Number(P.toFixed(2))
      };
      state.rows.push(row);
      saveRows();
      renderDataTable();
      drawGraph();
      playClick();
      toast('تم رصد القراءة #' + state.rows.length + ' (ΔV = ' + row.V + ' V, I = ' + row.I + ' A)');
    }

    function addEmptyRow() {
      state.rows.push({ N: 1, R: 10, Req: 10, V: 0, I: 0, P: 0 });
      saveRows();
      renderDataTable();
      drawGraph();
    }

    function renderDataTable() {
      if (!elDataBody) return;
      if (elDataCount) elDataCount.textContent = state.rows.length + ' قراءة';

      if (state.rows.length === 0) {
        elDataBody.innerHTML = '<tr><td colspan="8" style="text-align:center;color:var(--text-muted);padding:1.2rem">لا توجد قراءات مرصودة بعد. اضغط «📌 رصد القراءة الحالية» أثناء التجربة.</td></tr>';
        return;
      }

      var html = '';
      state.rows.forEach(function (r, idx) {
        html += '<tr>' +
          '<td style="text-align:center;font-family:var(--font-mono);font-weight:700">' + (idx + 1) + '</td>' +
          '<td><input type="number" step="any" class="vlab-cell-input" data-row="' + idx + '" data-col="N" value="' + r.N + '"></td>' +
          '<td><input type="number" step="any" class="vlab-cell-input" data-row="' + idx + '" data-col="R" value="' + r.R + '"></td>' +
          '<td><input type="number" step="any" class="vlab-cell-input" data-row="' + idx + '" data-col="Req" value="' + r.Req + '"></td>' +
          '<td><input type="number" step="any" class="vlab-cell-input" data-row="' + idx + '" data-col="V" value="' + r.V + '"></td>' +
          '<td><input type="number" step="any" class="vlab-cell-input" data-row="' + idx + '" data-col="I" value="' + r.I + '"></td>' +
          '<td><input type="number" step="any" class="vlab-cell-input" data-row="' + idx + '" data-col="P" value="' + r.P + '"></td>' +
          '<td style="text-align:center"><button type="button" class="vlab-del-row-btn" data-del-row="' + idx + '" title="حذف الصف">✕</button></td>' +
          '</tr>';
      });
      elDataBody.innerHTML = html;

      elDataBody.querySelectorAll('.vlab-cell-input').forEach(function (inp) {
        inp.addEventListener('input', function () {
          var rIdx = parseInt(inp.getAttribute('data-row'), 10);
          var col = inp.getAttribute('data-col');
          var val = parseFloat(inp.value);
          if (!isNaN(val) && state.rows[rIdx]) {
            state.rows[rIdx][col] = val;
            if (col === 'V' || col === 'I') {
              var newP = Number((state.rows[rIdx].V * state.rows[rIdx].I).toFixed(2));
              state.rows[rIdx].P = newP;
              var pInp = elDataBody.querySelector('.vlab-cell-input[data-row="' + rIdx + '"][data-col="P"]');
              if (pInp && document.activeElement !== pInp) pInp.value = String(newP);
            }
            saveRows();
            drawGraph();
          }
        });
      });

      elDataBody.querySelectorAll('[data-del-row]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var rIdx = parseInt(btn.getAttribute('data-del-row'), 10);
          state.rows.splice(rIdx, 1);
          saveRows();
          renderDataTable();
          drawGraph();
        });
      });
    }

    function exportCSV() {
      if (state.rows.length === 0) {
        toast('لا توجد بيانات لتصديرها!');
        return;
      }
      var lines = ['#,N,R (Ohm),Req (Ohm),V (V),I (A),P (W)'];
      state.rows.forEach(function (r, idx) {
        lines.push([idx + 1, r.N, r.R, r.Req, r.V, r.I, r.P].join(','));
      });
      var blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'virtual-lab-results.csv';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      toast('تم تصدير جدول النتائج بصيغة CSV.');
    }

    // =========================================================
    // Interactive Scientific Grapher
    // =========================================================
    function getMetric(row, key) {
      if (key === 'invR') return row.R > 1e-6 ? 1 / row.R : null;
      var val = Number(row[key]);
      return isFinite(val) ? val : null;
    }

    function drawGraph() {
      var light = isLightTheme();
      var ctx = grCtx;
      ctx.clearRect(0, 0, GR_W, GR_H);

      var bgCol = light ? '#ffffff' : '#061022';
      var plotBg = light ? '#f8fbff' : '#0a1730';
      var gridCol = light ? 'rgba(15, 23, 42, 0.1)' : 'rgba(148, 163, 184, 0.16)';
      var axisCol = light ? '#1e293b' : '#cbd5e1';
      var txtCol = light ? '#0f172a' : '#e2e8f0';
      var muteCol = light ? '#475569' : '#94a3b8';

      ctx.fillStyle = bgCol;
      ctx.fillRect(0, 0, GR_W, GR_H);

      var padL = 68, padR = 26, padT = 36, padB = 56;
      var pw = GR_W - padL - padR;
      var ph = GR_H - padT - padB;

      ctx.fillStyle = plotBg;
      ctx.fillRect(padL, padT, pw, ph);

      var xKey = state.graph.xAxis;
      var yKey = state.graph.yAxis;
      var xMeta = AXIS_META[xKey] || AXIS_META.I;
      var yMeta = AXIS_META[yKey] || AXIS_META.V;

      // Chart title
      ctx.fillStyle = light ? '#8f6310' : '#f2d28b';
      ctx.font = 'bold 14.5px Cairo, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('العلاقة البيانية: ' + yMeta.label + ' مقابل ' + xMeta.label, padL + pw / 2, 22);

      // Extract valid points
      var pts = [];
      state.rows.forEach(function (r, idx) {
        var xv = getMetric(r, xKey);
        var yv = getMetric(r, yKey);
        if (xv !== null && yv !== null) {
          pts.push({ x: xv, y: yv, trial: idx + 1 });
        }
      });

      if (pts.length === 0) {
        ctx.strokeStyle = axisCol;
        ctx.lineWidth = 1.6;
        ctx.strokeRect(padL, padT, pw, ph);
        ctx.fillStyle = muteCol;
        ctx.font = 'bold 14px Cairo, sans-serif';
        ctx.fillText('ارصد قراءتين على الأقل من التجربة لرسم الخط البياني وحساب الميل', padL + pw / 2, padT + ph / 2);
        state.graph.screenPts = [];
        if (elGraphAnalysis) {
          elGraphAnalysis.innerHTML = '<span style="color:var(--text-muted)">سيظهر هنا حساب <strong>الميل (Slope)</strong> ومعادلة الخط المستقيم ومعامل الارتباط <strong>R²</strong> فور رصد نقطتين على الأقل.</span>';
        }
        return;
      }

      // Compute axis bounds
      var xMin = pts[0].x, xMax = pts[0].x;
      var yMin = pts[0].y, yMax = pts[0].y;
      pts.forEach(function (p) {
        if (p.x < xMin) xMin = p.x;
        if (p.x > xMax) xMax = p.x;
        if (p.y < yMin) yMin = p.y;
        if (p.y > yMax) yMax = p.y;
      });
      if (state.graph.startZero) {
        xMin = Math.min(0, xMin);
        yMin = Math.min(0, yMin);
      }
      var xSpan = xMax - xMin || Math.max(1, Math.abs(xMax) * 0.5);
      var ySpan = yMax - yMin || Math.max(1, Math.abs(yMax) * 0.5);
      xMax += xSpan * 0.12;
      yMax += ySpan * 0.14;
      if (!state.graph.startZero) {
        xMin -= xSpan * 0.08;
        yMin -= ySpan * 0.08;
      }

      var xStep = niceStep(xMax - xMin, 6);
      var yStep = niceStep(yMax - yMin, 5);
      xMin = Math.floor(xMin / xStep) * xStep;
      xMax = Math.ceil(xMax / xStep) * xStep;
      yMin = Math.floor(yMin / yStep) * yStep;
      yMax = Math.ceil(yMax / yStep) * yStep;

      function sx(x) { return padL + ((x - xMin) / (xMax - xMin || 1)) * pw; }
      function sy(y) { return padT + ph - ((y - yMin) / (yMax - yMin || 1)) * ph; }

      // Grid lines & tick numbers
      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.strokeStyle = gridCol;
      ctx.lineWidth = 1;

      ctx.textAlign = 'center';
      for (var gx = xMin; gx <= xMax + xStep * 0.001; gx += xStep) {
        var px = sx(gx);
        ctx.beginPath(); ctx.moveTo(px, padT); ctx.lineTo(px, padT + ph); ctx.stroke();
        ctx.fillStyle = muteCol;
        ctx.fillText(fmtShort(gx, 3), px, padT + ph + 18);
      }

      ctx.textAlign = 'right';
      for (var gy = yMin; gy <= yMax + yStep * 0.001; gy += yStep) {
        var py = sy(gy);
        ctx.beginPath(); ctx.moveTo(padL, py); ctx.lineTo(padL + pw, py); ctx.stroke();
        ctx.fillStyle = muteCol;
        ctx.fillText(fmtShort(gy, 3), padL - 8, py + 4);
      }

      // Main border axes
      ctx.strokeStyle = axisCol;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(padL, padT); ctx.lineTo(padL, padT + ph); ctx.lineTo(padL + pw, padT + ph);
      ctx.stroke();

      // Axis labels
      ctx.fillStyle = txtCol;
      ctx.font = 'bold 12.5px Cairo, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(xMeta.short, padL + pw / 2, GR_H - 12);
      ctx.save();
      ctx.translate(18, padT + ph / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText(yMeta.short, 0, 0);
      ctx.restore();

      // Sort copy for connected line
      var sorted = pts.slice().sort(function (a, b) { return a.x - b.x; });
      if (state.graph.connect && sorted.length >= 2) {
        ctx.save();
        ctx.strokeStyle = light ? '#0284c7' : '#00e5ff';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        sorted.forEach(function (p, idx) {
          if (idx === 0) ctx.moveTo(sx(p.x), sy(p.y));
          else ctx.lineTo(sx(p.x), sy(p.y));
        });
        ctx.stroke();
        ctx.restore();
      }

      // Best-fit line (least squares)
      var reg = linearRegression(pts);
      if (state.graph.bestFit && reg) {
        var lx1 = xMin, ly1 = reg.m * lx1 + reg.b;
        var lx2 = xMax, ly2 = reg.m * lx2 + reg.b;
        ctx.save();
        ctx.beginPath(); ctx.rect(padL, padT, pw, ph); ctx.clip();
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2.6;
        ctx.setLineDash([8, 5]);
        ctx.beginPath();
        ctx.moveTo(sx(lx1), sy(ly1));
        ctx.lineTo(sx(lx2), sy(ly2));
        ctx.stroke();
        ctx.restore();
      }

      // Data points
      state.graph.screenPts = [];
      pts.forEach(function (p, idx) {
        var px2 = sx(p.x);
        var py2 = sy(p.y);
        state.graph.screenPts.push({ sx: px2, sy: py2, p: p });
        var hovered = idx === state.graph.hoverIdx;
        ctx.save();
        ctx.fillStyle = hovered ? '#fde047' : '#10b981';
        ctx.strokeStyle = light ? '#ffffff' : '#040a16';
        ctx.lineWidth = hovered ? 3 : 2;
        ctx.beginPath();
        ctx.arc(px2, py2, hovered ? 8 : 5.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });

      // Tooltip for hovered point
      if (state.graph.hoverIdx >= 0 && state.graph.screenPts[state.graph.hoverIdx]) {
        var hp = state.graph.screenPts[state.graph.hoverIdx];
        var tip = '#' + hp.p.trial + ': (' + fmtShort(hp.p.x, 3) + ', ' + fmtShort(hp.p.y, 3) + ')';
        ctx.save();
        ctx.font = 'bold 11.5px "JetBrains Mono", monospace';
        var tw = ctx.measureText(tip).width + 16;
        var tx = Math.min(GR_W - tw - 8, Math.max(8, hp.sx - tw / 2));
        var ty = hp.sy < padT + 38 ? hp.sy + 14 : hp.sy - 32;
        ctx.fillStyle = 'rgba(15, 25, 46, 0.94)';
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(tx, ty, tw, 24, 6) : ctx.rect(tx, ty, tw, 24);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.textAlign = 'center';
        ctx.fillText(tip, tx + tw / 2, ty + 16);
        ctx.restore();
      }

      // Legend pill
      if (state.graph.bestFit && reg) {
        ctx.save();
        ctx.fillStyle = light ? 'rgba(255,255,255,0.9)' : 'rgba(6,16,34,0.85)';
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1;
        ctx.fillRect(padL + 10, padT + 10, 178, 24);
        ctx.strokeRect(padL + 10, padT + 10, 178, 24);
        ctx.fillStyle = light ? '#92400e' : '#fbbf24';
        ctx.font = 'bold 10.5px Cairo, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('— — خط أفضل مطابقة (R²=' + reg.r2.toFixed(3) + ')', padL + 16, padT + 26);
        ctx.restore();
      }

      // Update mathematical analysis box
      if (elGraphAnalysis) {
        if (!reg) {
          elGraphAnalysis.innerHTML = '<span style="color:var(--text-muted)">أضف نقطة أخرى بقيمة مختلفة على المحور الأفقي لحساب الميل ومعادلة الخط المستقيم.</span>';
        } else {
          var interp = interpretSlope(xKey, yKey, reg.m);
          var sign = reg.b >= 0 ? ' + ' : ' - ';
          var eqTex = yMeta.tex + ' = ' + fmtShort(reg.m, 3) + '\\,' + xMeta.tex + sign + fmtShort(Math.abs(reg.b), 3);
          var slopeTex = '\\text{Slope} = \\frac{\\Delta ' + yMeta.tex + '}{\\Delta ' + xMeta.tex + '} = ' + fmtShort(reg.m, 3) + (interp.unit ? '\\ \\text{' + interp.unit + '}' : '');
          elGraphAnalysis.innerHTML =
            '<div class="math-block" style="margin:0 0 0.5rem">' +
            (window.PhysicsApp.renderTex ? window.PhysicsApp.renderTex(slopeTex + ' \\quad , \\quad ' + eqTex, true) : esc(slopeTex)) +
            '</div>' +
            '<div style="display:flex;flex-wrap:wrap;gap:0.5rem;align-items:center;justify-content:space-between;font-size:0.86rem">' +
            '<span>' + interp.meaning + '</span>' +
            '<span class="pill emerald" dir="ltr">R² = ' + reg.r2.toFixed(4) + '</span>' +
            '</div>';
        }
      }
    }

    // Hover / tap tooltip on graph canvas
    grCanvas.addEventListener('pointermove', function (e) {
      var pt = getLogicalPoint(grCanvas, e, GR_W, GR_H);
      var best = -1, bestD = 18;
      state.graph.screenPts.forEach(function (sp, idx) {
        var d = Math.hypot(pt.x - sp.sx, pt.y - sp.sy);
        if (d < bestD) { bestD = d; best = idx; }
      });
      if (best !== state.graph.hoverIdx) {
        state.graph.hoverIdx = best;
        drawGraph();
      }
    });
    grCanvas.addEventListener('pointerleave', function () {
      if (state.graph.hoverIdx !== -1) {
        state.graph.hoverIdx = -1;
        drawGraph();
      }
    });

    function saveGraphPNG() {
      drawGraph();
      var url = grCanvas.toDataURL('image/png');
      var a = document.createElement('a');
      a.href = url;
      a.download = 'virtual-lab-graph.png';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      toast('تم حفظ الرسم البياني كصورة PNG عالية الدقة.');
    }

    // =========================================================
    // Wire Up All Toolbar & Controls Events (CSP-Safe)
    // =========================================================
    document.querySelectorAll('[data-vlab-add]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        addComponentAuto(btn.getAttribute('data-vlab-add'));
      });
    });

    if (elWireModeBtn) {
      elWireModeBtn.addEventListener('click', function () {
        state.wireMode = !state.wireMode;
        state.wireStartNode = null;
        state.wirePreview = null;
        syncModeButtons();
        drawWorkbench();
        playClick();
      });
    }

    if (elProbeBtn) {
      elProbeBtn.addEventListener('click', function () {
        state.probes.enabled = !state.probes.enabled;
        syncModeButtons();
        recompute(false);
        playClick();
      });
    }

    if (elValuesBtn) {
      elValuesBtn.addEventListener('click', function () {
        state.showValues = !state.showValues;
        syncModeButtons();
        drawWorkbench();
        playClick();
      });
    }

    if (elUndoBtn) elUndoBtn.addEventListener('click', undo);

    var elClearBtn = document.getElementById('vlab-clear-btn');
    if (elClearBtn) elClearBtn.addEventListener('click', clearBoard);

    document.querySelectorAll('[data-vlab-view]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('[data-vlab-view]').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        state.viewMode = btn.getAttribute('data-vlab-view') || 'lifelike';
        drawWorkbench();
        playClick();
      });
    });

    document.querySelectorAll('[data-vlab-flow]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('[data-vlab-flow]').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        state.flowMode = btn.getAttribute('data-vlab-flow') || 'electron';
        drawWorkbench();
        playClick();
      });
    });

    document.querySelectorAll('[data-vlab-exp]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('[data-vlab-exp]').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        state.activeExp = btn.getAttribute('data-vlab-exp') || 'free';
        var exp = EXPERIMENTS[state.activeExp];
        if (exp) {
          state.graph.xAxis = exp.defaultX;
          state.graph.yAxis = exp.defaultY;
          if (elAxisX) elAxisX.value = exp.defaultX;
          if (elAxisY) elAxisY.value = exp.defaultY;
          drawGraph();
        }
        renderExpGuide();
        playClick();
      });
    });

    // Data Table buttons
    var btnRec = document.getElementById('vlab-record-btn');
    if (btnRec) btnRec.addEventListener('click', recordCurrentReading);
    var btnAddRow = document.getElementById('vlab-add-row-btn');
    if (btnAddRow) btnAddRow.addEventListener('click', addEmptyRow);
    var btnCSV = document.getElementById('vlab-export-csv-btn');
    if (btnCSV) btnCSV.addEventListener('click', exportCSV);
    var btnClrData = document.getElementById('vlab-clear-data-btn');
    if (btnClrData) {
      btnClrData.addEventListener('click', function () {
        state.rows = [];
        saveRows();
        renderDataTable();
        drawGraph();
        toast('تم مسح جدول البيانات.');
      });
    }

    // Graph controls
    if (elAxisX) {
      elAxisX.addEventListener('change', function () {
        state.graph.xAxis = elAxisX.value;
        drawGraph();
      });
    }
    if (elAxisY) {
      elAxisY.addEventListener('change', function () {
        state.graph.yAxis = elAxisY.value;
        drawGraph();
      });
    }
    if (elOptConnect) {
      elOptConnect.addEventListener('change', function () {
        state.graph.connect = elOptConnect.checked;
        drawGraph();
      });
    }
    if (elOptBestFit) {
      elOptBestFit.addEventListener('change', function () {
        state.graph.bestFit = elOptBestFit.checked;
        drawGraph();
      });
    }
    if (elOptZero) {
      elOptZero.addEventListener('change', function () {
        state.graph.startZero = elOptZero.checked;
        drawGraph();
      });
    }
    document.querySelectorAll('[data-vlab-plot]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var pair = (btn.getAttribute('data-vlab-plot') || 'I,V').split(',');
        state.graph.xAxis = pair[0];
        state.graph.yAxis = pair[1];
        if (elAxisX) elAxisX.value = pair[0];
        if (elAxisY) elAxisY.value = pair[1];
        drawGraph();
        playClick();
      });
    });

    var btnSavePNG = document.getElementById('vlab-save-png-btn');
    if (btnSavePNG) btnSavePNG.addEventListener('click', saveGraphPNG);

    // Re-render smoothly when theme changes
    var themeBtn = document.getElementById('theme-toggle-btn');
    if (themeBtn) {
      themeBtn.addEventListener('click', function () {
        setTimeout(function () {
          drawWorkbench();
          drawGraph();
        }, 40);
      });
    }

    // Smooth electron/current animation loop (only repaints when section is active)
    var lastTs = 0;
    function tick(ts) {
      var dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
      lastTs = ts;
      var sec = document.getElementById('sec-virtual-lab');
      if (sec && sec.classList.contains('active') && state.components.length > 0) {
        if (state.flowMode !== 'none' || (state.solution && state.solution.isShortCircuit)) {
          state.phase += 44 * dt;
          drawWorkbench();
        }
      }
      window.requestAnimationFrame(tick);
    }

    // Expose visibility hook for app.js navigation
    window.PhysicsApp.onVirtualLabVisible = function () {
      recompute(false);
      renderDataTable();
      drawGraph();
    };

    // Initial render
    syncModeButtons();
    renderExpGuide();
    recompute(false);
    renderDataTable();
    drawGraph();
    window.requestAnimationFrame(tick);
  };
})();
