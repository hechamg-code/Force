/* =========================================================
   محرك الرسوم ثلاثية الأبعاد (3D) والمؤثرات الصوتية التفاعلية
   Zero-dependency HiDPI Perspective 3D Engine + Web Audio API
   مدرسة المعارف حلقة ثالثة بنين | بالـميثاق نبلغ الآفاق
   ========================================================= */
(function () {
  'use strict';

  window.PhysicsApp = window.PhysicsApp || {};

  // =========================================================
  // 1. مؤثرات صوتية علمية مدمجة (Web Audio API)
  // =========================================================
  var audioCtx = null;
  var soundEnabled = true;

  function ensureAudio() {
    if (!soundEnabled) return null;
    try {
      if (!audioCtx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (AC) audioCtx = new AC();
      }
      if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume().catch(function () {});
      }
      return audioCtx;
    } catch (e) {
      return null;
    }
  }

  function playTone(freq, endFreq, dur, type, gainVal) {
    var ctx = ensureAudio();
    if (!ctx) return;
    try {
      var now = ctx.currentTime;
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq && endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
      }
      g.gain.setValueAtTime(gainVal || 0.08, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch (e) {}
  }

  function playNoiseBurst(dur, gainVal) {
    var ctx = ensureAudio();
    if (!ctx) return;
    try {
      var size = Math.floor(ctx.sampleRate * dur);
      var buf = ctx.createBuffer(1, size, ctx.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < size; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (size * 0.28));
      }
      var src = ctx.createBufferSource();
      src.buffer = buf;
      var g = ctx.createGain();
      g.gain.value = gainVal || 0.14;
      src.connect(g);
      g.connect(ctx.destination);
      src.start();
    } catch (e) {}
  }

  var SoundFX = {
    isEnabled: function () { return soundEnabled; },
    setEnabled: function (val) {
      soundEnabled = Boolean(val);
      document.querySelectorAll('[data-sound-toggle]').forEach(function (btn) {
        btn.textContent = soundEnabled ? '🔊 الصوت مفعّل' : '🔇 الصوت مكتوم';
        btn.classList.toggle('active', soundEnabled);
      });
    },
    toggle: function () {
      SoundFX.setEnabled(!soundEnabled);
      if (soundEnabled) SoundFX.click();
    },
    click: function () {
      playTone(620, 420, 0.055, 'triangle', 0.06);
    },
    fusePop: function () {
      playNoiseBurst(0.24, 0.16);
      playTone(260, 75, 0.26, 'sawtooth', 0.09);
    },
    shortZap: function () {
      playNoiseBurst(0.32, 0.2);
      playTone(880, 120, 0.28, 'sawtooth', 0.1);
    },
    gfciTrip: function () {
      playTone(980, 620, 0.08, 'square', 0.05);
      setTimeout(function () { playTone(520, 280, 0.09, 'square', 0.05); }, 70);
    },
    success: function () {
      playTone(523.25, 523.25, 0.12, 'triangle', 0.07);
      setTimeout(function () { playTone(659.25, 659.25, 0.12, 'triangle', 0.07); }, 95);
      setTimeout(function () { playTone(783.99, 783.99, 0.2, 'triangle', 0.08); }, 190);
    }
  };

  // Color shading helper
  function shadeHex(hex, factor) {
    var clean = String(hex || '#38bdf8').replace('#', '');
    if (clean.length === 3) {
      clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
    }
    var num = parseInt(clean, 16);
    var r = Math.min(255, Math.max(0, Math.round(((num >> 16) & 255) * factor)));
    var g = Math.min(255, Math.max(0, Math.round(((num >> 8) & 255) * factor)));
    var b = Math.min(255, Math.max(0, Math.round((num & 255) * factor)));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  // =========================================================
  // 2. إنشاء منصة كاميرا ثلاثية الأبعاد قابلة للتدوير 360°
  // =========================================================
  function create3DStage(canvas, opts) {
    var options = opts || {};
    var ctx = canvas.getContext('2d');
    var baseW = options.width || canvas.width || 720;
    var baseH = options.height || canvas.height || 380;

    // HiDPI crisp canvas scaling (capped at 2x for smooth mobile FPS)
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(baseW * dpr);
    canvas.height = Math.round(baseH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Keep scientific units/numbers (20 V, 10 Ω, SHORT!) properly LTR on canvas
    try { ctx.direction = 'ltr'; } catch (e) {}

    var cam = {
      yaw: typeof options.yaw === 'number' ? options.yaw : -0.32,
      pitch: typeof options.pitch === 'number' ? options.pitch : 0.56,
      targetYaw: typeof options.yaw === 'number' ? options.yaw : -0.32,
      targetPitch: typeof options.pitch === 'number' ? options.pitch : 0.56,
      zoom: typeof options.zoom === 'number' ? options.zoom : 1.0,
      fov: options.fov || 760,
      dist: options.dist || 540,
      centerY: typeof options.centerY === 'number' ? options.centerY : 0.54,
      autoOrbit: Boolean(options.autoOrbit),
      dragging: false,
      lastX: 0,
      lastY: 0,
      startX: 0,
      startY: 0
    };

    var sparkParticles = [];

    function project(x, y, z) {
      // World axes: X right, Y depth (+away from camera), Z up
      var cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw);
      var rx = x * cy - y * sy;
      var ry = x * sy + y * cy;
      var cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
      var py = ry * cp - z * sp;
      var pz = ry * sp + z * cp;
      var depth = cam.dist + py;
      var safeDepth = Math.max(120, depth);
      var scale = (cam.fov * cam.zoom) / safeDepth;
      return {
        x: baseW * 0.5 + rx * scale,
        y: baseH * cam.centerY - pz * scale,
        scale: scale,
        depth: depth
      };
    }

    function setPreset(preset) {
      SoundFX.click();
      if (preset === 'iso') {
        cam.autoOrbit = false;
        cam.targetYaw = typeof options.yaw === 'number' ? options.yaw : -0.32;
        cam.targetPitch = typeof options.pitch === 'number' ? options.pitch : 0.56;
      } else if (preset === 'top') {
        cam.autoOrbit = false;
        cam.targetYaw = 0;
        cam.targetPitch = 1.24;
      } else if (preset === 'front') {
        cam.autoOrbit = false;
        cam.targetYaw = 0;
        cam.targetPitch = 0.28;
      } else if (preset === 'orbit') {
        cam.autoOrbit = !cam.autoOrbit;
      }
    }

    function tickCamera(dt) {
      if (cam.autoOrbit && !cam.dragging) {
        cam.targetYaw += dt * 0.36;
      }
      var lerp = Math.min(1, dt * 8.5);
      cam.yaw += (cam.targetYaw - cam.yaw) * lerp;
      cam.pitch += (cam.targetPitch - cam.pitch) * lerp;
      // Update sparks
      for (var i = sparkParticles.length - 1; i >= 0; i--) {
        var sp = sparkParticles[i];
        sp.life -= dt;
        if (sp.life <= 0) {
          sparkParticles.splice(i, 1);
          continue;
        }
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.z += sp.vz * dt;
        sp.vz -= 220 * dt;
      }
    }

    function spawnSparks(x, y, z, count, color) {
      var n = count || 18;
      for (var i = 0; i < n; i++) {
        var ang = Math.random() * Math.PI * 2;
        var spd = 45 + Math.random() * 115;
        sparkParticles.push({
          x: x, y: y, z: z,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          vz: 70 + Math.random() * 130,
          life: 0.35 + Math.random() * 0.45,
          maxLife: 0.8,
          color: color || '#fde047'
        });
      }
    }

    function drawSparks() {
      sparkParticles.forEach(function (sp) {
        var p = project(sp.x, sp.y, sp.z);
        var alpha = Math.max(0, sp.life / sp.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = sp.color;
        ctx.shadowColor = '#f97316';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(1.6, 3.2 * p.scale), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    }

    // Bind mouse & touch orbit drag
    canvas.style.cursor = 'grab';
    canvas.addEventListener('pointerdown', function (e) {
      if (e.button && e.button !== 0) return;
      cam.dragging = true;
      cam.lastX = e.clientX;
      cam.lastY = e.clientY;
      cam.startX = e.clientX;
      cam.startY = e.clientY;
      canvas.style.cursor = 'grabbing';
    });

    window.addEventListener('pointermove', function (e) {
      if (!cam.dragging) return;
      var dx = e.clientX - cam.lastX;
      var dy = e.clientY - cam.lastY;
      cam.lastX = e.clientX;
      cam.lastY = e.clientY;
      cam.autoOrbit = false;
      cam.targetYaw += dx * 0.0085;
      cam.targetPitch = Math.max(0.22, Math.min(1.36, cam.targetPitch + dy * 0.0065));
    });

    window.addEventListener('pointerup', function () {
      if (cam.dragging) {
        cam.dragging = false;
        canvas.style.cursor = 'grab';
      }
    });

    // Draw rich studio backdrop + subtle horizon glow
    function clearBackdrop(topColor, botColor, glowColor) {
      var bg = ctx.createLinearGradient(0, 0, 0, baseH);
      bg.addColorStop(0, topColor || '#081226');
      bg.addColorStop(1, botColor || '#030812');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, baseW, baseH);

      var rg = ctx.createRadialGradient(baseW * 0.5, baseH * 0.44, 30, baseW * 0.5, baseH * 0.44, baseW * 0.58);
      rg.addColorStop(0, glowColor || 'rgba(0, 229, 255, 0.14)');
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, baseW, baseH);
    }

    // Polygon helper
    function poly(pts, fill, stroke, lineW) {
      ctx.beginPath();
      pts.forEach(function (p, i) {
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineW || 1; ctx.stroke(); }
    }

    // 3D Lab Workbench Slab with glowing blueprint grid
    function drawWorkbench(hw, hd, thick, optsWb) {
      var wb = optsWb || {};
      var topCol = wb.top || '#0d1b33';
      var sideCol = wb.side || '#071022';
      var rimCol = wb.rim || 'rgba(0, 229, 255, 0.35)';
      var z0 = 0;
      var z1 = -thick;

      // Ground drop shadow
      poly([
        project(-hw - 16, -hd - 14, z1 - 12),
        project(hw + 16, -hd - 14, z1 - 12),
        project(hw + 16, hd + 14, z1 - 12),
        project(-hw - 16, hd + 14, z1 - 12)
      ], 'rgba(0,0,0,0.46)');

      // Front/back/left/right skirt faces (depth-sorted)
      var faces = [
        { pts: [project(-hw, -hd, z0), project(hw, -hd, z0), project(hw, -hd, z1), project(-hw, -hd, z1)], shade: 1.0 },
        { pts: [project(hw, hd, z0), project(-hw, hd, z0), project(-hw, hd, z1), project(hw, hd, z1)], shade: 0.72 },
        { pts: [project(-hw, hd, z0), project(-hw, -hd, z0), project(-hw, -hd, z1), project(-hw, hd, z1)], shade: 0.85 },
        { pts: [project(hw, -hd, z0), project(hw, hd, z0), project(hw, hd, z1), project(hw, -hd, z1)], shade: 0.78 }
      ];
      faces.forEach(function (f) {
        f.depth = (f.pts[0].depth + f.pts[1].depth + f.pts[2].depth + f.pts[3].depth) * 0.25;
      });
      faces.sort(function (a, b) { return b.depth - a.depth; });
      faces.forEach(function (f) {
        poly(f.pts, shadeHex(sideCol, f.shade), 'rgba(212,168,83,0.18)', 1);
      });

      // Top glossy surface
      var tPts = [
        project(-hw, -hd, z0),
        project(hw, -hd, z0),
        project(hw, hd, z0),
        project(-hw, hd, z0)
      ];
      poly(tPts, topCol, rimCol, 1.8);

      // Subtle glowing grid lines
      ctx.save();
      ctx.strokeStyle = wb.grid || 'rgba(0, 229, 255, 0.09)';
      ctx.lineWidth = 1;
      var step = wb.gridStep || 44;
      for (var gx = -hw + step; gx < hw; gx += step) {
        var p1 = project(gx, -hd, 0.2), p2 = project(gx, hd, 0.2);
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
      }
      for (var gy = -hd + step; gy < hd; gy += step) {
        var q1 = project(-hw, gy, 0.2), q2 = project(hw, gy, 0.2);
        ctx.beginPath(); ctx.moveTo(q1.x, q1.y); ctx.lineTo(q2.x, q2.y); ctx.stroke();
      }
      ctx.restore();
    }

    // Shaded 3D Box (solid top cap drawn after side walls when camera looks down)
    function drawBox3D(cx, cy, cz, w, d, h, color, strokeColor) {
      var hw = w / 2, hd = d / 2;
      var p = [
        project(cx - hw, cy - hd, cz),
        project(cx + hw, cy - hd, cz),
        project(cx + hw, cy + hd, cz),
        project(cx - hw, cy + hd, cz),
        project(cx - hw, cy - hd, cz + h),
        project(cx + hw, cy - hd, cz + h),
        project(cx + hw, cy + hd, cz + h),
        project(cx - hw, cy + hd, cz + h)
      ];
      var sideFaces = [
        { pts: [p[0], p[1], p[5], p[4]], shade: 0.92 }, // front
        { pts: [p[1], p[2], p[6], p[5]], shade: 0.72 }, // right
        { pts: [p[2], p[3], p[7], p[6]], shade: 0.62 }, // back
        { pts: [p[3], p[0], p[4], p[7]], shade: 0.80 }  // left
      ];
      sideFaces.forEach(function (f) {
        f.depth = (f.pts[0].depth + f.pts[1].depth + f.pts[2].depth + f.pts[3].depth) * 0.25;
      });
      sideFaces.sort(function (a, b) { return b.depth - a.depth; });
      sideFaces.forEach(function (f) {
        poly(f.pts, shadeHex(color, f.shade), strokeColor || 'rgba(255,255,255,0.16)', 1);
      });
      // Camera pitch > 0 always views from above, so cap the top face last
      poly([p[4], p[5], p[6], p[7]], shadeHex(color, 1.14), strokeColor || 'rgba(255,255,255,0.22)', 1);
    }

    // Vertical Cylinder (for batteries, turbines, glass fuses)
    function drawCylinder3D(cx, cy, z0, radius, height, bodyColor, capColor) {
      var segs = 18;
      var bot = [], top = [];
      for (var i = 0; i < segs; i++) {
        var a = (i / segs) * Math.PI * 2;
        var dx = Math.cos(a) * radius;
        var dy = Math.sin(a) * radius;
        bot.push(project(cx + dx, cy + dy, z0));
        top.push(project(cx + dx, cy + dy, z0 + height));
      }
      var quads = [];
      for (var j = 0; j < segs; j++) {
        var n = (j + 1) % segs;
        var ang = ((j + 0.5) / segs) * Math.PI * 2;
        var light = 0.65 + 0.42 * Math.max(0, Math.cos(ang + 1.1));
        quads.push({
          pts: [bot[j], bot[n], top[n], top[j]],
          depth: (bot[j].depth + bot[n].depth + top[n].depth + top[j].depth) * 0.25,
          fill: shadeHex(bodyColor, light)
        });
      }
      quads.sort(function (a, b) { return b.depth - a.depth; });
      quads.forEach(function (q) { poly(q.pts, q.fill); });
      poly(top, capColor || shadeHex(bodyColor, 1.18), 'rgba(255,255,255,0.28)', 1);
    }

    // 3D Battery Pack with Copper Terminal & Voltage Label
    function drawBattery3D(cx, cy, z0, volts) {
      // Base tray
      drawBox3D(cx, cy, z0, 48, 62, 6, '#1e293b', 'rgba(242,210,139,0.4)');
      // Main body (navy/gold industrial cell)
      drawCylinder3D(cx, cy, z0 + 6, 20, 46, '#1e3a5f', '#d4a853');
      // Gold energy band
      drawCylinder3D(cx, cy, z0 + 24, 20.6, 12, '#d4a853', '#f2d28b');
      // Positive terminal nub
      drawCylinder3D(cx, cy, z0 + 52, 7.5, 9, '#ef4444', '#fca5a5');
      // Glow halo
      var tp = project(cx, cy, z0 + 68);
      ctx.save();
      ctx.fillStyle = '#f2d28b';
      ctx.font = 'bold ' + Math.round(Math.max(10, 12.5 * tp.scale)) + 'px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.shadowColor = '#000';
      ctx.shadowBlur = 5;
      ctx.fillText(volts + ' V', tp.x, tp.y);
      ctx.fillStyle = '#ef4444';
      ctx.fillText('+', tp.x, tp.y + 13);
      ctx.restore();
    }

    // 3D Ceramic Resistor with Color Bands
    function drawResistor3D(cx, cy, z0, label, valueText, colorHex, glowHeat) {
      drawBox3D(cx, cy, z0, 52, 24, 7, '#1e293b', 'rgba(148,163,184,0.3)');
      var bodyColor = colorHex || '#d6b98c';
      // Horizontal body approximated as multi-band shaded block
      drawBox3D(cx, cy, z0 + 7, 42, 16, 16, bodyColor, 'rgba(255,255,255,0.22)');
      // Resistor color bands
      drawBox3D(cx - 11, cy, z0 + 7.2, 4, 16.6, 16.2, '#dc2626');
      drawBox3D(cx - 2, cy, z0 + 7.2, 4, 16.6, 16.2, '#10b981');
      drawBox3D(cx + 8, cy, z0 + 7.2, 4, 16.6, 16.2, '#d4a853');

      if (glowHeat && glowHeat > 0.05) {
        var gp = project(cx, cy, z0 + 16);
        var hg = ctx.createRadialGradient(gp.x, gp.y, 4, gp.x, gp.y, 42 * gp.scale);
        hg.addColorStop(0, 'rgba(239, 68, 68, ' + Math.min(0.65, glowHeat * 0.6) + ')');
        hg.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = hg;
        ctx.beginPath(); ctx.arc(gp.x, gp.y, 42 * gp.scale, 0, Math.PI * 2); ctx.fill();
      }

      var lbl = project(cx, cy, z0 + 36);
      ctx.save();
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold ' + Math.round(Math.max(10, 11.5 * lbl.scale)) + 'px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.shadowColor = '#000'; ctx.shadowBlur = 4;
      ctx.fillText(label, lbl.x, lbl.y);
      if (valueText) {
        ctx.fillStyle = '#00e5ff';
        ctx.font = 'bold ' + Math.round(Math.max(9.5, 10.5 * lbl.scale)) + 'px "JetBrains Mono", monospace';
        ctx.fillText(valueText, lbl.x, lbl.y + 13);
      }
      ctx.restore();
    }

    // 3D Glass Edison Bulb with Additive Bloom + Floor Light Pool
    function drawBulb3D(cx, cy, z0, power, label, subText, isClosed) {
      var intensity = isClosed ? Math.min(1, power / 12) : 0;

      // Cast warm light pool onto workbench surface!
      if (intensity > 0.02) {
        var fp = project(cx, cy, 0.5);
        var rPool = (44 + intensity * 48) * fp.scale;
        var pool = ctx.createRadialGradient(fp.x, fp.y, 4, fp.x, fp.y, rPool);
        pool.addColorStop(0, 'rgba(253, 224, 71, ' + (0.28 + intensity * 0.42) + ')');
        pool.addColorStop(0.55, 'rgba(245, 158, 11, ' + (0.1 + intensity * 0.2) + ')');
        pool.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = pool;
        ctx.beginPath(); ctx.ellipse(fp.x, fp.y, rPool, rPool * 0.58, 0, 0, Math.PI * 2); ctx.fill();
      }

      // Ceramic socket base + brass screw collar
      drawBox3D(cx, cy, z0, 34, 34, 8, '#1e293b', 'rgba(148,163,184,0.35)');
      drawCylinder3D(cx, cy, z0 + 8, 11, 13, '#b9892a', '#f2d28b');

      var gp = project(cx, cy, z0 + 38);
      var bulbR = Math.max(11, 18.5 * gp.scale);

      // Additive volumetric glow around glass
      if (intensity > 0.02) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        var rad = bulbR * (2.1 + intensity * 1.45);
        var bloom = ctx.createRadialGradient(gp.x, gp.y, bulbR * 0.2, gp.x, gp.y, rad);
        bloom.addColorStop(0, 'rgba(255, 245, 180, ' + (0.45 + intensity * 0.5) + ')');
        bloom.addColorStop(0.4, 'rgba(251, 191, 36, ' + (0.2 + intensity * 0.35) + ')');
        bloom.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = bloom;
        ctx.beginPath(); ctx.arc(gp.x, gp.y, rad, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // Glass sphere
      var glass = ctx.createRadialGradient(gp.x - bulbR * 0.3, gp.y - bulbR * 0.32, bulbR * 0.1, gp.x, gp.y, bulbR);
      if (isClosed && intensity > 0.04) {
        glass.addColorStop(0, '#fffbeb');
        glass.addColorStop(0.45, '#fde047');
        glass.addColorStop(1, 'rgba(217, 119, 6, 0.72)');
      } else {
        glass.addColorStop(0, 'rgba(226, 232, 240, 0.45)');
        glass.addColorStop(0.55, 'rgba(71, 85, 105, 0.52)');
        glass.addColorStop(1, 'rgba(15, 23, 42, 0.8)');
      }
      ctx.fillStyle = glass;
      ctx.strokeStyle = isClosed ? (intensity > 0.06 ? '#fef08a' : '#94a3b8') : '#ef4444';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(gp.x, gp.y, bulbR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      // Filament inside glass
      ctx.strokeStyle = intensity > 0.05 ? '#ffffff' : '#64748b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(gp.x - bulbR * 0.35, gp.y + bulbR * 0.35);
      ctx.lineTo(gp.x - bulbR * 0.18, gp.y - bulbR * 0.1);
      ctx.lineTo(gp.x, gp.y + bulbR * 0.12);
      ctx.lineTo(gp.x + bulbR * 0.18, gp.y - bulbR * 0.1);
      ctx.lineTo(gp.x + bulbR * 0.35, gp.y + bulbR * 0.35);
      ctx.stroke();

      // Specular glass highlight
      ctx.fillStyle = 'rgba(255,255,255,0.48)';
      ctx.beginPath();
      ctx.ellipse(gp.x - bulbR * 0.32, gp.y - bulbR * 0.35, bulbR * 0.18, bulbR * 0.11, -0.6, 0, Math.PI * 2);
      ctx.fill();

      // Floating 3D label
      ctx.save();
      ctx.textAlign = 'center';
      ctx.shadowColor = '#000'; ctx.shadowBlur = 5;
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold ' + Math.round(Math.max(10, 11.5 * gp.scale)) + 'px "JetBrains Mono", monospace';
      ctx.fillText(label, gp.x, gp.y - bulbR - 14);
      if (subText) {
        ctx.fillStyle = isClosed ? '#00e5ff' : '#fca5a5';
        ctx.font = 'bold ' + Math.round(Math.max(9, 10 * gp.scale)) + 'px "JetBrains Mono", monospace';
        ctx.fillText(subText, gp.x, gp.y - bulbR - 2);
      }
      ctx.restore();
    }

    // 3D Knife Switch (animated lever)
    function drawSwitch3D(cx, cy, z0, isClosed, label) {
      drawBox3D(cx, cy, z0, 26, 16, 5, '#1e293b', 'rgba(148,163,184,0.3)');
      var a = project(cx - 10, cy, z0 + 6);
      var b = isClosed
        ? project(cx + 10, cy, z0 + 6)
        : project(cx + 7, cy, z0 + 24);
      ctx.strokeStyle = isClosed ? '#10b981' : '#ef4444';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.fillStyle = isClosed ? '#34d399' : '#fca5a5';
      ctx.beginPath(); ctx.arc(b.x, b.y, 4.2, 0, Math.PI * 2); ctx.fill();
      if (label) {
        ctx.fillStyle = isClosed ? '#34d399' : '#f87171';
        ctx.font = 'bold 9.5px Cairo, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(label, (a.x + b.x) / 2, Math.min(a.y, b.y) - 8);
      }
    }

    // Elevated 3D Copper Wire with shadow + glowing charge particles
    function drawWire3D(points3D, color, lineWidth, phase, spacing, dotColor, showDots) {
      if (points3D.length < 2) return;
      // Ground shadow
      ctx.save();
      ctx.strokeStyle = 'rgba(0,0,0,0.36)';
      ctx.lineWidth = (lineWidth || 3.5) + 1.5;
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.beginPath();
      points3D.forEach(function (pt, idx) {
        var sp = project(pt[0], pt[1], 0.4);
        if (idx === 0) ctx.moveTo(sp.x, sp.y); else ctx.lineTo(sp.x, sp.y);
      });
      ctx.stroke();

      // Main glowing wire
      ctx.strokeStyle = color || '#38bdf8';
      ctx.lineWidth = lineWidth || 3.8;
      ctx.beginPath();
      points3D.forEach(function (pt, idx) {
        var p = project(pt[0], pt[1], pt[2]);
        if (idx === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
      });
      ctx.stroke();
      ctx.restore();

      if (!showDots) return;
      var segs = [], total = 0;
      for (var i = 0; i < points3D.length - 1; i++) {
        var dx = points3D[i + 1][0] - points3D[i][0];
        var dy = points3D[i + 1][1] - points3D[i][1];
        var dz = points3D[i + 1][2] - points3D[i][2];
        var len = Math.hypot(dx, dy, dz);
        segs.push(len); total += len;
      }
      if (total <= 0) return;
      var step = spacing || 42;
      var off = ((phase % step) + step) % step;
      ctx.save();
      for (var d = off; d < total; d += step) {
        var acc = 0;
        for (var s = 0; s < segs.length; s++) {
          if (d <= acc + segs[s]) {
            var t = (d - acc) / (segs[s] || 1);
            var px = points3D[s][0] + (points3D[s + 1][0] - points3D[s][0]) * t;
            var py = points3D[s][1] + (points3D[s + 1][1] - points3D[s][1]) * t;
            var pz = points3D[s][2] + (points3D[s + 1][2] - points3D[s][2]) * t;
            var sp2 = project(px, py, pz);
            var rr = Math.max(2.6, 4.4 * sp2.scale);
            ctx.fillStyle = dotColor || '#fde047';
            ctx.shadowColor = dotColor || '#fde047';
            ctx.shadowBlur = 9;
            ctx.beginPath(); ctx.arc(sp2.x, sp2.y, rr, 0, Math.PI * 2); ctx.fill();
            break;
          }
          acc += segs[s];
        }
      }
      ctx.restore();
    }

    // 3D Lightning Arc (Short circuit / Overload visual)
    function drawSparkArc3D(p1, p2, color) {
      var steps = 8;
      ctx.save();
      ctx.strokeStyle = color || '#fef08a';
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 14;
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (var i = 0; i <= steps; i++) {
        var t = i / steps;
        var jx = (i === 0 || i === steps) ? 0 : (Math.random() - 0.5) * 18;
        var jy = (i === 0 || i === steps) ? 0 : (Math.random() - 0.5) * 18;
        var jz = (i === 0 || i === steps) ? 0 : (Math.random() - 0.5) * 16;
        var sp = project(
          p1[0] + (p2[0] - p1[0]) * t + jx,
          p1[1] + (p2[1] - p1[1]) * t + jy,
          p1[2] + (p2[2] - p1[2]) * t + jz
        );
        if (i === 0) ctx.moveTo(sp.x, sp.y); else ctx.lineTo(sp.x, sp.y);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Floating 3D Digital LCD Meter Box
    function drawLCD3D(cx, cy, z0, text, subText, accentColor) {
      drawBox3D(cx, cy, z0, 68, 28, 30, '#0f172a', accentColor || '#10b981');
      var cp = project(cx, cy - 14.5, z0 + 16);
      ctx.save();
      var w = Math.max(46, 56 * cp.scale);
      var h = Math.max(20, 22 * cp.scale);
      ctx.fillStyle = '#020617';
      ctx.strokeStyle = accentColor || '#10b981';
      ctx.lineWidth = 1.6;
      ctx.fillRect(cp.x - w / 2, cp.y - h / 2, w, h);
      ctx.strokeRect(cp.x - w / 2, cp.y - h / 2, w, h);
      ctx.fillStyle = accentColor || '#34d399';
      ctx.font = 'bold ' + Math.round(Math.max(9.5, 11.5 * cp.scale)) + 'px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(text, cp.x, cp.y + 4);
      if (subText) {
        ctx.fillStyle = '#e2e8f0';
        ctx.font = 'bold 9.5px Cairo, sans-serif';
        ctx.fillText(subText, cp.x, cp.y - h / 2 - 5);
      }
      ctx.restore();
    }

    // Subtle 3D drag hint badge (rendered cleanly RTL for Arabic)
    function drawHintBadge(customText) {
      ctx.save();
      try { ctx.direction = 'rtl'; } catch (e) {}
      ctx.fillStyle = 'rgba(7, 13, 26, 0.72)';
      ctx.strokeStyle = 'rgba(0, 229, 255, 0.32)';
      ctx.lineWidth = 1;
      var txt = customText || '🖱️ اسحب لتدوير المشهد 3D';
      ctx.font = 'bold 11px Cairo, sans-serif';
      var tw = ctx.measureText(txt).width + 18;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(10, 10, tw, 24, 999) : ctx.rect(10, 10, tw, 24);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#bae6fd';
      ctx.textAlign = 'right';
      ctx.fillText(txt, 10 + tw - 9, 26);
      ctx.restore();
    }

    return {
      ctx: ctx,
      width: baseW,
      height: baseH,
      cam: cam,
      project: project,
      setPreset: setPreset,
      tickCamera: tickCamera,
      spawnSparks: spawnSparks,
      drawSparks: drawSparks,
      clearBackdrop: clearBackdrop,
      poly: poly,
      drawWorkbench: drawWorkbench,
      drawBox3D: drawBox3D,
      drawCylinder3D: drawCylinder3D,
      drawBattery3D: drawBattery3D,
      drawResistor3D: drawResistor3D,
      drawBulb3D: drawBulb3D,
      drawSwitch3D: drawSwitch3D,
      drawWire3D: drawWire3D,
      drawSparkArc3D: drawSparkArc3D,
      drawLCD3D: drawLCD3D,
      drawHintBadge: drawHintBadge
    };
  }

  // Global camera button binder helper
  function bindCameraButtons(stage, prefix) {
    document.querySelectorAll('[data-cam-' + prefix + ']').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var preset = btn.getAttribute('data-cam-' + prefix);
        stage.setPreset(preset);
        if (preset === 'orbit') {
          btn.classList.toggle('active', stage.cam.autoOrbit);
        } else {
          var orbitBtn = document.querySelector('[data-cam-' + prefix + '="orbit"]');
          if (orbitBtn) orbitBtn.classList.remove('active');
        }
      });
    });
  }

  // Bind global sound toggle buttons once
  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-sound-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        SoundFX.toggle();
      });
    });
  });

  window.PhysicsApp.Lab3D = {
    create3DStage: create3DStage,
    bindCameraButtons: bindCameraButtons,
    SoundFX: SoundFX,
    shadeHex: shadeHex
  };
})();
