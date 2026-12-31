/* =========================================================
   محرك عرض المعادلات الرياضية (KaTeX + بديل كسور CSS محلي)
   يدعم البسط والمقام الطبيعي دون إظهار أي كود LaTeX خام
   ========================================================= */
(function () {
  'use strict';

  window.PhysicsApp = window.PhysicsApp || {};

  function escapeHTML(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * Read a balanced brace group starting at index `pos` (where str[pos] === '{')
   */
  function readBraceGroup(str, pos) {
    if (str[pos] !== '{') return null;
    var depth = 0;
    for (var i = pos; i < str.length; i++) {
      if (str[i] === '{') depth++;
      else if (str[i] === '}') {
        depth--;
        if (depth === 0) {
          return { content: str.slice(pos + 1, i), next: i + 1 };
        }
      }
    }
    return null;
  }

  /**
   * Convert a safe subset of LaTeX to native HTML/CSS fractions & symbols
   * (Offline fallback when KaTeX CDN is unreachable)
   */
  function texToFallbackHTML(tex) {
    var s = String(tex || '').trim();
    var out = '';
    var i = 0;

    while (i < s.length) {
      // \frac{num}{den} or \dfrac{num}{den}
      if (s.startsWith('\\frac', i) || s.startsWith('\\dfrac', i)) {
        var cmdLen = s.startsWith('\\dfrac', i) ? 6 : 5;
        var p = i + cmdLen;
        while (p < s.length && s[p] === ' ') p++;
        var num = readBraceGroup(s, p);
        if (num) {
          var q = num.next;
          while (q < s.length && s[q] === ' ') q++;
          var den = readBraceGroup(s, q);
          if (den) {
            out += '<span class="m-frac"><span class="m-num">' + texToFallbackHTML(num.content) + '</span><span class="m-den">' + texToFallbackHTML(den.content) + '</span></span>';
            i = den.next;
            continue;
          }
        }
      }

      // \text{...} or \mathrm{...}
      if (s.startsWith('\\text{', i) || s.startsWith('\\mathrm{', i) || s.startsWith('\\mathbf{', i)) {
        var openIdx = s.indexOf('{', i);
        var grp = readBraceGroup(s, openIdx);
        if (grp) {
          out += '<span style="font-style:normal;font-family:var(--font-body)">' + escapeHTML(grp.content) + '</span>';
          i = grp.next;
          continue;
        }
      }

      // \sqrt{...}
      if (s.startsWith('\\sqrt{', i)) {
        var sq = readBraceGroup(s, i + 5);
        if (sq) {
          out += '<span style="white-space:nowrap">&radic;<span style="border-top:1.4px solid currentColor;padding:0 2px;">' + texToFallbackHTML(sq.content) + '</span></span>';
          i = sq.next;
          continue;
        }
      }

      // Commands / Greek / Operators
      var cmdMatch = s.slice(i).match(/^\\([a-zA-Z]+|[,;\s])/);
      if (cmdMatch) {
        var cmd = cmdMatch[1];
        var map = {
          Delta: '&Delta;',
          Omega: '&Omega;',
          Sigma: '&Sigma;',
          sum: '&sum;',
          times: '&times;',
          cdot: '&middot;',
          div: '&divide;',
          approx: '&approx;',
          Rightarrow: '&rArr;',
          rightarrow: '&rarr;',
          to: '&rarr;',
          leq: '&le;',
          geq: '&ge;',
          neq: '&ne;',
          parallel: '&#8741;',
          perp: '&perp;',
          pm: '&plusmn;',
          infty: '&infin;',
          mu: '&mu;',
          alpha: '&alpha;',
          beta: '&beta;',
          theta: '&theta;',
          rho: '&rho;',
          pi: '&pi;',
          left: '',
          right: '',
          quad: '&nbsp;&nbsp;',
          qquad: '&nbsp;&nbsp;&nbsp;&nbsp;',
          ',': '&nbsp;',
          ';': '&nbsp;',
          ' ': '&nbsp;'
        };
        if (Object.prototype.hasOwnProperty.call(map, cmd)) {
          out += map[cmd];
        } else {
          out += escapeHTML(cmd);
        }
        i += cmdMatch[0].length;
        continue;
      }

      // Subscript _{...} or _x
      if (s[i] === '_') {
        if (s[i + 1] === '{') {
          var sub = readBraceGroup(s, i + 1);
          if (sub) {
            out += '<sub>' + texToFallbackHTML(sub.content) + '</sub>';
            i = sub.next;
            continue;
          }
        } else if (i + 1 < s.length) {
          out += '<sub>' + escapeHTML(s[i + 1]) + '</sub>';
          i += 2;
          continue;
        }
      }

      // Superscript ^{...} or ^x
      if (s[i] === '^') {
        if (s[i + 1] === '{') {
          var sup = readBraceGroup(s, i + 1);
          if (sup) {
            out += '<sup>' + texToFallbackHTML(sup.content) + '</sup>';
            i = sup.next;
            continue;
          }
        } else if (i + 1 < s.length) {
          out += '<sup>' + escapeHTML(s[i + 1]) + '</sup>';
          i += 2;
          continue;
        }
      }

      // Plain braces (group)
      if (s[i] === '{' || s[i] === '}') {
        i++;
        continue;
      }

      // Minus sign looks sharper as &minus;
      if (s[i] === '-') {
        out += '&minus;';
        i++;
        continue;
      }

      out += escapeHTML(s[i]);
      i++;
    }

    return out;
  }

  /**
   * Render a single LaTeX string safely to HTML (uses KaTeX if loaded, else CSS fraction fallback)
   */
  function renderTex(tex, displayMode) {
    var clean = String(tex || '').trim();
    if (!clean) return '';

    if (window.katex && typeof window.katex.renderToString === 'function') {
      try {
        return window.katex.renderToString(clean, {
          displayMode: Boolean(displayMode),
          throwOnError: false,
          strict: false,
          trust: false
        });
      } catch (e) {
        // Fall through to native fraction fallback
      }
    }

    var fallback = '<span class="m-expr">' + texToFallbackHTML(clean) + '</span>';
    return displayMode
      ? '<div class="math-block" dir="ltr">' + fallback + '</div>'
      : '<span class="math-inline" dir="ltr">' + fallback + '</span>';
  }

  /**
   * Safely process all $$...$$ and $...$ inside a DOM container
   * Uses auto-render if KaTeX auto-render is present; otherwise replaces inline/block nodes cleanly.
   */
  function renderMathInElementSafe(root) {
    var target = root || document.body;
    if (!target) return;

    // 1. First render explicit data-tex placeholders (dynamic formulas from simulators)
    var texNodes = target.querySelectorAll('[data-tex]');
    texNodes.forEach(function (el) {
      var tex = el.getAttribute('data-tex') || '';
      var isDisplay = el.getAttribute('data-display') === 'true';
      el.innerHTML = renderTex(tex, isDisplay);
      el.setAttribute('dir', 'ltr');
    });

    // 2. If KaTeX + renderMathInElement are available, run official auto-render
    if (typeof window.renderMathInElement === 'function' && window.katex) {
      try {
        window.renderMathInElement(target, {
          delimiters: [
            { left: '$$', right: '$$', display: true },
            { left: '$', right: '$', display: false }
          ],
          throwOnError: false,
          strict: false,
          trust: false,
          ignoredTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code', 'option']
        });
        return;
      } catch (err) {
        // Fallback below
      }
    }

    // 3. Offline fallback walker for text nodes containing $$...$$ or $...$
    var walker = document.createTreeWalker(
      target,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode: function (node) {
          if (!node.nodeValue || node.nodeValue.indexOf('$') === -1) {
            return NodeFilter.FILTER_REJECT;
          }
          var p = node.parentElement;
          if (!p) return NodeFilter.FILTER_REJECT;
          var tag = p.tagName.toLowerCase();
          if (tag === 'script' || tag === 'style' || tag === 'textarea' || tag === 'code' || tag === 'pre' || p.closest('.katex,.m-expr')) {
            return NodeFilter.FILTER_REJECT;
          }
          return NodeFilter.FILTER_ACCEPT;
        }
      }
    );

    var nodes = [];
    while (walker.nextNode()) {
      nodes.push(walker.currentNode);
    }

    nodes.forEach(function (textNode) {
      var text = textNode.nodeValue;
      var parts = [];
      var regex = /(\$\$[\s\S]+?\$\$|\$[^\$\n]+?\$)/g;
      var lastIndex = 0;
      var match;

      while ((match = regex.exec(text)) !== null) {
        if (match.index > lastIndex) {
          parts.push({ type: 'text', value: text.slice(lastIndex, match.index) });
        }
        var raw = match[0];
        if (raw.startsWith('$$')) {
          parts.push({ type: 'display', value: raw.slice(2, -2) });
        } else {
          parts.push({ type: 'inline', value: raw.slice(1, -1) });
        }
        lastIndex = regex.lastIndex;
      }

      if (parts.length === 0) return;
      if (lastIndex < text.length) {
        parts.push({ type: 'text', value: text.slice(lastIndex) });
      }

      var frag = document.createDocumentFragment();
      parts.forEach(function (part) {
        if (part.type === 'text') {
          frag.appendChild(document.createTextNode(part.value));
        } else {
          var wrapper = document.createElement(part.type === 'display' ? 'div' : 'span');
          wrapper.innerHTML = renderTex(part.value, part.type === 'display');
          while (wrapper.firstChild) {
            frag.appendChild(wrapper.firstChild);
          }
        }
      });

      textNode.parentNode.replaceChild(frag, textNode);
    });
  }

  window.PhysicsApp.escapeHTML = escapeHTML;
  window.PhysicsApp.renderTex = renderTex;
  window.PhysicsApp.renderMathInElementSafe = renderMathInElementSafe;
})();
