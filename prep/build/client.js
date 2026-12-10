/* Runs on the page. Loads nothing from anywhere.
   localStorage is used only for the theme, the rail's state and the sitting log, and
   every read and write of it is wrapped, so a private window or blocked site data
   simply means those three do not persist. Nothing else depends on it. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) {
    return Array.prototype.slice.call((r || document).querySelectorAll(s));
  };
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
  };
  var norm = function (s) {
    return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
  };

  /* ---- PATCH3-WAS: a changed line opens the line it replaced; a marker opens a removed block ---- */
  function toggleWas(el) {
    var open = !el.classList.contains('open');
    el.classList.toggle('open', open);
    el.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  function wasTarget(t) {
    while (t && t !== document) {
      if (t.classList && (t.classList.contains('gone')
        || (t.classList.contains('chg') && t.getAttribute('role') === 'button'))) return t;
      t = t.parentNode;
    }
    return null;
  }
  document.addEventListener('click', function (e) {
    var sel = window.getSelection && String(window.getSelection());
    if (sel) return;                       /* selecting code to copy is not a click */
    var t = wasTarget(e.target);
    if (t) toggleWas(t);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var t = wasTarget(e.target);
    if (t && t === e.target) { e.preventDefault(); toggleWas(t); }
  });

  /* ---- theme: system, light, dark ---- */
  var root = document.documentElement;
  var saved = store.get('theme');
  if (saved === 'dark' || saved === 'light') root.setAttribute('data-theme', saved);
  var tbtn = $('.theme');
  function themeLabel() {
    var t = root.getAttribute('data-theme');
    return t === 'dark' ? 'Theme: dark' : t === 'light' ? 'Theme: light' : 'Theme: system';
  }
  if (tbtn) {
    tbtn.textContent = themeLabel();
    tbtn.addEventListener('click', function () {
      var t = root.getAttribute('data-theme');
      var next = t === 'dark' ? 'light' : t === 'light' ? '' : 'dark';
      if (next) root.setAttribute('data-theme', next); else root.removeAttribute('data-theme');
      store.set('theme', next);
      tbtn.textContent = themeLabel();
    });
  }

  /* ---- the unit list folds away from its own control, and the column re-centres.
         The handle at the screen edge is what brings it back, because a control for
         something you cannot see has to be somewhere you can. ---- */
  var railBtn = $('.railbtn'), railHandle = $('.rail-handle');
  if (railBtn && railHandle) {
    var railOff = store.get('rail') === 'off';
    var drawRail = function () {
      document.body.classList.toggle('rail-off', railOff);
      railBtn.setAttribute('aria-expanded', railOff ? 'false' : 'true');
      railHandle.setAttribute('aria-expanded', railOff ? 'false' : 'true');
    };
    var setRail = function (next) {
      railOff = next;
      store.set('rail', railOff ? 'off' : 'on');
      drawRail();
      (railOff ? railHandle : railBtn).focus();
    };
    railBtn.addEventListener('click', function () { setRail(true); });
    railHandle.addEventListener('click', function () { setRail(false); });
    drawRail();
  }

  /* ---- answer before the reveal, and answer before opening the answer ---- */
  $$('.predict, .check').forEach(function (box) {
    var btn = $('.reveal', box), ans = $('.a', box), input = $('input', box);
    if (!btn) return;
    btn.addEventListener('click', function () {
      ans.hidden = false;
      btn.disabled = true;
      if (input) {
        var keys = (ans.getAttribute('data-keys') || '').split('|').map(norm);
        var mine = norm(input.value);
        var ok = mine && keys.some(function (k) { return k && mine.indexOf(k) >= 0; });
        var v = document.createElement('span');
        v.className = 'verdict ' + (ok ? 'ok' : 'no');
        v.textContent = ok ? 'that matches' : 'not the same — read mine against yours';
        btn.after(v);
      }
    });
    if (input) {
      input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); btn.click(); }
      });
    }
  });

  /* ---- the stepper: every frame comes from a recording, never from markup ---- */
  $$('.stepper').forEach(function (fig) {
    var tracks = $$('script[data-rec]', fig).map(function (s) {
      return { label: s.getAttribute('data-label'), rec: JSON.parse(s.textContent) };
    });
    var predicts = JSON.parse(($('script.predicts', fig) || { textContent: '{}' }).textContent);
    var ui = $('.stepper-ui', fig);
    if (!ui || !tracks.length) return;
    var ti = 0, fi = -1, answered = {};
    function frames() { return tracks[ti].rec.frames; }

    function render() {
      var fr = frames(), f = fi >= 0 ? fr[fi] : null, prev = fi > 0 ? fr[fi - 1] : null;
      // What the boxes ARE is the recording's business, not this file's. A list of
      // nodes has sentinels at its ends and an index under it; a heap of stamps has
      // neither. Anything a recording does not say keeps the list's own wording.
      var rec = tracks[ti].rec;
      var ends = rec.ends !== false;
      // A recording whose boxes have no order (the nodes of a cluster) says
      // ordered: false, and gets no recency colours and no arrows between boxes.
      var ordered = rec.ordered !== false;
      var h = '<div class="st-ctl">'
        + '<button type="button" class="prev"' + (fi < 0 ? ' disabled' : '') + '>Back</button>'
        + '<button type="button" class="next primary"'
        + (fi >= fr.length - 1 ? ' disabled' : '') + '>'
        + (fi < 0 ? 'Start' : 'Next') + '</button>'
        + '<span class="count">' + (fi + 1) + ' of ' + fr.length + '</span>';
      if (tracks.length > 1) {
        h += '<span class="tracks" role="group" aria-label="which version">'
          + tracks.map(function (t, i) {
            return '<button type="button" data-t="' + i + '" aria-pressed="'
              + (i === ti) + '">' + t.label + '</button>';
          }).join('') + '</span>';
      }
      h += '</div>';
      h += '<div class="st-script">' + fr.map(function (x, i) {
        return '<span class="' + (i === fi ? 'now' : i < fi ? 'done' : '') + '">'
          + x.op + '</span>';
      }).join('') + '</div>';

      if (!f) {
        h += '<p class="muted">Nothing has happened yet. Press Start.</p>';
      } else {
        h += '<div class="st-op">' + f.op
          + (f.result ? '<span class="ret">' + f.result + '</span>' : '')
          + (f.evicted ? '<span class="ev">evicted ' + f.evicted + '</span>' : '')
          + '</div>';
        h += '<div class="st-list">'
          + (ends ? '<span class="st-node sent">head<small>sentinel</small></span>' : '');
        f.list.forEach(function (cell, i) {
          var cls = 'st-node';
          var lab = '';
          if (cell.mark === 'stale') { cls += ' stale'; lab = 'the index forgot this'; }
          else if (cell.mark === 'victim') { cls += ' victim'; lab = 'leaves next'; }
          else if (cell.mark === 'pinned') { cls += ' pinned'; lab = 'pinned'; }
          else if (ordered && i === 0) { cls += ' mru'; lab = 'most recent'; }
          else if (ordered && i === f.list.length - 1) { cls += ' lru'; lab = 'least recent'; }
          if (cell.mark === 'new') lab = lab ? lab + ', new' : 'new';
          if (cell.mark === 'moved') lab = lab ? lab + ', just moved' : 'just moved';
          if (typeof cell.note === 'string') lab = cell.note;
          h += ((i || ends) && ordered ? '<span class="st-arrow"></span>' : '')
            + '<span class="' + cls + '">'
            + cell.key + (cell.value === '' ? '' : ':' + cell.value)
            + '<small>' + lab + '</small></span>';
        });
        if (ends) {
          h += '<span class="st-arrow"></span>'
            + '<span class="st-node sent">tail<small>sentinel</small></span>';
        }
        if (f.evicted) {
          h += '<span class="st-node gone">' + f.evicted + '<small>gone</small></span>';
        }
        h += '</div>';
        h += '<div class="st-index"><span class="lab">'
          + (rec.indexLabel || 'index') + '</span>'
          + f.index.map(function (key) {
            var isNew = !prev || prev.index.indexOf(key) < 0;
            return '<span class="kv' + (isNew ? ' chg' : '') + '">' + key + '</span>';
          }).join('');
        if (prev) {
          prev.index.forEach(function (key) {
            if (f.index.indexOf(key) < 0) {
              h += '<span class="kv dropped">' + key + '</span>';
            }
          });
        }
        h += '</div>';
      }
      h += '<div class="st-legend">' + (rec.legend
        || 'Boxes are list nodes, most recent on the left, with '
        + 'the two sentinels at the ends. Below them is the index: the keys it can find. '
        + 'A hatched box is a node the index no longer points at.') + '</div>';
      ui.innerHTML = h;
      $('.prev', ui).addEventListener('click', function () {
        fi = Math.max(-1, fi - 1); render();
      });
      $('.next', ui).addEventListener('click', advance);
      $$('.tracks button', ui).forEach(function (b) {
        b.addEventListener('click', function () {
          ti = +b.getAttribute('data-t');
          fi = Math.min(fi, frames().length - 1);
          render();
        });
      });
    }

    function advance() {
      var nextIdx = fi + 1, key = ti + ':' + nextIdx, ask = predicts[nextIdx];
      if (ask && !answered[key]) { showPredict(nextIdx, ask, key); return; }
      fi = Math.min(frames().length - 1, nextIdx);
      render();
    }

    function showPredict(idx, ask, key) {
      var op = frames()[idx].op;
      var box = document.createElement('div');
      box.className = 'st-predict';
      box.innerHTML = '<p><span class="tag">Before this step runs</span> <code>' + op
        + '</code> — ' + ask.q + '</p><div class="row">'
        + '<input type="text" aria-label="your answer" autocomplete="off">'
        + '<button type="button" class="primary">Show mine</button>'
        + '<span class="verdict"></span></div><p class="ans" hidden></p>';
      var old = $('.st-predict', ui);
      if (old) old.remove();
      $('.st-ctl', ui).after(box);
      var inp = $('input', box), btn = $('button', box);
      function go() {
        var keys = (ask.keys || '').split('|').map(norm);
        var mine = norm(inp.value);
        var ok = mine && keys.some(function (k) { return k && mine.indexOf(k) >= 0; });
        var v = $('.verdict', box);
        v.className = 'verdict ' + (ok ? 'ok' : 'no');
        v.textContent = ok ? 'that matches' : 'not that';
        var a = $('.ans', box);
        a.hidden = false;
        a.innerHTML = '<b>Mine:</b> ' + ask.a;
        answered[key] = true;
        btn.textContent = 'Carry on';
        btn.onclick = function () { fi = idx; render(); };
      }
      btn.addEventListener('click', go);
      inp.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); btn.click(); }
      });
      inp.focus();
    }

    fig.addEventListener('keydown', function (e) {
      if (e.target.tagName === 'INPUT') return;
      if (e.key === 'ArrowRight') { e.preventDefault(); advance(); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); fi = Math.max(-1, fi - 1); render(); }
    });
    render();
  });

  /* ---- fill the blanks, checked line by line (spacing ignored, code is not) ---- */
  $$('.completion').forEach(function (box) {
    var answers = JSON.parse(atob(box.getAttribute('data-answers')));
    $('.grade', box).addEventListener('click', function () {
      var right = 0, all = $$('.blank', box);
      all.forEach(function (inp) {
        var want = answers[inp.getAttribute('data-n')].replace(/\s+/g, '');
        var got = inp.value.replace(/\s+/g, '');
        var ok = want === got;
        inp.className = 'blank ' + (ok ? 'ok' : 'no');
        if (ok) right++;
      });
      $('.result', box).textContent = right + ' of ' + all.length + ' lines right'
        + (right === all.length ? ' — that is the whole mechanism.'
          : '. Fix the marked ones and check again.');
    });
  });

  /* ---- the cold rep: a clock, and a prompt you can print ---- */
  $$('.cold').forEach(function (box) {
    var t = $('.timer', box);
    if (!t) return;
    var total = +t.getAttribute('data-minutes') * 60, left = total, tick = null;
    var clock = $('.clock', t), start = $('.start', t);
    var pause = $('.pause', t), reset = $('.reset', t);
    function show() {
      var m = Math.floor(Math.abs(left) / 60), s = Math.abs(left) % 60;
      clock.textContent = (left < 0 ? '-' : '') + (m < 10 ? '0' : '') + m
        + ':' + (s < 10 ? '0' : '') + s;
      t.classList.toggle('over', left <= 0);
    }
    start.addEventListener('click', function () {
      if (tick) return;
      tick = setInterval(function () { left--; show(); }, 1000);
      start.hidden = true; pause.hidden = false;
    });
    pause.addEventListener('click', function () {
      clearInterval(tick); tick = null;
      start.hidden = false; pause.hidden = true; start.textContent = 'Resume';
    });
    reset.addEventListener('click', function () {
      clearInterval(tick); tick = null; left = total; show();
      start.hidden = false; pause.hidden = true; start.textContent = 'Start';
    });
    var pr = $('.doprint', box);
    if (pr) {
      pr.addEventListener('click', function () {
        var sheet = $('#print-sheet');
        if (!sheet) {
          sheet = document.createElement('div');
          sheet.id = 'print-sheet';
          document.body.appendChild(sheet);
        }
        sheet.innerHTML = '<h1>' + document.title + '</h1>' + $('.printable', box).innerHTML;
        document.body.classList.add('print-prompt');
        window.print();
        document.body.classList.remove('print-prompt');
      });
    }
    show();
  });

  /* ---- the interview-day sheet prints on its own, two columns to a page ---- */
  $$('.sheet').forEach(function (box) {
    var pr = $('.doprint', box);
    if (!pr) return;
    pr.addEventListener('click', function () {
      var sheet = $('#print-sheet');
      if (!sheet) {
        sheet = document.createElement('div');
        sheet.id = 'print-sheet';
        document.body.appendChild(sheet);
      }
      sheet.className = 'dense';
      sheet.innerHTML = $('.printable', box).innerHTML;
      document.body.classList.add('print-prompt');
      window.print();
      document.body.classList.remove('print-prompt');
      sheet.className = '';
    });
  });

  /* ---- a rubric counts itself ---- */
  $$('.rubric').forEach(function (list) {
    var out = list.nextElementSibling;
    function count() {
      var boxes = $$('input', list);
      var done = boxes.filter(function (b) { return b.checked; }).length;
      if (out) {
        out.textContent = done + ' of ' + boxes.length
          + (done >= Math.ceil(boxes.length * 0.75) ? ' — that is a pass on the talk.'
            : '. The unticked ones are what to rehearse next.');
      }
    }
    $$('input', list).forEach(function (b) { b.addEventListener('change', count); });
    count();
  });

  /* ---- the sitting log: what each sitting cost, and whether it passed ---- */
  var log = $('.log');
  if (log) {
    var KEY = 'sittings', rows = [];
    try { rows = JSON.parse(store.get(KEY) || '[]'); } catch (e) { rows = []; }
    function draw() {
      var tb = $('tbody', log);
      tb.innerHTML = rows.map(function (r, i) {
        return '<tr><td>' + r.date + '</td><td>' + r.unit + '</td>'
          + '<td class="num">' + r.min + '</td><td>' + r.result + '</td>'
          + '<td>' + (r.note || '') + '</td>'
          + '<td><button type="button" data-i="' + i + '" class="del">remove</button></td></tr>';
      }).join('') || '<tr><td colspan="6" class="muted">Nothing recorded yet.</td></tr>';
      $$('.del', tb).forEach(function (b) {
        b.addEventListener('click', function () {
          rows.splice(+b.getAttribute('data-i'), 1);
          store.set(KEY, JSON.stringify(rows));
          draw();
        });
      });
      $('textarea', log).value = JSON.stringify(rows, null, 1);
    }
    $('.addrow', log).addEventListener('click', function () {
      rows.push({
        date: new Date().toISOString().slice(0, 10),
        unit: $('#s-unit', log).value,
        min: +$('#s-min', log).value || 0,
        result: $('#s-res', log).value,
        note: $('#s-note', log).value
      });
      store.set(KEY, JSON.stringify(rows));
      $('#s-note', log).value = '';
      draw();
    });
    $('.importrows', log).addEventListener('click', function () {
      var msg = $('.import-msg', log);
      try {
        rows = JSON.parse($('textarea', log).value);
        store.set(KEY, JSON.stringify(rows));
        if (msg) msg.textContent = 'imported ' + rows.length + ' rows';
        draw();
      } catch (e) {
        if (msg) msg.textContent = 'that is not valid JSON, so nothing was imported';
      }
    });
    draw();
  }
})();
