/* ผังคลัง 3 มิติ — กำหนดตำแหน่งจัดเก็บ (เฉพาะแอดมิน)
   รหัสตำแหน่ง = แล็ค-ชั้น-ช่อง เช่น A-2-5  (เก็บในช่อง Location ของสินค้า คั่นหลายตำแหน่งด้วย ", ")
   ข้อมูลแล็คเก็บในตาราง storage_racks ผ่าน notes-api (webRackList / webRackSave / webRackDelete) */
(function () {
  var CW = 30, DEP = 54, LH = 66, POST = 4;      // กว้างต่อช่อง, ลึก, สูงต่อชั้น (หน่วยพิกเซลในฉาก)
  var PER_PAGE = 6;                               // จำนวนแล็คที่วาดพร้อมกัน
  var S = window._wm = { racks: [], loaded: false, zone: 'all', focus: '', q: '', sel: '', rot: -24, tilt: 56, zoom: 1, edit: false, page: 0, occ: {}, legacy: 0, pick: null, built: false };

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
  function alertBox(msg, type) { var el = $('wmAlert'); if (el) el.innerHTML = msg ? '<div class="alert alert-' + (type || 'info') + ' py-2 mb-2">' + msg + '</div>' : ''; if (msg && type === 'success') setTimeout(function () { if ($('wmAlert')) $('wmAlert').innerHTML = ''; }, 3500); }

  // ---------- เปิดหน้า ----------
  window.wmOpen = function () {
    if (!S.built) build();
    index(); render();
    load(function () { index(); render(); });
  };

  function build() {
    S.built = true;
    $('warehouseMap').innerHTML =
      '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2"><div><h3 class="fw-bold mb-1"><i class="fas fa-cubes me-2" style="color:#38bdf8"></i>ผังคลัง</h3><p class="text-muted small mb-0">กำหนดตำแหน่งจัดเก็บ: แล็ค · ชั้น · ช่อง — หมุนดูได้ คลิกช่องเพื่อดูหรือวางสินค้า</p></div>' +
      '<div class="d-flex gap-2 flex-wrap"><button class="btn btn-outline-secondary btn-sm" id="wmEditBtn" onclick="wmToggleEdit()"><i class="fas fa-sliders-h me-1"></i>จัดการแล็ค</button></div></div>' +
      '<div id="wmAlert"></div><div id="wmBody"></div>';
    window.addEventListener('resize', function () { if ($('warehouseMap') && $('warehouseMap').classList.contains('active')) fit(); });
  }

  window.wmToggleEdit = function () { S.edit = !S.edit; render(); };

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
    Object.keys(S.occ).forEach(function (k) {
      if (S.occ[k].some(function (it) { return (String(it.code) + ' ' + String(it.name) + ' ' + String(it.partNo || '')).toLowerCase().indexOf(q) !== -1; })) out.push(k);
    });
    return out;
  }

  function render() {
    var body = $('wmBody'); if (!body) return;
    var eb = $('wmEditBtn'); if (eb) { eb.classList.toggle('btn-primary', S.edit); eb.classList.toggle('btn-outline-secondary', !S.edit); }
    if (S.edit) { renderEdit(); return; }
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
      '<div class="wm-grid"><div class="wm-stagewrap"><div id="wmStage" class="wm-stage"><div id="wmWorld" class="wm-world"></div></div>' +
      '<div class="wm-ctl"><label>หมุน <input type="range" min="-80" max="80" value="' + S.rot + '" oninput="wmView(\'rot\',this.value)"></label><label>เอียง <input type="range" min="20" max="80" value="' + S.tilt + '" oninput="wmView(\'tilt\',this.value)"></label><label>ซูม <input type="range" min="40" max="220" value="' + Math.round(S.zoom * 100) + '" oninput="wmView(\'zoom\',this.value)"></label><button class="btn btn-sm btn-outline-secondary" onclick="wmReset()">รีเซ็ตมุมมอง</button></div>' + pager + '</div>' +
      '<div id="wmSide" class="wm-side"></div></div>';
    drawWorld(); side(); bindDrag();
  }

  // ---------- วาด 3 มิติ ----------
  function cube(x, y, z, w, d, h, cls, attrs) {
    return '<div class="wm-c ' + (cls || '') + '" ' + (attrs || '') + ' style="transform:translate3d(' + x + 'px,' + y + 'px,' + z + 'px);width:' + w + 'px;height:' + d + 'px">' +
      '<i class="f t" style="width:' + w + 'px;height:' + d + 'px;transform:translateZ(' + h + 'px)"></i>' +
      '<i class="f fr" style="width:' + w + 'px;height:' + h + 'px;top:' + d + 'px;transform:rotateX(90deg)"></i>' +
      '<i class="f bk" style="width:' + w + 'px;height:' + h + 'px;top:0;transform:rotateX(90deg)"></i>' +
      '<i class="f lf" style="width:' + d + 'px;height:' + h + 'px;left:0;transform:rotateZ(90deg) rotateX(90deg)"></i>' +
      '<i class="f rt" style="width:' + d + 'px;height:' + h + 'px;left:' + w + 'px;transform:rotateZ(90deg) rotateX(90deg)"></i></div>';
  }
  function slotState(code, hits) {
    var arr = S.occ[code]; if (!arr || !arr.length) return '';
    if (hits[code]) return 'hit';
    var low = arr.some(function (it) { return Number(it.stock) <= Number(it.min || 0) && Number(it.min || 0) > 0; });
    return low ? 'low' : 'ok';
  }
  function rackHtml(r, ox, oy) {
    var W = r.slots * CW, H = r.levels * LH, hits = {}; matches().forEach(function (k) { hits[k] = 1; });
    var h = '<div class="wm-rack" style="transform:translate3d(' + ox + 'px,' + oy + 'px,0)">';
    // เสา 4 ต้น
    [[0, 0], [W - POST, 0], [0, DEP - POST], [W - POST, DEP - POST]].forEach(function (p) { h += cube(p[0], p[1], 0, POST, POST, H + 8, 'post'); });
    for (var lv = 1; lv <= r.levels; lv++) {
      var z = (lv - 1) * LH;
      h += cube(0, 0, z, W, DEP, 3, 'shelf');
      for (var sl = 1; sl <= r.slots; sl++) {
        var code = r.id + '-' + lv + '-' + sl, st = slotState(code, hits), n = (S.occ[code] || []).length, x = (sl - 1) * CW + 2;
        var cls = 'pad' + (S.sel === code ? ' sel' : '');
        h += '<div class="wm-c ' + cls + '" data-slot="' + code + '" style="transform:translate3d(' + x + 'px,3px,' + (z + 3.5) + 'px);width:' + (CW - 4) + 'px;height:' + (DEP - 6) + 'px"><i class="f t" style="width:100%;height:100%;transform:translateZ(0)"></i></div>';
        if (n) h += cube(x + 1, 6, z + 3, CW - 6, DEP - 12, Math.min(LH - 14, 16 + Math.min(n, 4) * 10), 'box ' + st + (S.sel === code ? ' sel' : ''), 'data-slot="' + code + '"');
      }
      // ป้ายเลขชั้น
      h += '<div class="wm-lbl lv" style="transform:translate3d(-14px,' + (DEP / 2) + 'px,' + (z + 18) + 'px) rotateZ(calc(var(--rot) * -1)) rotateX(calc(var(--tilt) * -1)) translate(-50%,-50%)">' + lv + '</div>';
    }
    h += '<div class="wm-lbl rk" data-rack="' + r.id + '" style="transform:translate3d(' + (W / 2) + 'px,' + (DEP / 2) + 'px,' + (H + 26) + 'px) rotateZ(calc(var(--rot) * -1)) rotateX(calc(var(--tilt) * -1)) translate(-50%,-50%)" title="กดเพื่อดูเฉพาะแล็คนี้">' + esc(r.name) + '</div>';
    return h + '</div>';
  }
  function drawWorld() {
    var world = $('wmWorld'); if (!world) return;
    var list = visibleRacks(), pageList = S.focus ? list : list.slice(S.page * PER_PAGE, (S.page + 1) * PER_PAGE);
    var maxRow = 1100, x = 0, y = 0, rowH = 0, pos = [], ext = { w: 0, d: 0 };
    pageList.forEach(function (r) {
      var w = r.slots * CW; if (x > 0 && x + w > maxRow) { x = 0; y += rowH + 70; rowH = 0; }
      pos.push([r, x, y]); x += w + 60; rowH = Math.max(rowH, DEP); ext.w = Math.max(ext.w, x - 60); ext.d = y + DEP;
    });
    var h = '<div class="wm-floor" style="width:' + (ext.w + 160) + 'px;height:' + (ext.d + 160) + 'px;transform:translate3d(-80px,-80px,-1px)"></div>';
    pos.forEach(function (p) { h += rackHtml(p[0], p[1], p[2]); });
    world.innerHTML = '<div class="wm-origin" style="transform:translate(' + (-ext.w / 2) + 'px,' + (-ext.d / 2) + 'px)">' + h + '</div>';
    world._ext = ext; world._maxH = Math.max.apply(null, pageList.map(function (r) { return r.levels * LH; }).concat([LH]));
    fit();
  }
  function fit() {
    var st = $('wmStage'), w = $('wmWorld'); if (!st || !w || !w._ext) return;
    var sw = st.clientWidth || 800, need = (w._ext.w + 240) * (1 + Math.abs(Math.sin(S.rot * Math.PI / 180)) * 0.5);
    var sc = Math.min(1.6, sw / need) * S.zoom;
    st.style.setProperty('--rot', S.rot + 'deg'); st.style.setProperty('--tilt', S.tilt + 'deg');
    w.style.transform = 'scale(' + sc.toFixed(3) + ') rotateX(' + S.tilt + 'deg) rotateZ(' + S.rot + 'deg)';
    st.style.height = Math.max(360, Math.min(640, 200 + (w._ext.d + w._maxH) * sc * 0.9)) + 'px';
  }
  window.wmView = function (k, v) { v = Number(v); if (k === 'zoom') S.zoom = v / 100; else S[k] = v; fit(); };
  window.wmReset = function () { S.rot = -24; S.tilt = 56; S.zoom = 1; render(); };
  function bindDrag() {
    var st = $('wmStage'); if (!st) return; var down = null, moved = false;
    st.addEventListener('pointerdown', function (e) { down = { x: e.clientX, y: e.clientY, rot: S.rot, tilt: S.tilt }; moved = false; });
    window.addEventListener('pointermove', function (e) { if (!down) return; var dx = e.clientX - down.x, dy = e.clientY - down.y; if (Math.abs(dx) + Math.abs(dy) > 6) moved = true; if (!moved) return; S.rot = Math.max(-80, Math.min(80, down.rot + dx * 0.4)); S.tilt = Math.max(20, Math.min(80, down.tilt - dy * 0.3)); fit(); });
    window.addEventListener('pointerup', function () { down = null; setTimeout(function () { moved = false; }, 0); });
    st.addEventListener('click', function (e) {
      if (moved) return;
      var r = e.target.closest && e.target.closest('[data-rack]'); if (r) { wmFocus(r.getAttribute('data-rack')); return; }
      var t = e.target.closest && e.target.closest('[data-slot]'); if (t) wmSlot(t.getAttribute('data-slot'));
    });
  }
  window.wmZone = function (z) { S.zone = z; S.focus = ''; S.page = 0; render(); };
  window.wmFocus = function (id) { S.focus = id; S.page = 0; S.sel = ''; render(); };
  window.wmPage = function (d) { S.page += d; render(); };
  var qT; window.wmSearch = function (v) { S.q = v; clearTimeout(qT); qT = setTimeout(function () { S.page = 0; var el = $('wmQ'), pos = el ? el.selectionStart : 0; render(); var e2 = $('wmQ'); if (e2) { e2.focus(); try { e2.setSelectionRange(pos, pos); } catch (x) { } } }, 250); };

  // ---------- แผงข้าง: ช่องที่เลือก / สรุป ----------
  function pretty(code) { var m = code.match(TOKEN); if (!m) return code; var r = rackById(m[1]); return (r ? r.name : 'แล็ค ' + m[1]) + ' · ชั้น ' + m[2] + ' · ช่อง ' + m[3]; }
  window.wmSlot = function (code) {
    if (S.pick) { var it = S.pick; S.pick = null; place(it, code); return; }
    S.sel = code; drawWorld(); side();
  };
  function side() {
    var el = $('wmSide'); if (!el) return;
    if (!S.sel) {
      var placed = {}, total = allItems().length; Object.keys(S.occ).forEach(function (k) { S.occ[k].forEach(function (it) { placed[it.code] = 1; }); });
      var nPlaced = Object.keys(placed).length, slotsAll = S.racks.reduce(function (a, r) { return a + r.levels * r.slots; }, 0), occN = Object.keys(S.occ).length;
      var mh = matches();
      el.innerHTML = '<div class="wm-card"><h6 class="fw-bold mb-2">สรุปผังคลัง</h6><div class="wm-stat"><b>' + S.racks.length + '</b><span>แล็ค</span></div><div class="wm-stat"><b>' + slotsAll + '</b><span>ช่องทั้งหมด</span></div><div class="wm-stat"><b>' + occN + '</b><span>ช่องที่มีของ</span></div>' +
        '<div class="small text-muted mt-2">วางตำแหน่งแล้ว ' + nPlaced + ' จาก ' + total + ' รายการ' + (S.legacy ? '<br>ตำแหน่งแบบข้อความเดิมที่ยังไม่อยู่ในผัง: ' + S.legacy + ' รายการ' : '') + '</div>' +
        (S.q.trim() ? '<div class="mt-2 small">ค้นหา "' + esc(S.q) + '" เจอใน ' + mh.length + ' ช่อง (ไฮไลท์สีแดง)' + (mh.length ? '<div class="wm-hitlist">' + mh.slice(0, 20).map(function (k) { return '<a onclick="wmJump(\'' + k + '\')">' + esc(pretty(k)) + '</a>'; }).join('') + '</div>' : '') + '</div>' : '') +
        '<hr><h6 class="fw-bold mb-2">วางสินค้าเข้าช่อง</h6>' + pickBox() + '</div>' +
        '<div class="wm-legend"><span><i class="lg ok"></i>มีของ</span><span><i class="lg low"></i>ใกล้หมด</span><span><i class="lg hit"></i>ผลค้นหา</span></div>';
      bindPick(); return;
    }
    var arr = S.occ[S.sel] || [];
    el.innerHTML = '<div class="wm-card"><div class="d-flex justify-content-between align-items-start"><div><div class="text-muted small">ช่องที่เลือก</div><h5 class="fw-bold mb-0">' + esc(pretty(S.sel)) + '</h5><code>' + esc(S.sel) + '</code></div><button class="btn btn-sm btn-outline-secondary" onclick="wmClear()">✕</button></div>' +
      '<hr><div class="fw-bold small mb-1">สินค้าในช่องนี้ (' + arr.length + ')</div>' +
      (arr.length ? arr.map(function (it) { return '<div class="wm-it"><div class="flex-grow-1"><div class="fw-semibold">' + esc(it.name) + '</div><div class="small text-muted">' + esc(it.code) + ' · คงเหลือ ' + esc(typeof formatNumber === 'function' ? formatNumber(it.stock) : it.stock) + ' ' + esc(it.unit || '') + (tokens(it.location).length > 1 ? ' · อยู่หลายตำแหน่ง' : '') + '</div></div><button class="btn btn-sm btn-outline-danger" onclick="wmRemove(\'' + esc(it.code) + '\',\'' + S.sel + '\')">เอาออก</button></div>'; }).join('') : '<div class="text-muted small mb-2">ช่องว่าง</div>') +
      '<hr><div class="fw-bold small mb-1">วางสินค้าเข้าช่องนี้</div>' + pickBox(S.sel) + '</div>';
    bindPick();
  };
  window.wmClear = function () { S.sel = ''; drawWorld(); side(); };
  window.wmJump = function (code) { var m = code.match(TOKEN); if (m && !S.focus) { S.focus = m[1]; } S.sel = code; render(); };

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
