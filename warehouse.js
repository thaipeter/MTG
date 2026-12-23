/* ผังคลัง 3 มิติ — กำหนดตำแหน่งจัดเก็บ (เฉพาะแอดมิน)
   รหัสตำแหน่ง = แล็ค-ชั้น-ช่อง เช่น A-2-5  (เก็บในช่อง Location ของสินค้า คั่นหลายตำแหน่งด้วย ", ")
   ข้อมูลแล็คเก็บในตาราง storage_racks ผ่าน notes-api (webRackList / webRackSave / webRackDelete) */
(function () {
  var CW = 30, DEP = 54, LH = 66, POST = 4;      // กว้างต่อช่อง, ลึก, สูงต่อชั้น (หน่วยพิกเซลในฉาก)
  var PER_PAGE = 6;                               // จำนวนแล็คที่วาดพร้อมกัน
  var S = window._wm = { racks: [], loaded: false, zone: 'all', focus: '', q: '', sel: '', rot: -24, tilt: 56, zoom: 1, edit: false, page: 0, occ: {}, legacy: 0, pick: null, built: false, sim: null, rpos: {}, caps: {}, capsOk: false, capMode: false, capQ: '', capCat: '', tgt: null, bd: null, it: '' };
  function O() { return S.sim ? S.sim.occ : S.occ; }

  function $(id) { return document.getElementById(id); }
  function esc(s) { return (typeof escapeHtml === 'function') ? escapeHtml(String(s == null ? '' : s)) : String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function call(fn, args) { return _ntdCall(fn, args || []); }
  function allItems() { return (allData.items || []).concat(allData.tools || []); }
  function isTool(it) { return (allData.tools || []).indexOf(it) !== -1; }
  var TOKEN = /^([A-Z0-9]+)-(\d+)-(\d+)$/;
  function tokens(loc) { return String(loc || '').split(/[,;\n]/).map(function (t) { return t.trim(); }).filter(Boolean); }
  function rackById(id) { for (var i = 0; i < S.racks.length; i++) if (S.racks[i].id === id) return S.racks[i]; return null; }

  // ---------- ข้อมูล ----------
  function index() {
    S.occ = {}; var legacy = {};
    allItems().forEach(function (it) {
      tokens(it.location).forEach(function (t) {
        var u = t.toUpperCase(), m = u.match(TOKEN);
        if (m && rackById(m[1])) (S.occ[u] = S.occ[u] || []).push(it); else legacy[it.code] = 1;
      });
    });
    S.legacy = Object.keys(legacy).length;
  }
  function load(cb) {
    call('webRackList', []).then(function (r) {
      if (r && r.success) { S.racks = r.racks || []; S.loaded = true; }
      else alertBox((r && r.error) || 'โหลดผังไม่สำเร็จ', 'danger');
      cb && cb();
    }).catch(function (e) { alertBox(String(e && e.message || e), 'danger'); cb && cb(); });
  }
  // ---------- 1 กล่องใส่ได้กี่ชิ้น (ตาราง item_box_capacity ผ่าน box-api) ----------
  function loadCaps(cb) {
    call('webBoxCapList', []).then(function (r) { if (!r || !r.success) throw new Error((r && r.error) || 'โหลดจำนวนต่อกล่องไม่สำเร็จ'); S.caps = r.caps || {}; S.capsOk = true; cb && cb(); })
      .catch(function (e) { alertBox('โหลดจำนวนต่อกล่องไม่สำเร็จ: ' + esc(e.message || e), 'danger'); cb && cb(); });
  }
  function capOf(it) { return Number(S.caps[it.code]) || 0; }
  function boxesOf(it) { var c = capOf(it); return c ? Math.max(1, Math.ceil((Number(it.stock) || 0) / c)) : 0; }
  function num(n) { return Number(n || 0).toLocaleString('en-US'); }
  // กล่องนี้เป็นกล่องที่เท่าไหร่ของสินค้า และควรมีกี่ชิ้น
  function boxNote(it, code) {
    var c = capOf(it); if (!c) return '';
    var l = S.sim ? (S.sim.assign[it.code] || []) : tokens(it.location).map(function (t) { return t.toUpperCase(); }).filter(function (t) { return TOKEN.test(t); });
    var i = l.indexOf(code), st = Number(it.stock) || 0; if (i < 0) return '';
    var need = boxesOf(it);
    return 'กล่องที่ ' + (i + 1) + '/' + l.length + ' · ใส่ ' + num(Math.max(0, Math.min(c, st - i * c))) + ' ' + esc(it.unit || 'ชิ้น') + (need > l.length ? ' <b style="color:#f87171">ยังขาดอีก ' + (need - l.length) + ' กล่อง</b>' : '');
  }
  function capInput(it) {
    return '<label class="wm-cap">กล่องละ <input type="number" min="0" step="1" inputmode="numeric" placeholder="–" value="' + (capOf(it) || '') + '" data-cap="' + esc(it.code) + '" onchange="wmCapSave(this)"> ' + esc(it.unit || 'ชิ้น') + '</label>';
  }
  window.wmCapSave = function (inp) {
    var code = inp.getAttribute('data-cap'), v = String(inp.value).trim(), old = S.caps[code] || '';
    if (inp.validity && inp.validity.badInput || (v !== '' && !/^\d+$/.test(v))) { alertBox('ใส่เป็นเลขจำนวนเต็ม เช่น 1 หรือ 2', 'warning'); inp.value = old; return; }
    inp.disabled = true;
    call('webBoxCapSave', [{ code: code, perBox: v }]).then(function (r) {
      if (!r || !r.success) throw new Error((r && r.error) || 'บันทึกไม่สำเร็จ');
      if (r.perBox) S.caps[code] = r.perBox; else delete S.caps[code];
      inp.disabled = false;
      if (S.capMode) { var c = document.querySelector('[data-capn="' + (window.CSS && CSS.escape ? CSS.escape(code) : code) + '"]'), it = findItem(code); if (c && it) c.innerHTML = capCell(it); capSum(); inp.classList.add('saved'); setTimeout(function () { inp.classList.remove('saved'); }, 1200); return; }
      if (S.sim) { var hi = S.sim.hi; S.sim = simBuild(S.sim.k, S.sim.order); S.sim.hi = hi; if (S.sel) S.sel = (S.sim.assign[code] || [''])[0]; if (S.tgt) S.tgt = S.sel ? S.sim.assign[code].filter(function (c) { return c.split('-')[0] === S.sel.split('-')[0]; }) : null; }
      drawWorld(); side();
    }).catch(function (e) { inp.disabled = false; inp.value = old; alertBox(esc(e.message || e), 'danger'); });
  };
  function capCell(it) { var b = boxesOf(it); return b ? '<b>' + num(b) + '</b> กล่อง' : '<span class="text-muted">วางรวมช่อง</span>'; }
  function capSum() {
    var el = $('wmCapSum'); if (!el) return; var n = 0, b = 0; allItems().forEach(function (it) { var x = boxesOf(it); if (x) { n++; b += x; } });
    el.innerHTML = 'ตั้งไว้แล้ว <b>' + num(n) + '</b> รายการ ใช้รวม <b>' + num(b) + '</b> กล่อง';
  }
  function capRows() {
    var q = S.capQ.trim().toLowerCase(), l = allItems().filter(function (it) {
      if (S.capCat === '*set') { if (!capOf(it)) return false; } else if (S.capCat && String(it.category || '') !== S.capCat) return false;
      return !q || (String(it.code) + ' ' + String(it.name) + ' ' + String(it.partNo || '')).toLowerCase().indexOf(q) !== -1;
    }).sort(natCmp), show = l.slice(0, 100);
    $('wmCapRows').innerHTML = show.map(function (it) { return '<tr><td><div class="fw-semibold">' + esc(it.name) + '</div><div class="small text-muted">' + esc(it.code) + ' · ' + esc(it.category || '') + '</div></td><td class="text-end">' + num(it.stock) + ' ' + esc(it.unit || '') + '</td><td>' + capInput(it) + '</td><td data-capn="' + esc(it.code) + '">' + capCell(it) + '</td></tr>'; }).join('') || '<tr><td colspan="4" class="text-center text-muted">ไม่พบสินค้า</td></tr>';
    $('wmCapMore').textContent = l.length > show.length ? 'แสดง 100 จาก ' + num(l.length) + ' รายการ พิมพ์ค้นหาหรือเลือกหมวดเพื่อให้แคบลง' : num(l.length) + ' รายการ';
  }
  function renderCap() {
    var cats = {}; allItems().forEach(function (it) { if (it.category) cats[it.category] = 1; });
    $('wmBody').innerHTML = '<div class="table-container p-3"><div class="d-flex flex-wrap justify-content-between gap-2 mb-2"><div><h6 class="fw-bold mb-1">1 กล่องใส่ได้กี่ชิ้น</h6><div class="small text-muted">ใส่เฉพาะอะไหล่ชิ้นใหญ่ เช่น 1 หรือ 2 ชิ้นเล็กปล่อยว่างไว้ ระบบจะวางรวมช่องกันเอง พิมพ์เลขแล้วกด Enter = บันทึก</div></div><div id="wmCapSum" class="small"></div></div>' +
      '<div class="d-flex flex-wrap gap-2 mb-2"><input class="form-control form-control-sm" style="flex:1 1 220px;width:auto" placeholder="ค้นหา ชื่อ / รหัส / Part No." value="' + esc(S.capQ) + '" oninput="wmCapFilter(this.value,null)"><select class="form-select form-select-sm" style="flex:0 1 220px;width:auto" onchange="wmCapFilter(null,this.value)"><option value="">ทุกหมวด</option><option value="*set"' + (S.capCat === '*set' ? ' selected' : '') + '>เฉพาะที่ตั้งไว้แล้ว</option>' + Object.keys(cats).sort(function (a, b) { return a.localeCompare(b, 'th'); }).map(function (c) { return '<option value="' + esc(c) + '"' + (S.capCat === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select></div>' +
      '<div class="table-responsive"><table class="table table-sm align-middle"><thead><tr><th>สินค้า</th><th class="text-end">คงเหลือ</th><th>กล่องละ</th><th>ต้องใช้</th></tr></thead><tbody id="wmCapRows"></tbody></table></div><div id="wmCapMore" class="small text-muted"></div></div>' +
      '<div class="mt-3"><button class="btn btn-outline-secondary" onclick="wmToggleCap()"><i class="fas fa-arrow-left me-1"></i>กลับไปดูผัง</button></div>';
    capRows(); capSum();
  }
  window.wmCapFilter = function (q, c) { if (q !== null) S.capQ = q; if (c !== null) S.capCat = c; capRows(); };
  window.wmToggleCap = function () {
    S.capMode = !S.capMode; S.edit = false;
    if (!S.capMode && S.sim) { S.sim = simBuild(S.sim.k, S.sim.order); S.sel = ''; S.tgt = null; }
    render();
  };
  function alertBox(msg, type) { var el = $('wmAlert'); if (el) el.innerHTML = msg ? '<div class="alert alert-' + (type || 'info') + ' py-2 mb-2">' + msg + '</div>' : ''; if (msg && type === 'success') setTimeout(function () { if ($('wmAlert')) $('wmAlert').innerHTML = ''; }, 3500); }

  // ---------- เปิดหน้า ----------
  window.wmOpen = function () {
    if (!S.built) build();
    index(); render();
    load(function () { index(); render(); loadCaps(function () { if (S.capMode || S.sim) { if (S.sim) S.sim = simBuild(S.sim.k, S.sim.order); render(); } else { tip(); } }); });
  };

  function build() {
    S.built = true;
    $('warehouseMap').innerHTML =
      '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2"><div><h3 class="fw-bold mb-1"><i class="fas fa-cubes me-2" style="color:#38bdf8"></i>ผังคลัง</h3><p class="text-muted small mb-0">กำหนดตำแหน่งจัดเก็บ: แล็ค · ชั้น · ช่อง — หมุนดูได้ คลิกช่องเพื่อดูหรือวางสินค้า</p></div>' +
      '<div class="d-flex gap-2 flex-wrap"><button class="btn btn-outline-info btn-sm" onclick="wmSimOpen()"><i class="fas fa-flask me-1"></i>จำลองจัดตามหมวดหมู่</button><button class="btn btn-outline-info btn-sm" onclick="wmToggleCap()"><i class="fas fa-box-open me-1"></i>จำนวนต่อกล่อง</button><button class="btn btn-outline-secondary btn-sm" id="wmEditBtn" onclick="wmToggleEdit()"><i class="fas fa-sliders-h me-1"></i>จัดการแล็ค</button></div></div>' +
      '<div id="wmAlert"></div><div id="wmBody"></div>';
  }

  window.wmToggleEdit = function () { S.edit = !S.edit; S.capMode = false; render(); };

  // ---------- หน้าหลัก ----------
  function zones() { var z = {}; S.racks.forEach(function (r) { z[r.zone || ''] = 1; }); return Object.keys(z).filter(Boolean).sort(); }
  function visibleRacks() {
    if (S.focus) { var r = rackById(S.focus); return r ? [r] : []; }
    var l = S.racks.filter(function (r) { return S.zone === 'all' || (r.zone || '') === S.zone; });
    var q = S.q.trim().toLowerCase();
    if (q) { var hit = {}; matches().forEach(function (k) { hit[k.split('-')[0]] = 1; }); l = l.filter(function (r) { return hit[r.id]; }); }
    return l;
  }
  function matches() {
    var q = S.q.trim().toLowerCase(); if (!q) return [];
    var out = [];
    Object.keys(O()).forEach(function (k) {
      if (O()[k].some(function (it) { return (String(it.code) + ' ' + String(it.name) + ' ' + String(it.partNo || '')).toLowerCase().indexOf(q) !== -1; })) out.push(k);
    });
    return out;
  }

  function render() {
    var body = $('wmBody'); if (!body) return;
    var eb = $('wmEditBtn'); if (eb) { eb.classList.toggle('btn-primary', S.edit); eb.classList.toggle('btn-outline-secondary', !S.edit); }
    if (S.edit) { renderEdit(); return; }
    if (S.capMode) { renderCap(); return; }
    if (!S.racks.length) {
      body.innerHTML = '<div class="table-container p-4 text-center"><div style="font-size:42px">🏗️</div><h5 class="fw-bold mt-2">ยังไม่มีแล็คในผัง</h5><p class="text-muted mb-3">เริ่มจากสร้างแล็คก่อน เช่น 10 แล็ค แต่ละแล็ค 1 ชั้น 25 ช่อง</p><button class="btn btn-primary" onclick="wmToggleEdit()"><i class="fas fa-plus me-1"></i>สร้างแล็คแรก</button></div>';
      return;
    }
    var zs = zones(), list = visibleRacks(), pages = Math.max(1, Math.ceil(list.length / PER_PAGE)); if (S.page >= pages) S.page = pages - 1;
    var chips = '<button class="wm-chip' + (S.zone === 'all' && !S.focus ? ' on' : '') + '" onclick="wmZone(\'all\')">ทั้งหมด</button>' +
      zs.map(function (z) { return '<button class="wm-chip' + (S.zone === z && !S.focus ? ' on' : '') + '" onclick="wmZone(\'' + esc(z).replace(/'/g, '') + '\')">' + esc(z) + '</button>'; }).join('');
    var focusBar = S.focus ? '<div class="wm-focus"><b>แล็ค ' + esc(S.focus) + '</b> <button class="btn btn-sm btn-outline-secondary ms-2" onclick="wmFocus(\'\')"><i class="fas fa-arrow-left me-1"></i>กลับไปดูทั้งหมด</button></div>' : '';
    var pager = (!S.focus && pages > 1) ? '<div class="wm-pager"><button class="btn btn-sm btn-outline-secondary" onclick="wmPage(-1)" ' + (S.page === 0 ? 'disabled' : '') + '>‹</button><span>แล็ค ' + (S.page * PER_PAGE + 1) + '–' + Math.min(list.length, (S.page + 1) * PER_PAGE) + ' จาก ' + list.length + '</span><button class="btn btn-sm btn-outline-secondary" onclick="wmPage(1)" ' + (S.page >= pages - 1 ? 'disabled' : '') + '>›</button></div>' : '';
    body.innerHTML =
      '<div class="wm-bar"><div class="wm-search"><i class="fas fa-search"></i><input id="wmQ" type="search" placeholder="ค้นหาสินค้าเพื่อดูว่าอยู่ช่องไหน (ชื่อ / รหัส / Part No.)" value="' + esc(S.q) + '" oninput="wmSearch(this.value)"></div><div class="wm-chips">' + chips + '</div></div>' +
      focusBar +
      '<div class="wm-grid"><div class="wm-stagewrap"><div id="wmTip" class="wm-tip" style="display:none"></div><button type="button" id="wmAll" class="btn btn-sm btn-primary wm-all" style="display:none" onclick="wmShowAll()">ดูทั้งผัง</button><div id="wmStage" class="wm-stage"><div id="wmWorld" class="wm-world"></div></div>' +
      '<div class="wm-ctl"><label>หมุน <input type="range" min="-180" max="180" value="' + S.rot + '" oninput="wmView(\'rot\',this.value)"></label><label>เอียง <input type="range" min="15" max="85" value="' + S.tilt + '" oninput="wmView(\'tilt\',this.value)"></label><label>ซูม <input type="range" min="40" max="220" value="' + Math.round(S.zoom * 100) + '" oninput="wmView(\'zoom\',this.value)"></label><button class="btn btn-sm btn-outline-secondary" onclick="wmTurn(-90)" title="หมุนซ้าย 90°">⟲ 90°</button><button class="btn btn-sm btn-outline-secondary" onclick="wmTurn(90)" title="หมุนขวา 90°">⟳ 90°</button><button class="btn btn-sm btn-outline-secondary" onclick="wmReset()">รีเซ็ตมุมมอง</button></div>' + pager + '</div>' +
      '<div id="wmSide" class="wm-side"></div></div>';
    drawWorld(); side(); bindDrag();
  }

  // ---------- วาด 3 มิติ ----------
  function cube(x, y, z, w, d, h, cls, attrs, extra) {
    return '<div class="wm-c ' + (cls || '') + '" ' + (attrs || '') + ' style="transform:translate3d(' + x + 'px,' + y + 'px,' + z + 'px);width:' + w + 'px;height:' + d + 'px;' + (extra || '') + '">' +
      '<i class="f t" style="width:' + w + 'px;height:' + d + 'px;transform:translateZ(' + h + 'px)"></i>' +
      '<i class="f fr" style="width:' + w + 'px;height:' + h + 'px;top:' + d + 'px;transform:rotateX(90deg)"></i>' +
      '<i class="f bk" style="width:' + w + 'px;height:' + h + 'px;top:0;transform:rotateX(90deg)"></i>' +
      '<i class="f lf" style="width:' + d + 'px;height:' + h + 'px;left:0;transform:rotateZ(90deg) rotateX(90deg)"></i>' +
      '<i class="f rt" style="width:' + d + 'px;height:' + h + 'px;left:' + w + 'px;transform:rotateZ(90deg) rotateX(90deg)"></i></div>';
  }
  function shades(c) {
    var m = /^#?([0-9a-f]{6})$/i.exec(c || ''); if (!m) return '--cc:' + c;
    var n = parseInt(m[1], 16), ch = [n >> 16 & 255, n >> 8 & 255, n & 255];
    function f(k) { return 'rgb(' + ch.map(function (v) { return Math.max(0, Math.min(255, Math.round(v * k))); }).join(',') + ')'; }
    return '--cc:' + f(1) + ';--ct:' + f(1.3) + ';--cs:' + f(.78);
  }
  function slotState(code, hits) {
    var arr = O()[code]; if (!arr || !arr.length) return '';
    if (hits[code]) return 'hit';
    var low = arr.some(function (it) { return Number(it.stock) <= Number(it.min || 0) && Number(it.min || 0) > 0; });
    return low ? 'low' : 'ok';
  }
  function rackHtml(r, ox, oy) {
    var W = r.slots * CW, H = r.levels * LH, hits = {}; matches().forEach(function (k) { hits[k] = 1; });
    var h = '<div class="wm-rack" data-r="' + r.id + '" style="transform:translate3d(' + ox + 'px,' + oy + 'px,0)">';
    // เสา 4 ต้น
    [[0, 0], [W - POST, 0], [0, DEP - POST], [W - POST, DEP - POST]].forEach(function (p) { h += cube(p[0], p[1], 0, POST, POST, H + 8, 'post'); });
    for (var lv = 1; lv <= r.levels; lv++) {
      var z = (lv - 1) * LH;
      h += cube(0, 0, z, W, DEP, 3, 'shelf', 'data-rid="' + r.id + '" data-lv="' + lv + '" data-s0="1" data-n="' + r.slots + '"');
      // รวมช่องที่ติดกันและหน้าตาเหมือนกันเป็นก้อนเดียว (ลดจำนวนชิ้นส่วน 3 มิติ → ลื่นขึ้นมาก)
      var run = null;
      var flush = function () {
        if (!run) return;
        h += cube((run.s0 - 1) * CW + 3, 6, z + 3, run.n * CW - 6, DEP - 12, run.hh, run.cls, 'data-rid="' + r.id + '" data-lv="' + lv + '" data-s0="' + run.s0 + '" data-n="' + run.n + '"', run.ex);
        run = null;
      };
      for (var sl = 1; sl <= r.slots; sl++) {
        var code = r.id + '-' + lv + '-' + sl, arr = O()[code], n = arr ? arr.length : 0;
        if (!n) { flush(); continue; }
        var st = slotState(code, hits), bi = S.sim ? S.sim.slotBlock[code] : -1, dim = S.sim && S.sim.hi != null && S.sim.hi !== bi;
        var cls = 'box ' + (S.sim ? 'cat' : st) + (st === 'hit' && S.sim ? ' hit' : '') + (dim ? ' dim' : '');
        var ex = S.sim ? shades(S.sim.blocks[bi].color) : '', hh = Math.min(LH - 14, 16 + Math.min(n, 4) * 10);
        if (run && run.cls === cls && run.ex === ex && run.hh === hh) { run.n++; continue; }
        flush(); run = { s0: sl, n: 1, cls: cls, ex: ex, hh: hh };
      }
      flush();
      h += '<div class="wm-lbl lv" data-t="translate3d(-14px,' + (DEP / 2) + 'px,' + (z + 18) + 'px)">' + lv + '</div>';
    }
    h += '<div class="wm-lbl rk" data-rack="' + r.id + '" data-t="translate3d(' + (W / 2) + 'px,' + (DEP / 2) + 'px,' + (H + 26) + 'px)" title="กดเพื่อดูเฉพาะแล็คนี้">' + esc(r.name) + '</div>';
    return h + '</div>';
  }
  function showSel() {
    var old = $('wmSel'); if (old) old.parentNode.removeChild(old);
    var og = document.querySelector('#wmWorld .wm-origin'); if (!og || !S.sel) return;
    var m = S.sel.match(TOKEN), pos = m && S.rpos[m[1]]; if (!pos) return;
    var lv = Number(m[2]), sl = Number(m[3]), z = (lv - 1) * LH;
    var d = document.createElement('div'); d.id = 'wmSel'; d.className = 'wm-rack'; d.style.transform = 'translate3d(' + pos[0] + 'px,' + pos[1] + 'px,0)';
    d.innerHTML = cube((sl - 1) * CW + 1, 2, z + 3, CW - 2, DEP - 4, LH - 8, 'selbox');
    og.appendChild(d);
  }
  // รูปสินค้า: big = รูปใหญ่ (ตัวที่กดเลือก), ไม่ big = รูปย่อ
  function pic(it, big) {
    var f = big ? window.getFullImgUrl : window.getProxyImgUrl, u = it.imageUrl && typeof f === 'function' ? f(it.imageUrl) : (it.imageUrl && it.imageUrl !== '-' ? String(it.imageUrl).split(',')[0].trim() : '');
    if (!u) return big ? '<button type="button" class="wm-pic big none" data-pic="' + esc(it.code) + '" onclick="wmPic(this)">ยังไม่มีรูป กดเพื่อเพิ่ม</button>' : '<span class="wm-pic none" aria-hidden="true"></span>';
    return '<button type="button" class="wm-pic' + (big ? ' big' : '') + '" data-pic="' + esc(it.code) + '" onclick="wmPic(this)" title="กดดูรูปใหญ่"><img src="' + esc(u) + '" alt="' + esc(it.name) + '" onerror="this.parentNode.classList.add(\'none\');this.remove()"></button>';
  }
  window.wmPic = function (el) { var it = findItem(el.getAttribute('data-pic')); if (it && typeof viewItemImage === 'function') viewItemImage(it.code, isTool(it) ? 'tool' : 'item', it.name); };
  function tip() {
    var t = $('wmTip'); if (!t) return;
    if (!S.sel) { t.style.display = 'none'; return; }
    var arr = O()[S.sel] || [], sm = S.sim;
    var cat = sm && sm.slotBlock[S.sel] != null ? sm.blocks[sm.slotBlock[S.sel]] : null;
    t.style.display = 'block';
    if (S.it) arr = arr.slice().sort(function (a, b) { return (b.code === S.it) - (a.code === S.it); });
    // วางกล่องข้อมูลฝั่งตรงข้ามกับช่องที่เลือก จะได้ไม่บังกัน
    var sf = document.querySelector('#wmSel .f'), sr = $('wmStage').getBoundingClientRect(), right = false;
    if (sf) { var q = sf.getBoundingClientRect(); right = (q.left + q.right) / 2 < sr.left + sr.width / 2; }
    t.style.left = right ? 'auto' : '10px'; t.style.right = right ? '10px' : 'auto';
    t.innerHTML = '<div class="d-flex justify-content-between align-items-start"><div><div class="fw-bold">' + esc(pretty(S.sel)) + '</div>' + (cat ? '<div class="small" style="color:' + cat.color + '">หมวด ' + esc(cat.cat) + '</div>' : '') + '</div><button class="btn btn-sm btn-outline-secondary py-0" onclick="wmClear()">✕</button></div>' +
      (arr.length ? arr.map(function (it) { var big = arr.length === 1 || it.code === S.it; return '<div class="wm-tipit' + (big ? '' : ' row2') + '">' + pic(it, big) + '<div class="wm-tiptx"><div class="fw-semibold">' + esc(it.name) + '</div><div class="small text-muted">' + esc(it.code) + ' · คงเหลือ ' + esc(typeof formatNumber === 'function' ? formatNumber(it.stock) : it.stock) + ' ' + esc(it.unit || '') + '</div>' + (boxNote(it, S.sel) ? '<div class="small">' + boxNote(it, S.sel) + '</div>' : '') + capInput(it) + '</div></div>'; }).join('') : '<div class="small text-muted mt-1">ช่องว่าง</div>');
  }
  function drawWorld() {
    var world = $('wmWorld'); if (!world) return;
    var list = visibleRacks(), pageList = S.focus ? list : list.slice(S.page * PER_PAGE, (S.page + 1) * PER_PAGE);
    S.rpos = {}; var AISLE = 120, ROWGAP = 260, y = 0, pos = [], ext = { w: 0, d: 0 }, lastZone = null;
    pageList.forEach(function (r) {
      var z = r.zone || ''; if (lastZone !== null) y += DEP + (z === lastZone ? AISLE : ROWGAP); lastZone = z;
      pos.push([r, 0, y]); S.rpos[r.id] = [0, y]; ext.w = Math.max(ext.w, r.slots * CW); ext.d = y + DEP;
    });
    var h = '<div class="wm-floor" style="width:' + (ext.w + 160) + 'px;height:' + (ext.d + 160) + 'px;transform:translate3d(-80px,-80px,-1px)"></div>';
    pos.forEach(function (p) { h += rackHtml(p[0], p[1], p[2]); });
    world.innerHTML = '<div class="wm-origin" style="transform:translate(' + (-ext.w / 2) + 'px,' + (-ext.d / 2) + 'px)">' + h + '</div>';
    world._ext = ext; world._maxH = Math.max.apply(null, pageList.map(function (r) { return r.levels * LH; }).concat([LH]));
    S.bd = tgtBox(); ghost(); fit(); showSel(); tip();
  }
  // ---------- พาไปที่กล่อง ----------
  function fullBox() { var w = $('wmWorld'); return [-w._ext.w / 2 - 22, w._ext.w / 2 + 22, -w._ext.d / 2 - 6, w._ext.d / 2 + 6, 0, w._maxH + 44]; }
  function tgtBox() {
    var w = $('wmWorld'); if (!S.tgt || !w || !w._ext) return null; var b = null;
    S.tgt.forEach(function (c) {
      var m = c.match(TOKEN), p = m && S.rpos[m[1]]; if (!p) return;
      var x = p[0] + (m[3] - 1) * CW - w._ext.w / 2, y = p[1] - w._ext.d / 2, z = (m[2] - 1) * LH;
      b = b ? [Math.min(b[0], x), Math.max(b[1], x + CW), Math.min(b[2], y), Math.max(b[3], y + DEP), Math.min(b[4], z), Math.max(b[5], z + LH)] : [x, x + CW, y, y + DEP, z, z + LH];
    });
    if (!b) return null;
    // เผื่อขอบให้เห็นกล่องข้างๆ จะได้รู้ว่าอยู่ตรงไหนของแล็ค
    var px = Math.max(45, (300 - (b[1] - b[0])) / 2), pz = Math.max(20, (170 - (b[5] - b[4])) / 2);
    return [b[0] - px, b[1] + px, b[2], b[3], b[4] - pz, b[5] + pz];
  }
  function ghost() {
    var on = {}; (S.tgt || []).forEach(function (c) { on[c.split('-')[0]] = 1; });
    Array.prototype.forEach.call(document.querySelectorAll('#wmWorld .wm-rack[data-r]'), function (e) { e.classList.toggle('off', !!S.tgt && !on[e.getAttribute('data-r')]); });
    var b = $('wmAll'); if (b) b.style.display = S.tgt ? '' : 'none';
  }
  var flyId = 0;
  function fly(rot, tilt) {
    var id = ++flyId, from = S.bd || fullBox(), to = tgtBox() || fullBox(), r0 = S.rot, t0 = S.tilt, z0 = S.zoom, dr = ((rot - r0 + 540) % 360) - 180, t1 = null;
    ghost();
    var end = function () { S.bd = S.tgt ? to : null; S.rot = rot; S.tilt = tilt; S.zoom = 1; fit(); showSel(); tip(); var z = document.querySelectorAll('#warehouseMap .wm-ctl input[type=range]')[2]; if (z) z.value = 100; };
    if (window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches) { end(); return; }
    var step = function (now) {
      if (id !== flyId) return; if (t1 === null) t1 = now;
      var k = Math.min(1, (now - t1) / 450), e = 1 - Math.pow(1 - k, 3);
      if (k >= 1) { end(); return; }
      S.bd = from.map(function (v, i) { return v + (to[i] - v) * e; }); S.rot = r0 + dr * e; S.tilt = t0 + (tilt - t0) * e; S.zoom = z0 + (1 - z0) * e; fit();
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  // เปลี่ยนเป้าหมาย: slots = รายการรหัสช่อง, sel = ช่องที่เลือก (ว่าง = ไม่เลือก)
  function goTo(slots, sel) {
    S.tgt = slots && slots.length ? slots : null; S.sel = sel || '';
    var need = S.tgt ? S.tgt[0].split('-')[0] : '';
    if (need && !S.rpos[need]) {
      S.focus = ''; S.zone = 'all'; S.page = 0; var l = visibleRacks().map(function (r) { return r.id; });
      if (l.indexOf(need) < 0) { S.q = ''; l = visibleRacks().map(function (r) { return r.id; }); }
      S.page = Math.max(0, Math.floor(l.indexOf(need) / PER_PAGE)); S.bd = null; render();
    } else { var keep = S.bd; drawWorld(); side(); S.bd = keep || fullBox(); fit(); }
    var st = $('wmStage'); if (st && S.tgt) { var q = st.getBoundingClientRect(); if (q.top < 0 || q.bottom > window.innerHeight) st.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    if (S.tgt) fly(-18, 72); else fly(-24, 56);
  }
  function slotsOf(it) { return S.sim ? (S.sim.assign[it.code] || []) : tokens(it.location).map(function (t) { return t.toUpperCase(); }).filter(function (t) { var m = t.match(TOKEN), r = m && rackById(m[1]); return r && +m[2] >= 1 && +m[2] <= r.levels && +m[3] >= 1 && +m[3] <= r.slots; }); }
  window.wmGo = function (el) {
    var it = findItem(el.getAttribute('data-go')); if (!it) return; var l = slotsOf(it);
    if (!l.length) { alertBox('"' + esc(it.name) + '" ยังไม่มีตำแหน่งในผัง', 'info'); return; }
    alertBox('');
    if (S.sim) S.sim.hi = S.sim.slotBlock[l[0]];
    var rk = l[0].split('-')[0]; S.it = it.code; goTo(l.filter(function (c) { return c.split('-')[0] === rk; }), l[0]); var tp = $('wmTip'); if (tp) tp.scrollTop = 0;
  };
  window.wmShowAll = function () { S.it = ''; if (S.sim) S.sim.hi = null; goTo(null, ''); };
  function thumb(it) {
    var u = it.imageUrl && typeof getProxyImgUrl === 'function' ? getProxyImgUrl(it.imageUrl) : '';
    return '<span class="th">' + (u ? '<img loading="lazy" decoding="async" src="' + esc(u) + '" alt="" onerror="this.remove()">' : '') + '</span>';
  }
  function goRow(it) {
    var l = slotsOf(it), on = S.it ? S.it === it.code : (S.sel && l.indexOf(S.sel) >= 0);
    return '<button type="button" class="wm-go' + (on ? ' on' : '') + '" data-go="' + esc(it.code) + '" onclick="wmGo(this)">' + thumb(it) + '<span class="tx"><b>' + esc(it.name) + '</b><span>' + esc(it.code) + ' · ' + (l.length ? esc(pretty(l[0])) + (l.length > 1 ? ' (+' + (l.length - 1) + ' ช่อง)' : '') : 'ยังไม่มีตำแหน่ง') + '</span></span></button>';
  }
  function hitList() {
    var q = S.q.trim().toLowerCase(); if (!q) return '';
    var l = allItems().filter(function (it) { return (String(it.code) + ' ' + String(it.name) + ' ' + String(it.partNo || '')).toLowerCase().indexOf(q) !== -1; });
    l.sort(function (a, b) { return (slotsOf(b).length ? 1 : 0) - (slotsOf(a).length ? 1 : 0); });
    return '<div class="small fw-bold mt-2">ค้นหา "' + esc(S.q) + '" เจอ ' + l.length + ' รายการ กดเพื่อไปที่กล่อง</div><div class="wm-items">' + l.slice(0, 50).map(goRow).join('') + '</div>' + (l.length > 50 ? '<div class="small text-muted">แสดง 50 รายการแรก พิมพ์เพิ่มเพื่อให้แคบลง</div>' : '');
  }
  function fit() {
    var st = $('wmStage'), w = $('wmWorld'); if (!st || !w || !w._ext) return;
    var sw = st.clientWidth || 800, sh = st.clientHeight || 520, r = S.rot * Math.PI / 180, t = S.tilt * Math.PI / 180;
    var B = S.bd || fullBox(), P = 1900, pts = [];
    [B[0], B[1]].forEach(function (x) { [B[2], B[3]].forEach(function (y) { [B[4], B[5]].forEach(function (z) {
      var x1 = x * Math.cos(r) - y * Math.sin(r), y1 = x * Math.sin(r) + y * Math.cos(r);
      // f = อัตราขยายจากระยะใกล้-ไกล (perspective) ต้องคิดด้วย ไม่งั้นด้านใกล้ล้นกรอบ
      pts.push([x1, y1 * Math.cos(t) - z * Math.sin(t), P / (P - (y1 * Math.sin(t) + z * Math.cos(t)))]);
    }); }); });
    var sc = 1, tx = 0, ty = 0;
    for (var n = 0; n < 12; n++) {
      var x0 = 1e9, x9 = -1e9, y0 = 1e9, y9 = -1e9;
      pts.forEach(function (q) { var X = (q[0] * sc + tx) * q[2], Y = (q[1] * sc + ty) * q[2]; x0 = Math.min(x0, X); x9 = Math.max(x9, X); y0 = Math.min(y0, Y); y9 = Math.max(y9, Y); });
      var k = Math.min(sw * 0.95 / (x9 - x0), sh * 0.94 / (y9 - y0));
      sc *= k; tx = (tx - (x0 + x9) / 2) * k; ty = (ty - (y0 + y9) / 2) * k;
    }
    sc *= S.zoom; tx *= S.zoom; ty *= S.zoom;
    var ls = w.querySelectorAll('.wm-lbl'), bb = ' rotateZ(' + (-S.rot) + 'deg) rotateX(' + (-S.tilt) + 'deg) translate(-50%,-50%)';
    for (var i = 0; i < ls.length; i++) ls[i].style.transform = ls[i].getAttribute('data-t') + bb;
    w.style.transform = 'translate(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px) scale(' + sc.toFixed(3) + ') rotateX(' + S.tilt + 'deg) rotateZ(' + S.rot + 'deg)';
    var rg = document.querySelectorAll('#warehouseMap .wm-ctl input[type=range]'); if (rg.length > 1) { rg[0].value = S.rot; rg[1].value = S.tilt; }
  }
  window.wmView = function (k, v) { v = Number(v); if (k === 'zoom') S.zoom = v / 100; else S[k] = v; fit(); };
  window.wmTurn = function (d) { S.rot = ((S.rot + d + 180) % 360 + 360) % 360 - 180; var r = document.querySelector('#warehouseMap .wm-ctl input[type=range]'); if (r) r.value = S.rot; fit(); };
  window.wmReset = function () { flyId++; S.tgt = null; S.rot = -24; S.tilt = 56; S.zoom = 1; if (S.sim) S.sim.hi = null; render(); };
  function bindDrag() {
    var st = $('wmStage'); if (!st) return;
    // กรอบเปลี่ยนขนาด (ย่อ/ขยายหน้าต่าง, Ctrl -/+, พับเมนู) → ปรับผังให้พอดีเอง
    if (S.ro) S.ro.disconnect();
    if (window.ResizeObserver) { S.ro = new ResizeObserver(function () { if (st.clientWidth) { fit(); tip(); } }); S.ro.observe(st); } else window.onresize = function () { fit(); };
    var down = null, moved = false, raf = 0;
    st.addEventListener('pointerdown', function (e) { flyId++; down = { x: e.clientX, y: e.clientY, rot: S.rot, tilt: S.tilt }; moved = false; });
    window.addEventListener('pointermove', function (e) { if (!down) return; var dx = e.clientX - down.x, dy = e.clientY - down.y; if (Math.abs(dx) + Math.abs(dy) > 6) moved = true; if (!moved) return; var r = down.rot + dx * 0.9; r = ((r + 180) % 360 + 360) % 360 - 180; S.rot = r; S.tilt = Math.max(15, Math.min(85, down.tilt - dy * 0.3)); if (!raf) raf = requestAnimationFrame(function () { raf = 0; fit(); }); });
    window.addEventListener('pointerup', function () { down = null; setTimeout(function () { moved = false; }, 0); });
    st.addEventListener('click', function (e) {
      if (moved) return;
      var r = e.target.closest && e.target.closest('[data-rack]'); if (r) { wmFocus(r.getAttribute('data-rack')); return; }
      var g = e.target.closest && e.target.closest('[data-rid]'); if (!g) return;
      var f = e.target.classList, n = Number(g.getAttribute('data-n')), s0 = Number(g.getAttribute('data-s0')), idx = 0;
      if (f.contains('t') || f.contains('fr') || f.contains('bk')) idx = Math.max(0, Math.min(n - 1, Math.floor(e.offsetX / CW))); else if (f.contains('rt')) idx = n - 1;
      wmSlot(g.getAttribute('data-rid') + '-' + g.getAttribute('data-lv') + '-' + (s0 + idx));
    });
  }
  window.wmZone = function (z) { S.tgt = null; S.zone = z; S.focus = ''; S.page = 0; render(); };
  window.wmFocus = function (id) { S.tgt = null; S.focus = id; S.page = 0; S.sel = ''; render(); };
  window.wmPage = function (d) { S.tgt = null; S.sel = ''; S.page += d; render(); };
  var qT; window.wmSearch = function (v) { S.q = v; S.tgt = null; S.sel = ''; clearTimeout(qT); qT = setTimeout(function () { S.page = 0; var el = $('wmQ'), pos = el ? el.selectionStart : 0; render(); var e2 = $('wmQ'); if (e2) { e2.focus(); try { e2.setSelectionRange(pos, pos); } catch (x) { } } }, 250); };

  // ---------- แผงข้าง: ช่องที่เลือก / สรุป ----------
  function pretty(code) { var m = code.match(TOKEN); if (!m) return code; var r = rackById(m[1]); return (r ? r.name : 'แล็ค ' + m[1]) + ' · ชั้น ' + m[2] + ' · ช่อง ' + m[3]; }
  window.wmSlot = function (code) {
    if (S.pick) { var it = S.pick; S.pick = null; place(it, code); return; }
    S.it = ''; S.sel = code; showSel(); tip(); side();
  };
  function side() {
    var el = $('wmSide'); if (!el) return;
    if (S.sim) { simSide(el); return; }
    if (!S.sel) {
      var placed = {}, total = allItems().length; Object.keys(O()).forEach(function (k) { O()[k].forEach(function (it) { placed[it.code] = 1; }); });
      var nPlaced = Object.keys(placed).length, slotsAll = S.racks.reduce(function (a, r) { return a + r.levels * r.slots; }, 0), occN = Object.keys(O()).length;
      el.innerHTML = '<div class="wm-card"><h6 class="fw-bold mb-2">สรุปผังคลัง</h6><div class="wm-stat"><b>' + S.racks.length + '</b><span>แล็ค</span></div><div class="wm-stat"><b>' + slotsAll + '</b><span>ช่องทั้งหมด</span></div><div class="wm-stat"><b>' + occN + '</b><span>ช่องที่มีของ</span></div>' +
        '<div class="small text-muted mt-2">วางตำแหน่งแล้ว ' + nPlaced + ' จาก ' + total + ' รายการ' + (S.legacy ? '<br>ตำแหน่งแบบข้อความเดิมที่ยังไม่อยู่ในผัง: ' + S.legacy + ' รายการ' : '') + '</div>' +
        hitList() +
        '<hr><h6 class="fw-bold mb-2">วางสินค้าเข้าช่อง</h6>' + pickBox() + '</div>' +
        '<div class="wm-legend"><span><i class="lg ok"></i>มีของ</span><span><i class="lg low"></i>ใกล้หมด</span><span><i class="lg hit"></i>ผลค้นหา</span></div>';
      bindPick(); return;
    }
    var arr = O()[S.sel] || [];
    el.innerHTML = '<div class="wm-card"><div class="d-flex justify-content-between align-items-start"><div><div class="text-muted small">ช่องที่เลือก</div><h5 class="fw-bold mb-0">' + esc(pretty(S.sel)) + '</h5><code>' + esc(S.sel) + '</code></div><button class="btn btn-sm btn-outline-secondary" onclick="wmClear()">✕</button></div>' +
      '<hr><div class="fw-bold small mb-1">สินค้าในช่องนี้ (' + arr.length + ')</div>' +
      (arr.length ? arr.map(function (it) { return '<div class="wm-it"><div class="flex-grow-1"><div class="fw-semibold">' + esc(it.name) + '</div><div class="small text-muted">' + esc(it.code) + ' · คงเหลือ ' + esc(typeof formatNumber === 'function' ? formatNumber(it.stock) : it.stock) + ' ' + esc(it.unit || '') + (tokens(it.location).length > 1 ? ' · อยู่หลายตำแหน่ง' : '') + '</div></div><button class="btn btn-sm btn-outline-danger" onclick="wmRemove(\'' + esc(it.code) + '\',\'' + S.sel + '\')">เอาออก</button></div>'; }).join('') : '<div class="text-muted small mb-2">ช่องว่าง</div>') +
      '<hr><div class="fw-bold small mb-1">วางสินค้าเข้าช่องนี้</div>' + pickBox(S.sel) + '</div>';
    bindPick();
  };
  window.wmClear = function () { S.it = ''; S.sel = ''; showSel(); tip(); side(); };
  window.wmJump = function (code) { goTo([code], code); };

  // ช่องค้นหาสินค้าเพื่อวาง
  function pickBox(slot) {
    return '<input id="wmPickQ" class="form-control form-control-sm" placeholder="พิมพ์ชื่อ / รหัส / Part No. ของสินค้า" autocomplete="off"><div id="wmPickRes" class="wm-pickres"></div>' +
      (slot ? '' : '<div class="small text-muted mt-1">เลือกสินค้า แล้วคลิกช่องในผังเพื่อวาง</div>');
  }
  function bindPick() {
    var q = $('wmPickQ'); if (!q) return;
    q.oninput = function () {
      var v = q.value.trim().toLowerCase(), res = $('wmPickRes'); if (!v) { res.innerHTML = ''; return; }
      var l = allItems().filter(function (it) { return (String(it.code) + ' ' + String(it.name) + ' ' + String(it.partNo || '')).toLowerCase().indexOf(v) !== -1; }).slice(0, 8);
      res.innerHTML = l.map(function (it) { var loc = tokens(it.location).join(', '); return '<div class="wm-pr" data-c="' + esc(it.code) + '"><b>' + esc(it.name) + '</b><div class="small text-muted">' + esc(it.code) + (loc ? ' · ตอนนี้: ' + esc(loc) : ' · ยังไม่มีตำแหน่ง') + '</div></div>'; }).join('') || '<div class="small text-muted p-2">ไม่พบสินค้า</div>';
      Array.prototype.forEach.call(res.querySelectorAll('.wm-pr'), function (d) { d.onclick = function () { choose(d.getAttribute('data-c')); }; });
    };
  }
  function findItem(code) { var a = allItems(); for (var i = 0; i < a.length; i++) if (String(a[i].code) === String(code)) return a[i]; return null; }
  function choose(code) {
    var it = findItem(code); if (!it) return;
    if (S.sel) { place(it, S.sel); return; }
    S.pick = it; var res = $('wmPickRes'); if (res) res.innerHTML = '<div class="alert alert-info py-2 mt-2 mb-0 small">เลือก <b>' + esc(it.name) + '</b> แล้ว — คลิกช่องในผังที่ต้องการวาง <a class="ms-2" onclick="wmCancelPick()">ยกเลิก</a></div>';
  }
  window.wmCancelPick = function () { S.pick = null; side(); };

  // ---------- บันทึกตำแหน่ง ----------
  function saveLoc(it, toks) {
    var loc = toks.join(', ');
    return call('webEditItem', [{ code: it.code, name: it.name, category: it.category, location: loc, unit: it.unit, min: it.min || 0, price: it.price || 0, type: isTool(it) ? 'tool' : 'item', partNo: it.partNo || '', user: currentUserProfile.name, userId: currentUserProfile.uid }])
      .then(function (r) { if (r && r.success === false) throw new Error(r.error || 'บันทึกไม่สำเร็จ'); it.location = loc; });
  }
  function place(it, code) {
    var cur = tokens(it.location), up = code.toUpperCase();
    var exists = cur.some(function (t) { return t.toUpperCase() === up; });
    if (exists) { alertBox('สินค้านี้อยู่ในช่องนี้แล้ว', 'info'); return; }
    // ถ้ามีตำแหน่งในผังอื่นอยู่แล้ว ถามว่าจะย้ายหรือเพิ่ม
    var inGrid = cur.filter(function (t) { return TOKEN.test(t.toUpperCase()); });
    var go = function (replace) {
      var next = replace ? cur.filter(function (t) { return !TOKEN.test(t.toUpperCase()); }).concat([up]) : cur.concat([up]);
      saveLoc(it, next).then(function () { S.sel = up; index(); drawWorld(); side(); alertBox('วาง "' + esc(it.name) + '" ที่ ' + esc(pretty(up)) + ' แล้ว', 'success'); }).catch(function (e) { alertBox(esc(e.message || e), 'danger'); });
    };
    if (!inGrid.length) { go(false); return; }
    var el = $('wmSide'); if (!el) { go(true); return; }
    var box = document.createElement('div'); box.className = 'alert alert-warning mt-2 small';
    box.innerHTML = '<b>' + esc(it.name) + '</b> อยู่ที่ ' + esc(inGrid.join(', ')) + ' อยู่แล้ว<div class="mt-2 d-flex gap-2 flex-wrap"><button class="btn btn-sm btn-primary" data-a="move">ย้ายมาช่องนี้</button><button class="btn btn-sm btn-outline-primary" data-a="add">เพิ่มอีกตำแหน่ง</button><button class="btn btn-sm btn-outline-secondary" data-a="no">ยกเลิก</button></div>';
    el.insertBefore(box, el.firstChild);
    box.onclick = function (e) { var a = e.target.getAttribute && e.target.getAttribute('data-a'); if (!a) return; box.remove(); if (a === 'move') go(true); else if (a === 'add') go(false); };
  }
  window.wmRemove = function (code, slot) {
    var it = findItem(code); if (!it) return;
    var next = tokens(it.location).filter(function (t) { return t.toUpperCase() !== slot.toUpperCase(); });
    saveLoc(it, next).then(function () { index(); drawWorld(); side(); alertBox('เอา "' + esc(it.name) + '" ออกจากช่องแล้ว', 'success'); }).catch(function (e) { alertBox(esc(e.message || e), 'danger'); });
  };


  // ---------- จำลองจัดเรียงตามหมวดหมู่ (ยังไม่บันทึกจริง) ----------
  var PAL = ['#5fb4f5', '#f59e0b', '#34d399', '#f472b6', '#a78bfa', '#fb7185', '#22d3ee', '#a3e635', '#fb923c', '#60a5fa', '#e879f9', '#2dd4bf', '#facc15', '#94a3b8', '#c084fc', '#4ade80', '#f87171', '#38bdf8'];
  function slotOrder() {
    var l = []; S.racks.slice().sort(function (a, b) { return (a.sort - b.sort) || (a.id < b.id ? -1 : 1); }).forEach(function (r) {
      for (var lv = 1; lv <= r.levels; lv++) for (var sl = 1; sl <= r.slots; sl++) l.push(r.id + '-' + lv + '-' + sl);
    });
    return l;
  }
  function natCmp(a, b) { return String(a.code).localeCompare(String(b.code), 'en', { numeric: true }); }
  function simBuild(k, order) {
    var slots = slotOrder(), items = allItems(), byCat = {};
    items.forEach(function (it) { var c = String(it.category || '(ไม่มีหมวด)').trim() || '(ไม่มีหมวด)'; (byCat[c] = byCat[c] || []).push(it); });
    var cats = Object.keys(byCat); cats.sort(function (a, b) { return order === 'name' ? a.localeCompare(b, 'th') : (byCat[b].length - byCat[a].length); });
    var sim = { k: k, order: order, blocks: [], occ: {}, slotBlock: {}, assign: {}, over: [], bigBoxes: 0, hi: null, total: items.length, slotsAll: slots.length }, ptr = 0;
    cats.forEach(function (c, i) {
      var list = byCat[c].sort(natCmp), from = ptr, bi = sim.blocks.length;
      var blk = { cat: c, color: PAL[i % PAL.length], n: list.length, from: slots[from] || null, to: null, slots: 0, big: 0 };
      var put = function (it, si) { var code = slots[si]; (sim.occ[code] = sim.occ[code] || []).push(it); sim.slotBlock[code] = bi; (sim.assign[it.code] = sim.assign[it.code] || []).push(code); blk.to = code; blk.slots = si - from + 1; };
      // ชิ้นเล็ก: วางรวมช่องละ k รายการ
      var small = list.filter(function (it) { return !capOf(it); }), big = list.filter(capOf);
      small.forEach(function (it, j) { var si = from + Math.floor(j / k); if (si >= slots.length) sim.over.push(it); else put(it, si); });
      ptr += Math.ceil(small.length / k);
      // ชิ้นใหญ่: ได้กล่องของตัวเอง ตามจำนวนคงเหลือ ÷ ชิ้นต่อกล่อง
      big.forEach(function (it) {
        var nb = boxesOf(it); blk.big += nb; sim.bigBoxes += nb;
        if (ptr + nb > slots.length) sim.over.push(it); else for (var x = 0; x < nb; x++) put(it, ptr + x);
        ptr += nb;
      });
      sim.blocks.push(blk);
    });
    sim.need = ptr;
    sim.used = Math.min(ptr, slots.length);
    return sim;
  }
  function autoK() { var n = slotOrder().length || 1; for (var k = 1; k < 50; k++) if (simBuild(k, 'count').need <= n * 0.9) return k; return 50; }
  window.wmSimOpen = function () {
    S.edit = false; S.capMode = false;
    if (!S.racks.length) { alertBox('ยังไม่มีแล็คในผัง — สร้างแล็คก่อนจึงจะจำลองได้', 'warning'); return; }
    S.tgt = null; S.sel = ''; S.focus = ''; S.zone = 'all'; S.q = ''; S.sim = simBuild(autoK(), 'count'); render();
  };
  window.wmSimSet = function (k, order) { S.tgt = null; var kk = Math.max(1, Math.min(50, Number(k) || 1)); S.sim = simBuild(kk, order || S.sim.order); S.sel = ''; drawWorld(); side(); };
  window.wmSimHi = function (i) {
    var sm = S.sim; if (sm.hi === i) { wmShowAll(); return; }
    sm.hi = i; goTo(Object.keys(sm.slotBlock).filter(function (c) { return sm.slotBlock[c] === i; }), '');
  };
  window.wmSimCancel = function () { S.tgt = null; S.sim = null; S.sel = ''; render(); };
  function slotLabel(code) { var m = code.match(TOKEN); if (!m) return code; var r = rackById(m[1]); return (r ? r.name : m[1]) + ' ชั้น ' + m[2] + ' ช่อง ' + m[3]; }
  function simSide(el) {
    var sm = S.sim, fmt = function (n) { return Number(n).toLocaleString('en-US'); };
    var util = Math.round(sm.used * 100 / sm.slotsAll);
    var h = '<div class="wm-card"><div class="d-flex justify-content-between align-items-start"><h6 class="fw-bold mb-1"><i class="fas fa-flask me-1" style="color:#38bdf8"></i>โหมดจำลอง (ยังไม่บันทึกจริง)</h6></div>' +
      '<div class="small text-muted mb-2">จัดเรียงสินค้า ' + fmt(sm.total) + ' รายการ ตามหมวดหมู่ในระบบ เรียงต่อกันตามแล็ค → ชั้น → ช่อง</div>' +
      '<div class="d-flex gap-2 align-items-end flex-wrap mb-2"><label class="small fw-bold">ชิ้นเล็ก รายการต่อช่อง<input type="number" min="1" max="50" value="' + sm.k + '" class="form-control form-control-sm" style="width:90px" onchange="wmSimSet(this.value)"></label>' +
      '<label class="small fw-bold">เรียงหมวด<select class="form-select form-select-sm" onchange="wmSimSet(' + sm.k + ',this.value)"><option value="count"' + (sm.order === 'count' ? ' selected' : '') + '>มากไปน้อย</option><option value="name"' + (sm.order === 'name' ? ' selected' : '') + '>ตามชื่อ ก-ฮ</option></select></label></div>' +
      '<div class="small mb-2">ใช้ช่อง <b>' + fmt(sm.used) + '</b> จาก ' + fmt(sm.slotsAll) + ' (' + util + '%)' + (sm.bigBoxes ? ' · เป็นกล่องของชิ้นใหญ่ ' + fmt(sm.bigBoxes) : '') + (sm.over.length ? ' <span style="color:#f87171"><b>· ไม่พอที่วาง ' + sm.over.length + ' รายการ</b> ต้องใช้ ' + fmt(sm.need) + ' ช่อง เพิ่มรายการต่อช่องหรือเพิ่มแล็ค</span>' : '') + '</div>' +
      hitList() + '<div class="small text-muted mt-2">กดหมวดเพื่อซูมไปดู แล้วกดชื่อสินค้าเพื่อไปที่กล่อง</div><div class="wm-blocks">' + sm.blocks.map(function (b, i) { return '<div class="wm-blk' + (sm.hi === i ? ' on' : '') + '" onclick="wmSimHi(' + i + ')"><i class="lg" style="background:' + b.color + '"></i><div class="flex-grow-1"><b>' + esc(b.cat) + '</b> <span class="text-muted">' + b.n + ' รายการ · ' + b.slots + ' ช่อง</span><div class="small text-muted">' + (b.from ? esc(slotLabel(b.from)) + ' → ' + esc(slotLabel(b.to || b.from)) : 'ไม่มีที่วาง') + '</div></div></div>' + (sm.hi === i ? '<div class="wm-items">' + allItems().filter(function (it) { return (String(it.category || '').trim() || '(ไม่มีหมวด)') === b.cat; }).sort(natCmp).map(goRow).join('') + '</div>' : ''); }).join('') + '</div>' +
      '<div id="wmSimAsk"></div><div class="d-flex gap-2 mt-3 flex-wrap"><button class="btn btn-outline-secondary btn-sm" onclick="wmSimCancel()">ยกเลิกการจำลอง</button><button class="btn btn-success btn-sm fw-bold" onclick="wmSimAskApply()">ใช้ผังนี้ (บันทึกจริง)</button></div></div>';
    var top = Array.prototype.map.call(el.querySelectorAll('.wm-blocks,.wm-items'), function (e) { return [e.className, e.scrollTop]; });
    el.innerHTML = h;
    var ne = el.querySelectorAll('.wm-blocks,.wm-items'); if (ne.length === top.length) top.forEach(function (t, i) { ne[i].scrollTop = t[1]; });
    var bl = el.querySelector('.wm-blocks'), on = el.querySelector('.wm-blk.on'); if (bl && on && ne.length !== top.length) bl.scrollTop = on.offsetTop - bl.offsetTop;
  }
  function sameLoc(it, l) { return tokens(it.location).map(function (t) { return t.toUpperCase(); }).filter(function (t) { return TOKEN.test(t); }).join() === l.join(); }
  window.wmSimAskApply = function () {
    var sm = S.sim, n = Object.keys(sm.assign).filter(function (c) { var it = findItem(c); return it && !sameLoc(it, sm.assign[c]); }).length;
    var box = $('wmSimAsk'); if (!box) return;
    if (!n) { box.innerHTML = '<div class="alert alert-info py-2 mt-2 small">ทุกรายการอยู่ตามผังนี้อยู่แล้ว</div>'; return; }
    box.innerHTML = '<div class="alert alert-warning py-2 mt-2 small"><b>จะบันทึกตำแหน่งให้ ' + n + ' รายการ</b><br>ตำแหน่งในผังเดิมของสินค้าเหล่านั้นจะถูกแทนที่ (ข้อความตำแหน่งแบบเดิมที่ไม่ใช่รหัสผังจะยังอยู่) ใช้เวลาประมาณ ' + Math.max(1, Math.ceil(n / 90)) + ' นาที อย่าปิดหน้านี้<div class="mt-2 d-flex gap-2"><button class="btn btn-danger btn-sm fw-bold" onclick="wmSimApply()">ยืนยันบันทึก</button><button class="btn btn-outline-secondary btn-sm" onclick="document.getElementById(\'wmSimAsk\').innerHTML=\'\'">ยกเลิก</button></div></div>';
  };
  window.wmSimApply = function () {
    var sm = S.sim, jobs = [];
    Object.keys(sm.assign).forEach(function (c) {
      var it = findItem(c); if (!it) return; var slot = sm.assign[c];
      var keep = tokens(it.location).filter(function (t) { return !TOKEN.test(t.toUpperCase()); });
      if (sameLoc(it, slot)) return;
      jobs.push({ it: it, toks: keep.concat(slot) });
    });
    var box = $('wmSimAsk'), total = jobs.length, done = 0, fail = 0;
    var tick = function () { if (box) box.innerHTML = '<div class="alert alert-info py-2 mt-2 small">กำลังบันทึก ' + (done + fail) + ' / ' + total + (fail ? ' (ล้มเหลว ' + fail + ')' : '') + '</div>'; };
    tick();
    var worker = function () { if (!jobs.length) return Promise.resolve(); var j = jobs.shift(); return saveLoc(j.it, j.toks).then(function () { done++; }).catch(function () { fail++; }).then(function () { tick(); return worker(); }); };
    Promise.all([worker(), worker(), worker()]).then(function () {
      S.sim = null; S.tgt = null; S.sel = ''; index(); render();
      alertBox('บันทึกตำแหน่งแล้ว ' + done + ' รายการ' + (fail ? ' · ล้มเหลว ' + fail + ' รายการ (ลองกดจำลองแล้วใช้ผังอีกครั้งเพื่อทำซ้ำเฉพาะที่ค้าง)' : ''), fail ? 'warning' : 'success');
    });
  };

  // ---------- ตัวจัดการแล็ค ----------
  function renderEdit() {
    var rows = S.racks.map(function (r) {
      var used = 0; Object.keys(S.occ).forEach(function (k) { if (k.split('-')[0] === r.id) used += S.occ[k].length; });
      return '<tr data-id="' + esc(r.id) + '"><td class="fw-bold">' + esc(r.id) + '</td><td><input class="form-control form-control-sm" data-f="name" value="' + esc(r.name) + '"></td><td><input class="form-control form-control-sm" data-f="zone" value="' + esc(r.zone || '') + '" placeholder="โซน/แถว"></td>' +
        '<td><input type="number" min="1" max="20" class="form-control form-control-sm" data-f="levels" value="' + r.levels + '"></td><td><input type="number" min="1" max="100" class="form-control form-control-sm" data-f="slots" value="' + r.slots + '"></td>' +
        '<td class="small text-muted">' + used + ' ชิ้น</td><td class="text-nowrap"><button class="btn btn-sm btn-success" onclick="wmSaveRow(this)">บันทึก</button> <button class="btn btn-sm btn-outline-danger" onclick="wmDelRack(\'' + esc(r.id) + '\')">ลบ</button></td></tr>';
    }).join('');
    $('wmBody').innerHTML =
      '<div class="table-container p-3 mb-3"><h6 class="fw-bold mb-2"><i class="fas fa-magic me-1"></i>สร้างแล็คเป็นชุด</h6><div class="row g-2 align-items-end">' +
      '<div class="col-6 col-md-2"><label class="small fw-bold">ตัวนำหน้า</label><input id="wmGPre" class="form-control form-control-sm" placeholder="เช่น A" maxlength="4"></div>' +
      '<div class="col-6 col-md-2"><label class="small fw-bold">จำนวนแล็ค</label><input id="wmGN" type="number" min="1" max="100" value="10" class="form-control form-control-sm"></div>' +
      '<div class="col-6 col-md-2"><label class="small fw-bold">ชั้นต่อแล็ค</label><input id="wmGL" type="number" min="1" max="20" value="1" class="form-control form-control-sm"></div>' +
      '<div class="col-6 col-md-2"><label class="small fw-bold">ช่องต่อชั้น</label><input id="wmGS" type="number" min="1" max="100" value="25" class="form-control form-control-sm"></div>' +
      '<div class="col-12 col-md-2"><label class="small fw-bold">โซน (ไม่บังคับ)</label><input id="wmGZ" class="form-control form-control-sm" placeholder="เช่น แถว 1"></div>' +
      '<div class="col-12 col-md-2"><button class="btn btn-primary btn-sm w-100" onclick="wmGen()">สร้าง</button></div></div>' +
      '<div class="small text-muted mt-2">ตัวอย่าง: นำหน้า "A" จำนวน 10 → A1, A2, … A10 (ข้ามรหัสที่มีอยู่แล้ว) รหัสตำแหน่งจะเป็น A1-1-12 = แล็ค A1 · ชั้น 1 · ช่อง 12</div></div>' +
      '<div class="table-container p-3"><h6 class="fw-bold mb-2">แล็คทั้งหมด (' + S.racks.length + ')</h6><div class="table-responsive"><table class="table table-sm align-middle"><thead><tr><th>รหัส</th><th>ชื่อ</th><th>โซน</th><th>ชั้น</th><th>ช่อง/ชั้น</th><th>วางอยู่</th><th></th></tr></thead><tbody>' + (rows || '<tr><td colspan="7" class="text-muted text-center">ยังไม่มีแล็ค</td></tr>') + '</tbody></table></div></div>' +
      '<div class="mt-3"><button class="btn btn-outline-secondary" onclick="wmToggleEdit()"><i class="fas fa-arrow-left me-1"></i>กลับไปดูผัง</button></div>';
  }
  window.wmSaveRow = function (btn) {
    var tr = btn.closest('tr'), g = function (f) { return tr.querySelector('[data-f="' + f + '"]').value; };
    btn.disabled = true;
    call('webRackSave', [{ id: tr.getAttribute('data-id'), name: g('name'), zone: g('zone'), levels: g('levels'), slots: g('slots'), sort: sortOf(tr.getAttribute('data-id')) }]).then(function (r) {
      btn.disabled = false; if (!r || !r.success) { alertBox(esc((r && r.error) || 'บันทึกไม่สำเร็จ'), 'danger'); return; }
      alertBox('บันทึกแล็ค ' + esc(r.id) + ' แล้ว', 'success'); load(function () { index(); renderEdit(); });
    }).catch(function (e) { btn.disabled = false; alertBox(esc(e.message || e), 'danger'); });
  };
  function sortOf(id) { var r = rackById(id); return r ? (r.sort || 0) : 0; }
  window.wmDelRack = function (id) {
    if (!window.confirm('ลบแล็ค ' + id + ' ? (ลบได้เมื่อไม่มีสินค้าวางอยู่)')) return;
    call('webRackDelete', [id]).then(function (r) { if (!r || !r.success) { alertBox(esc((r && r.error) || 'ลบไม่สำเร็จ'), 'danger'); return; } alertBox('ลบแล็ค ' + esc(id) + ' แล้ว', 'success'); load(function () { index(); renderEdit(); }); }).catch(function (e) { alertBox(esc(e.message || e), 'danger'); });
  };
  window.wmGen = function () {
    var pre = String($('wmGPre').value || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), n = Math.max(1, Math.min(100, Number($('wmGN').value) || 1)), lv = Number($('wmGL').value) || 1, sl = Number($('wmGS').value) || 10, zn = $('wmGZ').value.trim();
    if (!pre) { alertBox('ใส่ตัวนำหน้าแล็ค เช่น A', 'warning'); return; }
    var todo = []; for (var i = 1; i <= n; i++) { var id = pre + i; if (!rackById(id)) todo.push(id); }
    if (!todo.length) { alertBox('รหัสเหล่านี้มีอยู่แล้วทั้งหมด', 'info'); return; }
    var base = S.racks.reduce(function (a, r) { return Math.max(a, r.sort || 0); }, 0), done = 0, fail = 0;
    alertBox('กำลังสร้าง ' + todo.length + ' แล็ค...', 'info');
    var q = todo.slice(), worker = function () { if (!q.length) return Promise.resolve(); var id = q.shift(), idx = todo.indexOf(id); return call('webRackSave', [{ id: id, name: 'แล็ค ' + id, zone: zn, levels: lv, slots: sl, sort: base + idx + 1 }]).then(function (r) { if (r && r.success) done++; else fail++; }).catch(function () { fail++; }).then(worker); };
    Promise.all([worker(), worker(), worker()]).then(function () { alertBox('สร้างแล้ว ' + done + ' แล็ค' + (fail ? ' (ล้มเหลว ' + fail + ')' : ''), fail ? 'warning' : 'success'); load(function () { index(); renderEdit(); }); });
  };
})();
