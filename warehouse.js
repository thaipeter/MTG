/* ผังคลัง 3 มิติ — กำหนดตำแหน่งจัดเก็บ (เฉพาะแอดมิน)
   รหัสตำแหน่ง = แล็ค-ชั้น-ช่อง เช่น A-2-5  (เก็บในช่อง Location ของสินค้า คั่นหลายตำแหน่งด้วย ", ")
   ข้อมูลแล็คเก็บในตาราง storage_racks ผ่าน notes-api (webRackList / webRackSave / webRackDelete) */
(function () {
  var CW = 30, DEP = 54, LH = 66, POST = 12, Z0 = 26, SH = 11, BH = 36;      // กว้างต่อช่อง, ลึก, สูงต่อชั้น (หน่วยพิกเซลในฉาก)
  var PER_PAGE = 6;                               // จำนวนแล็คที่วาดพร้อมกัน
  var S = window._wm = { racks: [], loaded: false, zone: 'all', focus: '', q: '', sel: '', rot: -24, tilt: 56, zoom: 1, edit: false, page: 0, occ: {}, legacy: 0, pick: null, built: false, sim: null, rpos: {}, caps: {}, gone: {}, capQ: null, tgt: null, wide: false, bd: null, sh: 0, px: 0, py: 0, it: '' };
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
  // ---------- กล่องนี้ใส่ได้กี่รายการ (ตาราง storage_slot_capacity ผ่าน box-api) ----------
  function loadCaps(cb) {
    call('webSlotCapList', []).then(function (r) { if (!r || !r.success) throw new Error((r && r.error) || 'ลองใหม่อีกครั้ง'); S.caps = r.caps || {}; S.gone = {}; (r.removed || []).forEach(function (c) { S.gone[c] = 1; }); cb && cb(); })
      .catch(function (e) { alertBox('โหลดจำนวนรายการต่อกล่องไม่สำเร็จ: ' + esc(e.message || e), 'danger'); cb && cb(); });
  }
  function noBox(code) { return !!S.gone[code] && !(S.occ[code] || []).length; }
  function boxBtn(code) {
    if (noBox(code)) return '<div class="small text-muted mt-1">ช่องนี้ลบกล่องออกแล้ว เหลือแต่ชั้นว่าง</div><button type="button" class="btn btn-outline-primary wm-fillbtn" onclick="wmBox(false)">ใส่กล่องกลับ</button>';
    return '<button type="button" class="wm-delbox" onclick="wmBox(true)">ลบกล่อง</button>';
  }
  window.wmBox = function (del) {
    var code = S.sel, m = code && code.match(TOKEN), r = m && rackById(m[1]); if (!r) return;
    if (del && (S.occ[code] || []).length) { Swal.fire({ icon: 'warning', title: 'กล่องนี้ยังมีของอยู่', text: 'กด "เพิ่ม / เอารายการออก" เอารายการออกให้หมดก่อน แล้วค่อยลบกล่อง' }); return; }
    var row = function (from) { var l = []; for (var i = from; i <= r.slots; i++) l.push(m[1] + '-' + m[2] + '-' + i); return l.filter(function (c) { return del ? !S.gone[c] && !(S.occ[c] || []).length : S.gone[c]; }); };
    var sets = { one: [code], end: row(+m[3]), row: row(1) }, opt = { one: 'เฉพาะกล่องนี้ (ช่อง ' + m[3] + ')' };
    if (sets.end.length > 1 && sets.end.length < sets.row.length) opt.end = 'ช่อง ' + m[3] + ' ไปจนสุดชั้น (' + sets.end.length + ' กล่อง)';
    if (sets.row.length > 1) opt.row = (del ? 'กล่องเปล่าทั้งชั้น ' : 'ทั้งชั้น ') + m[2] + ' (' + sets.row.length + ' กล่อง)';
    Swal.fire({
      icon: del ? 'warning' : 'question', title: del ? 'ลบกล่องออกจากผัง?' : 'ใส่กล่องกลับ?', text: pretty(code) + (del ? ' เลขช่องอื่นไม่เปลี่ยน และใส่กล่องกลับได้ภายหลัง' : ''),
      input: 'select', inputOptions: opt, inputValue: 'one', showCancelButton: true, confirmButtonText: del ? 'ลบกล่อง' : 'ใส่กล่องกลับ', cancelButtonText: 'ยกเลิก', showLoaderOnConfirm: true,
      allowOutsideClick: function () { return !Swal.isLoading(); },
      preConfirm: function (k) {
        return call('webSlotBoxSet', [{ slots: sets[k], removed: del }]).then(function (x) { if (!x || !x.success) throw new Error((x && x.error) || 'บันทึกไม่สำเร็จ'); return x; }).catch(function (e) { Swal.showValidationMessage(esc(e.message || e)); return false; });
      }
    }).then(function (x) {
      if (!x || !x.isConfirmed || !x.value) return;
      x.value.slots.forEach(function (c) { if (del) S.gone[c] = 1; else delete S.gone[c]; });
      if (S.sim) { S.sim = simBuild(S.sim.k, S.sim.order); S.it = ''; if (S.tgt && !S.wide) S.tgt = [S.sel]; }
      drawWorld(); side(); tip();
      var u = (x.value.used || []).length;
      alertBox((del ? 'ลบ ' : 'ใส่กลับ ') + x.value.slots.length + ' กล่องแล้ว' + (u ? ' · ข้าม ' + u + ' กล่องที่ยังมีของ' : ''), u ? 'warning' : 'success');
    });
  };
  function capBox(code) {
    var c = S.caps[code] || '', n = (O()[code] || []).length;
    return '<div class="wm-capbox"><label class="wm-cap">กล่องนี้ใส่ได้ <input id="wmCapN" type="number" min="1" max="50" step="1" inputmode="numeric" placeholder="' + (S.sim ? S.sim.k : '–') + '" value="' + c + '" onchange="wmCapSave(false)"> รายการ</label>' +
      '<button type="button" class="wm-link" onpointerdown="event.preventDefault()" onmousedown="event.preventDefault()" onclick="wmCapSave(true)">ใช้กับทั้งชั้น</button><div class="small text-muted">' + (c ? 'ตอนนี้มี ' + n + ' จาก ' + c + ' รายการ' + (n > c ? ' <b style="color:#f87171">เกิน</b>' : '') + ' · ลบเลขออก = กลับเป็นค่าปกติ' : S.sim ? 'ค่าปกติ ' + S.sim.k + ' รายการ ใส่เลขถ้ากล่องนี้จุได้ไม่เท่ากล่องอื่น' : 'ยังไม่จำกัด ใส่เลขถ้าต้องการจำกัด') + '</div></div>';
  }
  window.wmCapSave = function (row) {
    var inp = $('wmCapN'), code = S.sel, m = code.match(TOKEN), v = String(inp.value).trim(), old = S.caps[code] || '';
    if (inp.validity.badInput || (v !== '' && !/^([1-9]|[1-4]\d|50)$/.test(v))) { alertBox('ใส่เป็นเลข 1 ถึง 50', 'warning'); inp.value = old; return; }
    var slots = [code], r = rackById(m[1]); if (row) { slots = []; for (var i = 1; i <= r.slots; i++) slots.push(m[1] + '-' + m[2] + '-' + i); }
    if (!row && String(old) === v) return;
    // ต่อคิวกัน: กด "ทั้งชั้น" ขณะช่องกรอกกำลังบันทึก จะได้ไม่ทับกัน
    S.capQ = (S.capQ || Promise.resolve()).then(function () { return call('webSlotCapSave', [{ slots: slots, max: v }]); }).then(function (x) {
      if (!x || !x.success) throw new Error((x && x.error) || 'บันทึกไม่สำเร็จ');
      slots.forEach(function (c) { if (x.max) S.caps[c] = x.max; else delete S.caps[c]; });
      if (S.sim) { var hi = S.sim.hi; S.sim = simBuild(S.sim.k, S.sim.order); if (hi != null) { var nb = S.sim.slotBlock[S.sel]; S.sim.hi = nb == null ? null : nb; } S.it = ''; if (S.tgt && S.sel && !S.wide) S.tgt = [S.sel]; }
      drawWorld(); side();
      alertBox((row ? 'ทั้งชั้น ' + m[2] + ' ของ ' + esc(r.name) : esc(pretty(code))) + (x.max ? ' ใส่ได้กล่องละ ' + x.max + ' รายการ' : ' กลับเป็นค่าปกติ') + ' บันทึกแล้ว', 'success');
    }).catch(function (e) { var el = $('wmCapN'); if (el && S.sel === code) el.value = S.caps[code] || ''; alertBox(esc(e.message || e), 'danger'); });
  };

  function alertBox(msg, type) { if (msg) Swal.fire({ icon: { danger: 'error', success: 'success', warning: 'warning' }[type] || 'info', title: msg }); }

  // ---------- เปิดหน้า ----------
  window.wmOpen = function () {
    if (!S.built) build();
    index(); render(); setTimeout(lay, 400); setTimeout(lay, 1500);
    load(function () { index(); render(); loadCaps(function () { if (S.sim) { S.sim = simBuild(S.sim.k, S.sim.order); render(); } else if (Object.keys(S.gone).length) render(); else tip(); }); });
  };

  function build() {
    S.built = true;
    $('warehouseMap').innerHTML =
      '<div class="wm-head d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2"><div class="wm-ttl"><h3 class="fw-bold mb-1"><i class="fas fa-cubes me-2" style="color:#38bdf8"></i>ผังคลัง</h3></div>' +
      '<div class="wm-acts d-flex gap-2 flex-wrap"><button class="btn btn-outline-secondary btn-sm wm-helpbtn" onclick="wmHelp()">วิธีใช้</button><button class="btn btn-outline-info btn-sm" onclick="wmSimOpen()"><i class="fas fa-flask me-1"></i>จำลองจัดตามหมวดหมู่</button><button class="btn btn-outline-secondary btn-sm" id="wmEditBtn" onclick="wmToggleEdit()"><i class="fas fa-sliders-h me-1"></i>จัดการแล็ค</button></div></div>' +
      '<div id="wmBody"></div>';
    window.addEventListener('resize', lay);
  }
  window.wmHelp = function () {
    Swal.fire({ title: 'วิธีใช้ผังคลัง', confirmButtonText: 'เข้าใจแล้ว', html: '<ul class="wm-help"><li><b>คลิกกล่อง</b> ดูของในกล่อง ใส่รายการ หรือลบกล่อง</li><li><b>ลากเมาส์</b> หมุนมุมมอง</li><li><b>ลูกกลิ้งเมาส์</b> ซูมเข้าออก</li><li><b>ลากเมาส์ขวา</b> เลื่อนภาพ</li><li><b>ค้นหาแล้วกดชื่อสินค้า</b> พาไปที่กล่องนั้น</li></ul>' });
  };
  // จอคอม: ให้ผังกับแผงข้างสูงพอดีพื้นที่ที่เหลือของหน้าต่าง ไม่ต้องเลื่อนหน้า
  function lay() {
    var sec = $('warehouseMap'), g = sec && sec.querySelector('.wm-grid'); if (!g || !g.offsetParent) return;
    if (window.innerWidth < 992) { sec.style.removeProperty('--wmh'); return; }
    var y = 0; for (var e = g.parentElement; e; e = e.parentElement) y += e.scrollTop || 0;
    sec.style.setProperty('--wmh', Math.max(360, Math.floor(window.innerHeight - g.getBoundingClientRect().top - y - 14)) + 'px');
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
    Object.keys(O()).forEach(function (k) {
      if (O()[k].some(function (it) { return (String(it.code) + ' ' + String(it.name) + ' ' + String(it.partNo || '')).toLowerCase().indexOf(q) !== -1; })) out.push(k);
    });
    return out;
  }

  function render() {
    var body = $('wmBody'); if (!body) return;
    var eb = $('wmEditBtn'); if (eb) { eb.classList.toggle('btn-primary', S.edit); eb.classList.toggle('btn-outline-secondary', !S.edit); }
    $('warehouseMap').classList.toggle('wm-view', !S.edit && !!S.racks.length);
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
      '<div class="wm-grid"><div class="wm-stagewrap"><div id="wmTip" class="wm-tip" style="display:none"></div><div id="wmStage" class="wm-stage"><div id="wmWorld" class="wm-world"></div></div>' +
      '<div class="wm-ctl"><button type="button" id="wmAll" class="btn btn-sm btn-primary wm-all" style="display:none" onclick="wmShowAll()">ดูทั้งผัง</button><label>หมุน <input type="range" min="-180" max="180" value="' + S.rot + '" oninput="wmView(\'rot\',this.value)"></label><label>เอียง <input type="range" min="15" max="85" value="' + S.tilt + '" oninput="wmView(\'tilt\',this.value)"></label><label>ซูม <input type="range" min="50" max="600" value="' + Math.round(S.zoom * 100) + '" oninput="wmView(\'zoom\',this.value)"></label><button class="btn btn-sm btn-outline-secondary" onclick="wmTurn(-90)" title="หมุนซ้าย 90°">⟲ 90°</button><button class="btn btn-sm btn-outline-secondary" onclick="wmTurn(90)" title="หมุนขวา 90°">⟳ 90°</button><button class="btn btn-sm btn-outline-secondary" onclick="wmReset()">รีเซ็ตมุมมอง</button></div>' + pager + '</div>' +
      '<div id="wmSide" class="wm-side"></div></div>';
    lay(); drawWorld(); side(); bindDrag();
  }

  // ---------- วาด 3 มิติ ----------
  // วาดด้วย WebGL (การ์ดจอ): ผืนผ้าใบเดียวใช้ซ้ำทุกครั้ง  พิกัดฉากกับสูตรมุมมองตรงกับ view()
  var G = { gl: null, cv: null, parts: [], sel: null, codes: [], v: null };
  function hex(c) { var n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function sh(c, k) { return [Math.min(255, c[0] * k), Math.min(255, c[1] * k), Math.min(255, c[2] * k)]; }
  function Mesh() { this.a = []; }
  // จุดละ 9 ค่า: ตำแหน่ง 3, สี 3, รหัสช่อง 3
  Mesh.prototype.poly = function (pts, c, id) {
    var i0 = id & 255, i1 = id >> 8 & 255; c = [c[0] / 255, c[1] / 255, c[2] / 255];
    for (var i = 1; i < pts.length - 1; i++) [pts[0], pts[i], pts[i + 1]].forEach(function (p) { this.a.push(p[0], p[1], p[2], c[0], c[1], c[2], i0 / 255, i1 / 255, 0); }, this);
  };
  Mesh.prototype.box = function (x, y, z, w, d, h, c, id, top) {
    var X = x + w, Y = y + d, Z = z + h, q = this; id = id || 0;
    q.poly([[x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z]], top || sh(c, 1.22), id); q.poly([[x, y, z], [X, y, z], [X, Y, z], [x, Y, z]], sh(c, .45), id);
    q.poly([[x, Y, z], [X, Y, z], [X, Y, Z], [x, Y, Z]], c, id); q.poly([[x, y, z], [X, y, z], [X, y, Z], [x, y, Z]], c, id);
    q.poly([[x, y, z], [x, Y, z], [x, Y, Z], [x, y, Z]], sh(c, .72), id); q.poly([[X, y, z], [X, Y, z], [X, Y, Z], [X, y, Z]], sh(c, .72), id);
  };
  var VS = 'attribute vec3 p;attribute vec3 c;attribute vec3 i;uniform vec4 r;uniform vec4 m;uniform vec4 n;uniform float k;varying vec3 o;' +
    'void main(){float x=p.x*r.x-p.y*r.y;float y=p.x*r.y+p.y*r.x;float u=y*r.z-p.z*r.w;float d=y*r.w+p.z*r.z;' +
    'gl_Position=vec4((x*m.x+m.y)*m.w,-(u*m.x+m.z)*n.x,n.y+n.z*d,1.0-d/1900.0);o=k>0.5?i:c;}';
  var FS = 'precision mediump float;varying vec3 o;uniform float a;void main(){gl_FragColor=vec4(o*a,a);}';
  function glInit() {
    if (G.gl) return true; if (G.bad) return false;
    var cv = document.createElement('canvas'), gl = cv.getContext('webgl', { antialias: true, alpha: true }); if (!gl) { G.bad = true; return false; }
    cv.className = 'wm-cv'; G.cv = cv;
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); G.gl = null; G.parts = []; G.sel = null; });
    cv.addEventListener('webglcontextrestored', function () { glSetup(gl); if ($('wmWorld')) drawWorld(); });
    glSetup(gl); return true;
  }
  function glSetup(gl) {
    var pr = gl.createProgram();
    [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(function (x) { var o = gl.createShader(x[0]); gl.shaderSource(o, x[1]); gl.compileShader(o); gl.attachShader(pr, o); });
    ['p', 'c', 'i'].forEach(function (n, i) { gl.bindAttribLocation(pr, i, n); });
    gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('WebGL: ' + gl.getProgramInfoLog(pr));
    gl.useProgram(pr); [0, 1, 2].forEach(function (i) { gl.enableVertexAttribArray(i); });
    G.u = {}; ['r', 'm', 'n', 'k', 'a'].forEach(function (n) { G.u[n] = gl.getUniformLocation(pr, n); });
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); G.gl = gl;
  }
  // เครื่องที่วาดไม่ทัน: ลดความละเอียดเฉพาะตอนกำลังขยับ แล้วกลับมาคมชัดเมื่อหยุด
  function moving() { var n = performance.now(), d = n - (G.tm || 0); G.tm = n; if (d < 400) { G.slow = d > 45 ? (G.slow || 0) + 1 : 0; if (G.slow >= 3) G.q = Math.max(.4, (G.q || 1) * .7); } }
  function rest() { G.slow = 0; if (G.q && G.q !== 1) { G.q = 1; paint(); } }
  function buf(mesh) { var gl = G.gl, b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mesh.a), gl.STATIC_DRAW); return { b: b, n: mesh.a.length / 9 }; }
  function bindDraw(o, mode) { var gl = G.gl; gl.bindBuffer(gl.ARRAY_BUFFER, o.b); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 36, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 36, 12); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 36, 24); gl.drawArrays(mode, 0, o.n); }
  function paint(pick, gho) {
    var gl = G.gl, v = G.v, st = $('wmStage'); if (!gl || !v || !st) return;
    var w = st.clientWidth, h = st.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1) * (pick ? 1 : G.q || 1), pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    if (pick) { pw = G.cv.width; ph = G.cv.height; }
    if (G.cv.width !== pw || G.cv.height !== ph) { G.cv.width = pw; G.cv.height = ph; }
    var R = v.R, N = Math.min(R, 1750), b = -((1900 - N) + (1900 + R)) / 1900 / (N + R), a = -(1900 - N) / 1900 - b * N;
    gl.viewport(0, 0, pw, ph); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform4f(G.u.r, Math.cos(v.r), Math.sin(v.r), Math.cos(v.t), Math.sin(v.t)); gl.uniform4f(G.u.m, v.sc, v.tx, v.ty, 2 / w); gl.uniform4f(G.u.n, 2 / h, a, b, 0);
    gl.uniform1f(G.u.k, pick ? 1 : 0); gl.uniform1f(G.u.a, 1); gl.disable(gl.BLEND); gl.depthMask(true);
    G.parts.forEach(function (o) { if ((gho ? o.off : !o.off) && !(pick && o.floor)) bindDraw(o.g, gl.TRIANGLES); });
    if (pick) return;
    gl.enable(gl.BLEND); gl.depthMask(false);
    // แล็คที่ไม่เกี่ยว: ลงความลึกก่อนแล้วค่อยลงสีจาง จะได้ไม่ซ้อนกันรก
    var gh = G.parts.filter(function (o) { return o.off; });
    if (gh.length) { gl.depthMask(true); gl.colorMask(false, false, false, false); gh.forEach(function (o) { bindDraw(o.g, gl.TRIANGLES); }); gl.colorMask(true, true, true, true); gl.depthMask(false); gl.uniform1f(G.u.a, .16); gh.forEach(function (o) { bindDraw(o.g, gl.TRIANGLES); }); }
    if (G.sel) { gl.uniform1f(G.u.a, .28); bindDraw(G.sel.f, gl.TRIANGLES); gl.disable(gl.DEPTH_TEST); gl.uniform1f(G.u.a, 1); bindDraw(G.sel.l, gl.TRIANGLES); gl.enable(gl.DEPTH_TEST); }
    gl.depthMask(true);
  }
  // คลิกตรงไหน = ช่องไหน: วาดรหัสช่องเป็นสีแล้วอ่านสีใต้เมาส์
  function pickAt(cx, cy) {
    var gl = G.gl; if (!gl) return ''; var q = G.cv.getBoundingClientRect(), k = G.cv.width / q.width, px = new Uint8Array(4);
    // วาดลงกรอบแยกที่ไม่ลบรอยหยัก ไม่งั้นรหัสที่ขอบกล่องจะปนกันแล้วได้ช่องผิด
    var W = G.cv.width, H = G.cv.height, fb = gl.createFramebuffer(), tx = gl.createTexture(), rb = gl.createRenderbuffer();
    gl.bindTexture(gl.TEXTURE_2D, tx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, W, H);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tx, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
    paint(true); gl.readPixels(Math.floor((cx - q.left) * k), H - 1 - Math.floor((cy - q.top) * k), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    // ไม่โดนแล็คที่ดูอยู่ → ลองแล็คที่จางอยู่ จะได้กดข้ามไปแล็คอื่นได้เลย
    if (!px[3] && S.tgt) { paint(true, true); gl.readPixels(Math.floor((cx - q.left) * k), H - 1 - Math.floor((cy - q.top) * k), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); gl.deleteTexture(tx); gl.deleteRenderbuffer(rb);
    return px[3] === 255 ? G.codes[px[0] + px[1] * 256] || '' : '';
  }
  // จุดในฉาก → พิกเซลในกรอบ
  function proj(x, y, z) {
    var v = G.v, w = $('wmWorld'), st = $('wmStage'); x -= w._ext.w / 2; y -= w._ext.d / 2;
    var x1 = x * Math.cos(v.r) - y * Math.sin(v.r), y1 = x * Math.sin(v.r) + y * Math.cos(v.r), f = 1900 / (1900 - (y1 * Math.sin(v.t) + z * Math.cos(v.t)));
    return [st.clientWidth / 2 + (x1 * v.sc + v.tx) * f, st.clientHeight / 2 + ((y1 * Math.cos(v.t) - z * Math.sin(v.t)) * v.sc + v.ty) * f];
  }
  // ช่อง 1 อยู่ซ้ายมือเสมอเมื่อยืนหน้าแล็ค: ฝั่งที่หันหลังให้จึงนับกลับทาง
  function slotX(id, sl) { var p = S.rpos[id], r = rackById(id); return (p && p[2] < 0 && r ? r.slots - sl : sl - 1) * CW; }
  S.slotRect = function (code) { var m = code.match(TOKEN), p = S.rpos[m[1]], x = slotX(m[1], +m[3]), z = Z0 + (m[2] - 1) * LH, o = [1e9, 1e9, -1e9, -1e9]; [x, x + CW].forEach(function (a) { [p[1] + 3, p[1] + DEP - 3].forEach(function (b) { [z, z + BH].forEach(function (c) { var q = proj(a, b, c); o = [Math.min(o[0], q[0]), Math.min(o[1], q[1]), Math.max(o[2], q[0]), Math.max(o[3], q[1])]; }); }); }); return o; };
  function slotState(code, hits) {
    var arr = O()[code]; if (!arr || !arr.length) return '';
    if (hits[code]) return 'hit';
    var low = arr.some(function (it) { return Number(it.stock) <= Number(it.min || 0) && Number(it.min || 0) > 0; });
    return low ? 'low' : 'ok';
  }
  var STEEL = [104, 118, 124], RED = [178, 38, 44], BLACK = [40, 44, 48], METAL = [[176, 184, 188], [120, 130, 136], [214, 218, 220], [92, 100, 106], [150, 156, 150]];
  // กล่องปากเปิด: ผนังข้างลาดลงหาขอบหน้าเตี้ย มีของอยู่ข้างใน  fc: 1 หันหน้า +y, -1 หันหน้า -y
  function bin(m, x, y0, z, fc, c, id, n, dim) {
    var D = DEP - 13, yb = fc > 0 ? y0 + 9 : y0 + DEP - 9, Y = function (t) { return yb + fc * t; }, x0 = x + 1, x1 = x + CW - 1, lip = BH * .45, w = 1.6, z0 = z + .3;
    var side = function (xx, k) { m.poly([[xx, Y(0), z0], [xx, Y(D), z0], [xx, Y(D), z + lip], [xx, Y(D * .7), z + BH], [xx, Y(0), z + BH]], sh(c, k), id); };
    side(x0, .74); side(x1, .74); side(x0 + w, .62); side(x1 - w, .62);
    // ขอบบน (เห็นความหนา)
    [[x0, x0 + w], [x1 - w, x1]].forEach(function (q) { m.poly([[q[0], Y(0), z + BH], [q[1], Y(0), z + BH], [q[1], Y(D * .7), z + BH], [q[0], Y(D * .7), z + BH]], sh(c, 1.25), id); m.poly([[q[0], Y(D * .7), z + BH], [q[1], Y(D * .7), z + BH], [q[1], Y(D), z + lip], [q[0], Y(D), z + lip]], sh(c, 1.12), id); });
    m.poly([[x0, Y(0), z0], [x1, Y(0), z0], [x1, Y(0), z + BH], [x0, Y(0), z + BH]], sh(c, .85), id);
    m.poly([[x0, Y(D), z0], [x1, Y(D), z0], [x1, Y(D), z + lip], [x0, Y(D), z + lip]], c, id);
    m.poly([[x0, Y(D), z + lip], [x1, Y(D), z + lip], [x1, Y(D - 2), z + lip], [x0, Y(D - 2), z + lip]], sh(c, 1.28), id);
    m.poly([[x0, Y(D - 2), z0], [x1, Y(D - 2), z0], [x1, Y(D - 2), z + lip], [x0, Y(D - 2), z + lip]], sh(c, .7), id);
    // แถบป้ายหน้ากล่อง
    if (!dim) m.poly([[x + 8, Y(D + .3), z + 4], [x + CW - 8, Y(D + .3), z + 4], [x + CW - 8, Y(D + .3), z + 11], [x + 8, Y(D + .3), z + 11]], [236, 238, 235], id);
    m.poly([[x0, Y(0), z + 5], [x1, Y(0), z + 5], [x1, Y(D - 2), z + 5], [x0, Y(D - 2), z + 5]], sh(c, .42), id);
    var rnd = function (k) { var t = Math.sin(id * 12.9898 + k * 78.233) * 43758.5453; return t - Math.floor(t); };
    for (var i = 0; n && i < 3 + Math.min(n, 4); i++) { var bw = 6 + rnd(i) * 7, bd = 7 + rnd(i + 9) * 9, bx = x0 + w + rnd(i + 20) * (CW - 2 - 2 * w - bw), by = 2 + rnd(i + 30) * (D - 6 - bd), bh = 5 + rnd(i + 40) * 9; m.box(bx, fc > 0 ? Y(by) : Y(by + bd), z + 5, bw, bd, bh, dim ? [52, 63, 84] : METAL[(id + i) % 5], id); }
  }
  function rackMesh(r, oy, fc, paired) {
    var m = new Mesh(), hits = {}; matches().forEach(function (k) { hits[k] = 1; });
    var W = r.slots * CW, ox = 0, yf = fc > 0 ? oy + DEP - 5 : oy;
    for (var lv = 1; lv <= r.levels; lv++) {
      var z = Z0 + (lv - 1) * LH;
      // คานเหล็กขอบหน้า + ท่อหัวท้าย
      m.box(ox, yf, z - SH, W, 5, SH - 3, STEEL); m.box(ox, oy, z - SH, 5, DEP, SH - 3, STEEL); m.box(ox + W - 5, oy, z - SH, 5, DEP, SH - 3, STEEL);
      if (!paired) m.box(ox, fc > 0 ? oy : oy + DEP - 5, z - SH, W, 5, SH - 3, STEEL);
      for (var sl = 1; sl <= r.slots; sl++) {
        var code = r.id + '-' + lv + '-' + sl, id = G.codes.push(code) - 1, x = ox + slotX(r.id, sl), arr = O()[code], n = arr ? arr.length : 0;
        // แผ่นไม้ดำขอบแดง (แบ่งตามช่องเพื่อให้คลิกช่องว่างได้)
        m.box(x, oy, z - 3, CW, DEP, 3, RED, id, sl % 2 ? BLACK : sh(BLACK, 1.18));
        if (!n && S.gone[code]) continue;   // ลบกล่องแล้ว เหลือชั้นว่าง
        if (!n) { bin(m, x, oy, z, fc, S.sim && S.sim.hi != null ? [44, 54, 74] : [98, 112, 138], id, 0, true); continue; }   // กล่องเปล่า
        var st = slotState(code, hits), bi = S.sim ? S.sim.slotBlock[code] : -1, dim = !!(S.sim && S.sim.hi != null && S.sim.hi !== bi);
        var c = st === 'hit' ? [242, 72, 56] : dim ? [62, 74, 98] : S.sim && bi != null ? hex(S.sim.blocks[bi].color) : S.sim ? [226, 232, 240] : st === 'low' ? [232, 98, 30] : [240, 178, 6];
        bin(m, x, oy, z, fc, c, id, n, dim && st !== 'hit');
      }
    }
    return m;
  }
  // เสาเหล็กกลาง + แขนรับชั้น ใช้ร่วมกันสองด้าน
  function frameMesh(rs, oy) {
    var m = new Mesh(), W = 0, L = 0, two = rs.length > 1, yc = two ? oy + DEP : oy + 6; rs.forEach(function (r) { W = Math.max(W, r.slots * CW); L = Math.max(L, r.levels); });
    var np = Math.max(2, Math.round(W / 200) + 1), inset = Math.min(34, W / 6);
    for (var i = 0; i < np; i++) {
      var x = inset + (W - 2 * inset - POST) * i / (np - 1);
      m.box(x - 5, yc - POST / 2 - 5, 0, POST + 10, POST + 10, 2, STEEL);
      m.box(x, yc - POST / 2, 0, POST, POST, Z0 + (L - 1) * LH - 3, sh(STEEL, .92));
      for (var lv = 1; lv <= L; lv++) { var z = Z0 + (lv - 1) * LH - SH - 6, y0 = two ? oy + 6 : oy + 1, d = two ? DEP * 2 - 12 : DEP - 7; m.box(x - 5, y0, z, 5, d, 8, sh(STEEL, .85)); m.box(x + POST, y0, z, 5, d, 8, sh(STEEL, .85)); }
    }
    return m;
  }
  function showSel() {
    G.sel = null; if (!G.gl) return;
    var m = S.sel && S.sel.match(TOKEN), p = m && S.rpos[m[1]], w = $('wmWorld');
    if (p && w && w._ext) {
      var f = new Mesh(), l = new Mesh(), RD = [235, 20, 30], x = slotX(m[1], +m[3]) - w._ext.w / 2, y = p[1] + 2 - w._ext.d / 2, z = Z0 + (m[2] - 1) * LH + .5, d = DEP - 4, h = BH + 5;
      f.box(x, y, z, CW, d, h, RD);
      // เส้นขาวหนารองหลัง แล้วทับด้วยแดง: เห็นชัดบนกล่องทุกสี
      [[3.6, [255, 255, 255]], [2.2, RD]].forEach(function (g) {
        var e = g[0], c = g[1], bar = function (a, b, k, A, B, K) { l.box(a - e / 2, b - e / 2, k - e / 2, A + e, B + e, K + e, c, 0, c); };
        [0, d].forEach(function (a) { [0, h].forEach(function (b) { bar(x, y + a, z + b, CW, 0, 0); }); });
        [0, CW].forEach(function (a) { [0, h].forEach(function (b) { bar(x + a, y, z + b, 0, d, 0); }); [0, d].forEach(function (b) { bar(x + a, y + b, z, 0, 0, h); }); });
      });
      G.sel = { f: buf(f), l: buf(l) };
    }
    paint();
  }
  // รูปสินค้า: big = รูปใหญ่ (ตัวที่กดเลือก), ไม่ big = รูปย่อ
  function pic(it, big) {
    var f = big ? window.getFullImgUrl : window.getProxyImgUrl, u = it.imageUrl && typeof f === 'function' ? f(it.imageUrl) : (it.imageUrl && it.imageUrl !== '-' ? String(it.imageUrl).split(',')[0].trim() : '');
    if (!u) return big ? '<button type="button" class="wm-pic big none" data-pic="' + esc(it.code) + '" onclick="wmPic(this)">ยังไม่มีรูป กดเพื่อเพิ่ม</button>' : '<span class="wm-pic none" aria-hidden="true"></span>';
    return '<button type="button" class="wm-pic' + (big ? ' big' : '') + '" data-pic="' + esc(it.code) + '" onclick="wmPic(this)" title="กดดูรูปใหญ่"><img src="' + esc(u) + '" alt="' + esc(it.name) + '" onerror="this.parentNode.classList.add(\'none\');this.remove()"></button>';
  }
  window.wmPic = function (el) { var it = findItem(el.getAttribute('data-pic')); if (it && typeof viewItemImage === 'function') viewItemImage(it.code, isTool(it) ? 'tool' : 'item', it.name); };
  function tipRow(it, open, many) {
    var n = function (v) { return esc(typeof formatNumber === 'function' ? formatNumber(v) : v); }, u = esc(it.unit || ''), code = esc(it.code);
    var head = '<span class="fw-semibold">' + esc(it.name) + '</span><span class="small text-muted">' + code + ' · คงเหลือ ' + n(it.stock) + ' ' + u + '</span>';
    if (!open) return '<div class="wm-tipit row2">' + pic(it, false) + '<button type="button" class="wm-tipbtn" data-it="' + code + '" aria-expanded="false" onclick="wmItem(this)">' + head + '<span class="wm-more">ดูรายละเอียด</span></button></div>';
    var price = Number(it.price) || 0, see = typeof userCanSeePrice !== 'function' || userCanSeePrice(), pos = slotsOf(it).filter(function (c) { return c !== S.sel; });
    var rows = [['Part No.', esc(it.partNo || '-')], ['หมวด', esc(it.category || '-')], ['ขั้นต่ำ', n(it.min || 0) + ' ' + u]];
    if (price && see) rows.push(['ราคา', '฿' + price.toLocaleString('en-US', { maximumFractionDigits: 2 }) + ' / ' + (u || 'หน่วย')]);
    if (pos.length) rows.push(['ช่องอื่น', pos.map(function (c) { return esc(pretty(c)); }).join('<br>')]);
    return '<div class="wm-tipit open">' + pic(it, true) + (many ? '<button type="button" class="wm-tipbtn" data-it="' + code + '" aria-expanded="true" onclick="wmItem(this)">' + head + '</button>' : '<div class="wm-tipbtn">' + head + '</div>') +
      '<dl class="wm-dl">' + rows.map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>'; }).join('') + '</dl>' +
      '<div class="d-flex gap-2 mt-2"><button type="button" class="btn btn-sm btn-primary" data-it="' + code + '" onclick="wmHist(this)">ประวัติรับ-เบิก</button><button type="button" class="btn btn-sm btn-outline-secondary" data-it="' + code + '" onclick="wmEditIt(this)">แก้ไข</button></div></div>';
  }
  // กดชื่อในกล่องข้อมูล: เปิด/พับรายละเอียดตรงที่เดิม
  window.wmItem = function (el) {
    var c = el.getAttribute('data-it'); S.it = S.it === c ? '' : c; S.itTop = false; tip(); side(); if (S.it && S.tgt) fly(front(S.sel.split('-')[0]), 72);
    var o = document.querySelector('#wmTip .wm-tipit.open'); if (o) $('wmTip').scrollTop = Math.max(0, o.offsetTop - 8);
  };
  window.wmHist = function (el) { if (typeof showReceiveHistory === 'function') showReceiveHistory(el.getAttribute('data-it')); };
  window.wmEditIt = function (el) {
    var it = findItem(el.getAttribute('data-it')); if (!it || typeof openEditItemModal !== 'function') return;
    openEditItemModal(it.code, it.name, typeof getItemCategory === 'function' ? getItemCategory(it) : it.category, it.unit || '', it.min, isTool(it) ? 'tool' : 'item', it.location || '', Number(it.price) || 0, it.partNo || '');
  };
  function tip() {
    var t = $('wmTip'); if (!t) return;
    if (!S.sel) { t.style.display = 'none'; return; }
    var arr = O()[S.sel] || [], sm = S.sim;
    var cat = sm && sm.slotBlock[S.sel] != null ? sm.blocks[sm.slotBlock[S.sel]] : null;
    t.style.display = 'block';
    arr = arr.map(function (it) { return findItem(it.code) || it; });
    if (S.it && S.itTop) arr.sort(function (a, b) { return (b.code === S.it) - (a.code === S.it); });
    // วางกล่องข้อมูลฝั่งตรงข้ามกับช่องที่เลือก จะได้ไม่บังกัน
    var stw = $('wmStage').clientWidth, sm2 = S.sel.match(TOKEN), right = false;
    if (G.v && S.rpos[sm2[1]]) { var q = S.slotRect(S.sel); right = !shiftFor() && (q[0] + q[2]) / 2 < stw / 2; }
    t.style.left = right ? 'auto' : '10px'; t.style.right = right ? '10px' : 'auto';
    t.innerHTML = '<div class="d-flex justify-content-between align-items-start"><div><div class="fw-bold">' + esc(pretty(S.sel)) + '</div>' + (cat ? '<div class="small" style="color:' + cat.color + '">หมวด ' + esc(cat.cat) + '</div>' : '') + '</div><button class="btn btn-sm btn-outline-secondary py-0" onclick="wmClear()">✕</button></div>' + (noBox(S.sel) ? boxBtn(S.sel) : fillBtn(arr.length) + capBox(S.sel) +
      (arr.length ? arr.map(function (it) { return tipRow(it, arr.length === 1 || it.code === S.it, arr.length > 1); }).join('') : '<div class="small text-muted mt-1">กล่องว่าง ยังไม่ได้ใส่รายการ</div>') + boxBtn(S.sel));
  }
  function fillBtn(n) { return '<button type="button" class="btn btn-primary wm-fillbtn" onclick="wmFill()">' + (n && !S.sim ? 'เพิ่ม / เอารายการออก' : 'ใส่รายการในกล่องนี้') + '</button>'; }
  function drawWorld() {
    var world = $('wmWorld'); if (!world) return;
    var list = visibleRacks(), pageList = S.focus ? list : list.slice(S.page * PER_PAGE, (S.page + 1) * PER_PAGE);
    // จับคู่แล็คที่อยู่ติดกันในแถวเดียวกันให้หันหลังชนกันบนเสาเดียวกัน (แถวละ 2 ฝั่ง)
    S.rpos = {}; var AISLE = 130, y = 0, groups = [], ext = { w: 0, d: 0 };
    for (var gi = 0; gi < pageList.length; gi++) {
      var A = pageList[gi], C = pageList[gi + 1];
      if (C && (A.zone || '') === (C.zone || '')) { groups.push([C, A]); gi++; } else groups.push([A]);
    }
    groups.reverse();   // แล็คแรก (เช่น A1) อยู่หน้าสุด หันหน้าเข้าหาคนดู คู่ของมันอยู่ด้านหลัง
    groups.forEach(function (g, i) {
      if (i) y += AISLE; g.y = y;
      g.forEach(function (r) { S.rpos[r.id] = [0, y, g.length > 1 && r === g[0] ? -1 : 1]; ext.w = Math.max(ext.w, r.slots * CW); y += DEP; });
      ext.d = y;
    });
    if (!glInit()) { world.innerHTML = '<div class="wm-nogl">เบราว์เซอร์นี้ปิดการวาด 3 มิติ (WebGL) อยู่ เปิด "Use graphics acceleration" ในตั้งค่า Chrome แล้วเปิดหน้านี้ใหม่</div>'; return; }
    var stg = $('wmStage'); if (G.cv.parentNode !== stg) stg.insertBefore(G.cv, stg.firstChild);
    G.parts.forEach(function (o) { G.gl.deleteBuffer(o.g.b); }); G.parts = []; G.codes = [''];
    var add = function (m, ids) { for (var i = 0; i < m.a.length; i += 9) { m.a[i] -= ext.w / 2; m.a[i + 1] -= ext.d / 2; } G.parts.push({ g: buf(m), ids: ids, floor: !ids }); };
    var fl = new Mesh(), fx = -80, fy = -80, fw = ext.w + 160, fd = ext.d + 160, F = [30, 39, 56], FL = [44, 56, 78];
    fl.poly([[fx, fy, -1], [fx + fw, fy, -1], [fx + fw, fy + fd, -1], [fx, fy + fd, -1]], F, 0);
    for (var gx = 0; gx <= fw; gx += 60) fl.poly([[fx + gx, fy, -.4], [fx + gx + 1, fy, -.4], [fx + gx + 1, fy + fd, -.4], [fx + gx, fy + fd, -.4]], FL, 0);
    for (var gy = 0; gy <= fd; gy += 60) fl.poly([[fx, fy + gy, -.4], [fx + fw, fy + gy, -.4], [fx + fw, fy + gy + 1, -.4], [fx, fy + gy + 1, -.4]], FL, 0);
    add(fl, null);
    var lb = '';
    groups.forEach(function (g) {
      add(frameMesh(g, g.y), g.map(function (r) { return r.id; }));
      g.forEach(function (r) {
        var q = S.rpos[r.id], fc = q[2], W = r.slots * CW; add(rackMesh(r, q[1], fc, g.length > 1), [r.id]);
        for (var lv = 1; lv <= r.levels; lv++) lb += '<div class="wm-lbl lv" data-r="' + r.id + '" data-fc="' + (g.length > 1 ? fc : 0) + '" data-p="' + (fc > 0 ? -12 : W + 12) + ',' + (q[1] + (fc > 0 ? DEP - 6 : 6)) + ',' + (Z0 + (lv - 1) * LH + 12) + '">' + lv + '</div>';
        lb += '<div class="wm-lbl rk" data-r="' + r.id + '" data-rack="' + r.id + '" data-p="' + W * (g.length > 1 ? (fc > 0 ? .7 : .3) : .5) + ',' + (q[1] + DEP / 2) + ',' + (Z0 + (r.levels - 1) * LH + BH + 26) + '" title="กดเพื่อดูเฉพาะแล็คนี้">' + esc(r.name) + '</div>';
      });
    });
    world.innerHTML = lb;
    world._ext = ext; world._maxH = Math.max.apply(null, pageList.map(function (r) { return Z0 + (r.levels - 1) * LH + BH; }).concat([LH]));
    S.bd = tgtBox(); S.sh = shiftFor(); ghost(); fit(); showSel(); tip();
  }
  // ---------- พาไปที่กล่อง ----------
  function fullBox() { var w = $('wmWorld'); return [-w._ext.w / 2 - 22, w._ext.w / 2 + 22, -w._ext.d / 2 - 6, w._ext.d / 2 + 6, 0, w._maxH + 44]; }
  function tgtBox() {
    var w = $('wmWorld'); if (!S.tgt || !w || !w._ext) return null; var b = null;
    var list = S.tgt, wr = S.wide && rackById(S.tgt[0].split('-')[0]);
    if (wr) list = [wr.id + '-1-1', wr.id + '-' + wr.levels + '-' + wr.slots];
    list.forEach(function (c) {
      var m = c.match(TOKEN), p = m && S.rpos[m[1]]; if (!p) return;
      var x = p[0] + slotX(m[1], +m[3]) - w._ext.w / 2, y = p[1] - w._ext.d / 2, z = Z0 + (m[2] - 1) * LH;
      b = b ? [Math.min(b[0], x), Math.max(b[1], x + CW), Math.min(b[2], y), Math.max(b[3], y + DEP), Math.min(b[4], z), Math.max(b[5], z + LH)] : [x, x + CW, y, y + DEP, z, z + LH];
    });
    if (!b) return null;
    // เผื่อขอบให้เห็นกล่องข้างๆ จะได้รู้ว่าอยู่ตรงไหนของแล็ค
    var px = Math.max(45, (300 - (b[1] - b[0])) / 2), pz = Math.max(20, (170 - (b[5] - b[4])) / 2);
    return [b[0] - px, b[1] + px, b[2], b[3], b[4] - pz, b[5] + pz];
  }
  // เลื่อนผังให้พ้นกล่องข้อมูลที่อยู่ซ้าย (เฉพาะจอกว้างพอ)
  function shiftFor() { var st = $('wmStage'); return S.tgt && S.sel && st && st.clientWidth > 760 ? 170 : 0; }
  function front(id) { var p = S.rpos[id]; return p && p[2] < 0 ? 172 : -8; }
  function ghost() {
    var on = {}; (S.tgt || []).forEach(function (c) { on[c.split('-')[0]] = 1; });
    var off = function (ids) { return !!S.tgt && !ids.some(function (i) { return on[i]; }); };
    G.parts.forEach(function (o) { o.off = !!o.ids && off(o.ids); });
    Array.prototype.forEach.call(document.querySelectorAll('#wmWorld .wm-lbl'), function (e) { e.classList.toggle('off', off([e.getAttribute('data-r')])); });
    var b = $('wmAll'); if (b) b.style.display = S.tgt ? '' : 'none';
  }
  var flyId = 0;
  function fly(rot, tilt) {
    var id = ++flyId, from = S.bd || fullBox(), to = tgtBox() || fullBox(), r0 = S.rot, t0 = S.tilt, z0 = S.zoom, p0 = S.px, q0 = S.py, h0 = S.sh, h1 = shiftFor(), dr = ((rot - r0 + 540) % 360) - 180, t1 = null;
    ghost();
    var end = function () { S.bd = S.tgt ? to : null; S.rot = rot; S.tilt = tilt; S.zoom = 1; S.px = S.py = 0; S.sh = h1; G.slow = 0; G.q = 1; fit(); showSel(); tip(); var z = document.querySelectorAll('#warehouseMap .wm-ctl input[type=range]')[2]; if (z) z.value = 100; };
    if (window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches) { end(); return; }
    var step = function (now) {
      if (id !== flyId) return; if (t1 === null) t1 = now;
      var k = Math.min(1, (now - t1) / 450), e = 1 - Math.pow(1 - k, 3);
      if (k >= 1) { end(); return; }
      S.bd = from.map(function (v, i) { return v + (to[i] - v) * e; }); S.rot = r0 + dr * e; S.tilt = t0 + (tilt - t0) * e; S.zoom = z0 + (1 - z0) * e; S.sh = h0 + (h1 - h0) * e; S.px = p0 * (1 - e); S.py = q0 * (1 - e); moving(); fit();
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  // เปลี่ยนเป้าหมาย: slots = รายการรหัสช่อง, sel = ช่องที่เลือก (ว่าง = ไม่เลือก)
  function goTo(slots, sel) {
    S.tgt = slots && slots.length ? slots : null; S.wide = false; S.sel = sel || '';
    var need = S.tgt ? S.tgt[0].split('-')[0] : '';
    if (need && !S.rpos[need]) {
      S.focus = ''; S.zone = 'all'; S.page = 0; var l = visibleRacks().map(function (r) { return r.id; });
      if (l.indexOf(need) < 0) { S.q = ''; l = visibleRacks().map(function (r) { return r.id; }); }
      S.page = Math.max(0, Math.floor(l.indexOf(need) / PER_PAGE)); S.bd = null; render();
    } else { var keep = S.bd, ks = S.sh; drawWorld(); side(); S.bd = keep || fullBox(); S.sh = ks; fit(); }
    var st = $('wmStage'); if (st && S.tgt) { var q = st.getBoundingClientRect(); if (q.top < 0 || q.bottom > window.innerHeight) st.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    if (S.tgt) fly(front(S.tgt[0].split('-')[0]), 72); else fly(-24, 56);
  }
  function slotsOf(it, real) { return S.sim && !real ? (S.sim.assign[it.code] || []) : tokens(it.location).map(function (t) { return t.toUpperCase(); }).filter(function (t) { var m = t.match(TOKEN), r = m && rackById(m[1]); return r && +m[2] >= 1 && +m[2] <= r.levels && +m[3] >= 1 && +m[3] <= r.slots; }); }
  window.wmGo = function (el) {
    var it = findItem(el.getAttribute('data-go')); if (!it) return; var l = slotsOf(it);
    if (!l.length) { alertBox('"' + esc(it.name) + '" ยังไม่มีตำแหน่งในผัง', 'info'); return; }
    alertBox('');
    if (S.sim) S.sim.hi = S.sim.slotBlock[l[0]];
    var rk = l[0].split('-')[0]; S.it = it.code; S.itTop = true; goTo(l.filter(function (c) { return c.split('-')[0] === rk; }), l[0]); var tp = $('wmTip'); if (tp) tp.scrollTop = 0;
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
      var k = Math.min((sw - 2 * S.sh) * 0.95 / (x9 - x0), sh * 0.94 / (y9 - y0));
      sc *= k; tx = (tx - (x0 + x9) / 2 + S.sh) * k; ty = (ty - (y0 + y9) / 2) * k;
    }
    sc *= S.zoom; tx = (tx - S.sh) * S.zoom + S.sh; ty *= S.zoom;
    // เลื่อนภาพ (จากซูมเข้าหาเมาส์/ลากขวา) ไม่ให้หลุดขอบ
    var lx = Math.max(0, S.zoom - 1) * sw / 2, ly = Math.max(0, S.zoom - 1) * sh / 2; S.px = Math.max(-lx, Math.min(lx, S.px)); S.py = Math.max(-ly, Math.min(ly, S.py)); tx += S.px; ty += S.py;
    G.v = { r: r, t: t, sc: sc, tx: tx, ty: ty, R: Math.sqrt(Math.pow(w._ext.w / 2 + 90, 2) + Math.pow(w._ext.d / 2 + 90, 2) + Math.pow(w._maxH + 60, 2)) };
    paint();
    var ls = w.querySelectorAll('.wm-lbl'), fcv = Math.cos(r) >= 0 ? 1 : -1;
    for (var i = 0; i < ls.length; i++) {
      var q = ls[i].getAttribute('data-p').split(','), pt = proj(+q[0], +q[1], +q[2]), fc = +ls[i].getAttribute('data-fc') || 0;
      ls[i].style.transform = 'translate(' + pt[0].toFixed(1) + 'px,' + pt[1].toFixed(1) + 'px) translate(-50%,-50%)';
      ls[i].style.display = fc && fc !== fcv ? 'none' : '';   // เลขชั้นของด้านที่หันหลังให้ ไม่ต้องโชว์
    }
    var rg = document.querySelectorAll('#warehouseMap .wm-ctl input[type=range]'); if (rg.length > 2) { rg[0].value = S.rot; rg[1].value = S.tilt; rg[2].value = Math.round(S.zoom * 100); }
  }
  window.wmView = function (k, v) { v = Number(v); if (k === 'zoom') S.zoom = v / 100; else S[k] = v; fit(); };
  window.wmTurn = function (d) { S.rot = ((S.rot + d + 180) % 360 + 360) % 360 - 180; var r = document.querySelector('#warehouseMap .wm-ctl input[type=range]'); if (r) r.value = S.rot; fit(); };
  window.wmReset = function () { flyId++; S.px = S.py = 0; S.tgt = null; S.rot = -24; S.tilt = 56; S.zoom = 1; if (S.sim) S.sim.hi = null; render(); };
  function bindDrag() {
    var st = $('wmStage'); if (!st) return;
    // กรอบเปลี่ยนขนาด (ย่อ/ขยายหน้าต่าง, Ctrl -/+, พับเมนู) → ปรับผังให้พอดีเอง
    if (S.ro) S.ro.disconnect();
    if (window.ResizeObserver) { S.ro = new ResizeObserver(function () { if (st.clientWidth) { fit(); tip(); } }); S.ro.observe(st); } else window.onresize = function () { fit(); };
    var down = null, moved = false, raf = 0;
    st.addEventListener('wheel', function (e) {
      if (e.ctrlKey) return;   // Ctrl+ลูกกลิ้ง = ซูมหน้าเว็บของเบราว์เซอร์ตามปกติ
      var dy = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1), z = Math.max(.5, Math.min(6, S.zoom * Math.exp(-Math.max(-240, Math.min(240, dy)) * .0016)));
      if (Math.abs(z - S.zoom) < .001) return;   // สุดระยะแล้ว ปล่อยให้เลื่อนหน้าเว็บต่อได้
      e.preventDefault(); flyId++;
      // ให้จุดใต้เมาส์อยู่ที่เดิมหลังซูม
      var q = st.getBoundingClientRect(), k = z / S.zoom, cx = e.clientX - q.left - q.width / 2 - S.sh, cy = e.clientY - q.top - q.height / 2;
      S.px = cx + (S.px - cx) * k; S.py = cy + (S.py - cy) * k; S.zoom = z;
      if (!S.wr) S.wr = requestAnimationFrame(function () { S.wr = 0; moving(); fit(); });
      clearTimeout(S.wt); S.wt = setTimeout(rest, 180);
    }, { passive: false });
    st.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    // สองนิ้ว: ถ่าง/หุบเพื่อซูมเข้าหาจุดกลางนิ้ว และลากพร้อมกันเพื่อเลื่อน
    var pin = null, two = function (e) { var q = st.getBoundingClientRect(), a = e.touches[0], b = e.touches[1]; return { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), x: (a.clientX + b.clientX) / 2 - q.left - q.width / 2, y: (a.clientY + b.clientY) / 2 - q.top - q.height / 2 }; };
    st.addEventListener('touchstart', function (e) { if (e.touches.length === 2) { flyId++; down = null; moved = true; pin = two(e); e.preventDefault(); } }, { passive: false });
    st.addEventListener('touchmove', function (e) {
      if (!pin || e.touches.length !== 2) return; e.preventDefault(); down = null; moved = true;
      var n = two(e), z = Math.max(.5, Math.min(6, S.zoom * n.d / Math.max(1, pin.d))), k = z / S.zoom; S.px = n.x + (S.px - pin.x) * k; S.py = n.y + (S.py - pin.y) * k; S.zoom = z; pin = n;
      if (!raf) raf = requestAnimationFrame(function () { raf = 0; moving(); fit(); });
    }, { passive: false });
    st.addEventListener('touchend', function (e) { if (pin && e.touches.length < 2) { pin = null; rest(); setTimeout(function () { moved = false; }, 350); } });

    st.addEventListener('pointerdown', function (e) { if (pin || !e.isPrimary) return; flyId++; down = { x: e.clientX, y: e.clientY, rot: S.rot, tilt: S.tilt, pan: e.button === 2 || e.shiftKey, px: S.px, py: S.py }; moved = false; });
    window.addEventListener('pointermove', function (e) { if (!down) return; var dx = e.clientX - down.x, dy = e.clientY - down.y; if (Math.abs(dx) + Math.abs(dy) > 6) moved = true; if (!moved) return; if (down.pan) { S.px = down.px + dx; S.py = down.py + dy; if (!raf) raf = requestAnimationFrame(function () { raf = 0; moving(); fit(); }); return; } var r = down.rot + dx * 0.9; r = ((r + 180) % 360 + 360) % 360 - 180; S.rot = r; S.tilt = Math.max(15, Math.min(85, down.tilt - dy * 0.3)); if (!raf) raf = requestAnimationFrame(function () { raf = 0; moving(); fit(); }); });
    window.addEventListener('pointerup', function () { if (down) rest(); down = null; setTimeout(function () { moved = false; }, 0); });
    st.addEventListener('click', function (e) {
      if (moved) return;
      var r = e.target.closest && e.target.closest('[data-rack]'); if (r) { wmFocus(r.getAttribute('data-rack')); return; }
      var code = pickAt(e.clientX, e.clientY); if (code) wmSlot(code);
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
    S.it = ''; S.sel = code;
    // หันไปหน้าแล็คของกล่องที่เลือก (ถ้าซูมดูแล็คนี้อยู่แล้ว คงระยะเดิม)
    var id = code.split('-')[0]; if (!S.tgt || S.tgt.some(function (c) { return c.split('-')[0] !== id; })) { S.tgt = [code]; S.wide = true; }
    // หันหน้าตรงอยู่แล้วในแล็คเดิม: ไม่ขยับ คงระยะที่ซูมไว้
    var here = S.tgt[0] !== code && S.sh === shiftFor() && Math.abs(S.rot - front(id)) < 4 && Math.abs(S.tilt - 72) < 4;
    showSel(); tip(); side(); if (!here) fly(front(id), 72);
  };
  function side() {
    var el = $('wmSide'); if (!el) return;
    if (S.sim) { simSide(el); return; }
    if (!S.sel) {
      var placed = {}, total = allItems().length; Object.keys(O()).forEach(function (k) { O()[k].forEach(function (it) { placed[it.code] = 1; }); });
      var nPlaced = Object.keys(placed).length, slotsAll = slotOrder().length, occN = Object.keys(O()).length;
      el.innerHTML = '<div class="wm-card"><h6 class="fw-bold mb-2">สรุปผังคลัง</h6><div class="wm-stat"><b>' + S.racks.length + '</b><span>แล็ค</span></div><div class="wm-stat"><b>' + slotsAll + '</b><span>กล่องทั้งหมด</span></div><div class="wm-stat"><b>' + occN + '</b><span>ช่องที่มีของ</span></div>' +
        '<div class="small text-muted mt-2">วางตำแหน่งแล้ว ' + nPlaced + ' จาก ' + total + ' รายการ' + (S.legacy ? '<br>ตำแหน่งแบบข้อความเดิมที่ยังไม่อยู่ในผัง: ' + S.legacy + ' รายการ' : '') + '</div>' +
        hitList() +
        '<hr><h6 class="fw-bold mb-2">วางสินค้าเข้าช่อง</h6>' + pickBox() + '</div>' +
        '<div class="wm-legend"><span><i class="lg ok"></i>มีของ</span><span><i class="lg low"></i>ใกล้หมด</span><span><i class="lg hit"></i>ผลค้นหา</span><span><i class="lg emp"></i>กล่องเปล่า</span></div>';
      bindPick(); return;
    }
    var arr = O()[S.sel] || [];
    el.innerHTML = '<div class="wm-card"><div class="d-flex justify-content-between align-items-start"><div><div class="text-muted small">ช่องที่เลือก</div><h5 class="fw-bold mb-0">' + esc(pretty(S.sel)) + '</h5><code>' + esc(S.sel) + '</code></div><button class="btn btn-sm btn-outline-secondary" onclick="wmClear()">✕</button></div>' +
      '<hr><div class="fw-bold small mb-1">สินค้าในช่องนี้ (' + arr.length + ')</div>' +
      (arr.length ? arr.map(function (it) { return '<div class="wm-it"><div class="flex-grow-1"><div class="fw-semibold">' + esc(it.name) + '</div><div class="small text-muted">' + esc(it.code) + ' · คงเหลือ ' + esc(typeof formatNumber === 'function' ? formatNumber(it.stock) : it.stock) + ' ' + esc(it.unit || '') + (tokens(it.location).length > 1 ? ' · อยู่หลายตำแหน่ง' : '') + '</div></div><button class="btn btn-sm btn-outline-danger" onclick="wmRemove(\'' + esc(it.code) + '\',\'' + S.sel + '\')">เอาออก</button></div>'; }).join('') : '<div class="text-muted small mb-2">ช่องว่าง</div>') +
      (noBox(S.sel) ? boxBtn(S.sel) : fillBtn(arr.length) + boxBtn(S.sel)) + '</div>';
  };
  window.wmClear = function () { S.it = ''; S.sel = ''; showSel(); tip(); side(); if (S.tgt) fly(S.rot, S.tilt); };
  window.wmJump = function (code) { goTo([code], code); };

  // ช่องค้นหาสินค้าเพื่อวาง
  function pickBox() {
    return '<input id="wmPickQ" class="form-control form-control-sm" placeholder="พิมพ์ชื่อ / รหัส / Part No. ของสินค้า" autocomplete="off"><div id="wmPickRes" class="wm-pickres"></div>' +
      '<div class="small text-muted mt-1">เลือกสินค้า แล้วคลิกช่องในผังเพื่อวาง</div>';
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
  // ใส่/เอาออกทีละช่อง: เซิร์ฟเวอร์แก้เฉพาะตำแหน่ง ไม่เขียนทับชื่อ ราคา หรือยอด
  function slotSave(slot, add, remove) {
    return call('webSlotItemsSave', [{ slot: slot, add: add, remove: remove }]).then(function (r) {
      var l = (r && r.locations) || {}; Object.keys(l).forEach(function (c) { var it = findItem(c); if (it) it.location = l[c]; });
      if (!r || !r.success) { index(); throw new Error((r && r.error) || 'บันทึกไม่สำเร็จ'); }
    });
  }
  function place(it, code) {
    var cur = tokens(it.location), up = code.toUpperCase();
    var exists = cur.some(function (t) { return t.toUpperCase() === up; });
    if (exists) { alertBox('สินค้านี้อยู่ในช่องนี้แล้ว', 'info'); return; }
    if (noBox(up)) { alertBox('ช่องนี้ลบกล่องออกแล้ว กด "ใส่กล่องกลับ" ก่อน', 'warning'); return; }
    if (S.caps[up] && (S.occ[up] || []).length >= S.caps[up]) { alertBox('กล่องนี้เต็มแล้ว (ตั้งไว้ ' + S.caps[up] + ' รายการ) เลือกช่องอื่น หรือเพิ่มจำนวนที่ใส่ได้ก่อน', 'warning'); return; }
    // ถ้ามีตำแหน่งในผังอื่นอยู่แล้ว ถามว่าจะย้ายหรือเพิ่ม
    var inGrid = cur.filter(function (t) { return TOKEN.test(t.toUpperCase()); });
    var go = function (replace) {
      slotSave(up, [{ code: it.code, keep: !replace }], []).then(function () { S.sel = up; index(); drawWorld(); side(); tip(); alertBox('วาง "' + esc(it.name) + '" ที่ ' + esc(pretty(up)) + ' แล้ว', 'success'); }).catch(function (e) { alertBox(esc(e.message || e), 'danger'); });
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
    slotSave(slot, [], [it.code]).then(function () { index(); drawWorld(); side(); tip(); alertBox('เอา "' + esc(it.name) + '" ออกจากช่องแล้ว', 'success'); }).catch(function (e) { alertBox(esc(e.message || e), 'danger'); });
  };


  // ---------- ฟอร์ม "กล่องนี้ใส่อะไรบ้าง" ----------
  function gridOf(it) { return tokens(it.location).map(function (t) { return t.toUpperCase(); }).filter(function (t) { var m = t.match(TOKEN); return m && rackById(m[1]); }); }
  function findText(v) {
    var w = v.trim().toLowerCase().split(/\s+/).filter(Boolean); if (!w.length) return [];
    var full = v.trim().toLowerCase(), rank = function (it) { var c = String(it.code).toLowerCase(), p = String(it.partNo || '').toLowerCase(); return c === full || p === full ? 0 : c.indexOf(full) === 0 ? 1 : 2; };
    return allItems().filter(function (it) { var t = (it.code + ' ' + it.name + ' ' + (it.partNo || '')).toLowerCase(); return w.every(function (x) { return t.indexOf(x) !== -1; }); })
      .sort(function (a, b) { return rank(a) - rank(b) || natCmp(a, b); });
  }
  // ---------- สแกนต่อเนื่อง: ใช้กล้องของหน้าสแกนเดิม (scannerPanel) ----------
  // QR ของเราเก็บรหัสสินค้า / ป้ายโรงงานมีเลข Part No. ยาว ใช้ได้ถ้าตรงกับสินค้าเดียว
  function scanFind(raw) {
    var v = String(raw).trim().toLowerCase(), all = allItems(), l = all.filter(function (it) { return String(it.code).toLowerCase() === v; });
    if (!l.length) l = all.filter(function (it) { return v && String(it.partNo || '').toLowerCase() === v; });
    if (!l.length) { var n = v.match(/\d{10,}/g) || []; l = all.filter(function (it) { var t = ' ' + it.name + ' ' + (it.partNo || '') + ' '; return n.some(function (x) { return new RegExp('\\D' + x + '\\D').test(t); }); }); }
    return l;
  }
  function scanMsg(t, ok) {
    var m = $('wmScanMsg'); if (!m) return; m.textContent = t; m.className = ok === true ? 'ok' : ok === false ? 'no' : '';
    if (ok != null && navigator.vibrate) try { navigator.vibrate(ok ? 80 : [60, 60, 60]); } catch (e) {}
  }
  function scanOpen(add, count, done) {
    var pn = $('scannerPanel'); if (!pn) return; var last = '', at = 0;
    var bar = document.createElement('div'); bar.id = 'wmScanBar'; bar.innerHTML = '<div id="wmScanMsg" role="status" aria-live="polite">ส่อง QR ที่ถุง ใส่ได้ต่อเนื่องหลายรายการ</div><button type="button">เสร็จ (' + count() + ')</button>';
    var btn = bar.querySelector('button'); btn.onclick = function () { closeScannerPanel(); }; pn.appendChild(bar); pn.classList.add('wm-scan');
    var again = function () { if (window._spHook === hook && _spStream) setTimeout(function () { if (window._spHook === hook && _spStream) _spStartLoop($('spVideoEl')); }, 350); };
    var hook = {
      found: function (raw) {
        raw = String(raw || '').trim(); var same = raw && raw === last && Date.now() - at < 2500; at = Date.now(); last = raw;
        if (!same) {
          var l = raw ? scanFind(raw) : [], it = l.length === 1 ? l[0] : null;
          if (!raw) scanMsg('อ่าน QR ในรูปไม่ได้ ถ่ายใหม่ให้ชัดขึ้น', false);
          else if (l.length > 1) scanMsg('ป้ายนี้ตรงกับ ' + l.length + ' รายการ ใช้ QR ของคลังแทน', false);
          else if (!it) scanMsg('ไม่พบ "' + raw.slice(0, 40) + '" ในระบบ', false);
          else { var r = add(String(it.code)); scanMsg((r.ok ? '✓ ' : '') + it.name + (r.note ? ' · ' + r.note : ''), r.ok); }
          btn.textContent = 'เสร็จ (' + count() + ')'; $('spManualInp').value = ''; $('spNcInp').value = '';
        }
        again();
      },
      close: function () { bar.remove(); pn.classList.remove('wm-scan'); done(); }
    };
    window._spHook = hook; openQRScanner();
  }
  window.wmFill = function () {
    var slot = S.sel; if (!slot) return;
    var had = (S.occ[slot] || []).map(function (it) { return String(it.code); }), list = had.map(function (c) { return { code: c, keep: true, old: true }; }), cap = S.caps[slot] || 0;
    var at = function (c) { for (var i = 0; i < list.length; i++) if (list[i].code === c) return i; return -1; };
    var diff = function () { return { add: list.filter(function (x) { return !x.old; }).map(function (x) { return { code: x.code, keep: x.keep }; }), remove: had.filter(function (c) { return at(c) < 0; }) }; };
    var info = function (it) { return '<span class="tx"><b>' + esc(it.name) + '</b><span>' + esc(it.code) + (it.partNo ? ' · ' + esc(it.partNo) : '') + ' · คงเหลือ ' + esc(it.stock) + ' ' + esc(it.unit || '') + '</span>'; };
    var drawList = function () {
      var full = cap && list.length > cap;
      $('wmFN').innerHTML = 'ในกล่องนี้ ' + list.length + (cap ? ' จาก ' + cap : '') + ' รายการ' + (full ? ' <em>เกินที่ตั้งไว้</em>' : '');
      $('wmFL').innerHTML = list.map(function (x) {
        var it = findItem(x.code); if (!it) return ''; var else_ = gridOf(it).filter(function (c) { return c !== slot; });
        return '<div class="wmf-row">' + thumb(it) + info(it) + (!x.old && else_.length ? '<label class="wmf-mv">ตอนนี้อยู่ ' + esc(else_.map(pretty).join(', ')) + '<select data-k="' + esc(x.code) + '"><option value="">ย้ายมากล่องนี้</option><option value="1"' + (x.keep ? ' selected' : '') + '>อยู่ทั้งสองที่</option></select></label>' : '') + '</span><button type="button" class="wmf-x" data-x="' + esc(x.code) + '" aria-label="เอา ' + esc(it.name) + ' ออก">เอาออก</button></div>';
      }).join('') || '<div class="wmf-empty">ยังไม่มีรายการ ค้นหาหรือสแกนด้านบนเพื่อใส่</div>';
      var d = diff(); Swal.getConfirmButton().disabled = !(d.add.length + d.remove.length); Swal.resetValidationMessage();
    };
    var drawRes = function () {
      var v = $('wmFQ').value, l = findText(v);
      $('wmFR').innerHTML = !v.trim() ? '' : l.length ? l.slice(0, 30).map(function (it) {
        var on = at(String(it.code)) >= 0, g = gridOf(it).filter(function (c) { return c !== slot; });
        return '<button type="button" class="wmf-row' + (on ? ' on' : '') + '" aria-pressed="' + on + '" data-c="' + esc(it.code) + '">' + thumb(it) + info(it) + (g.length ? '<span>อยู่ที่ ' + esc(g.map(pretty).join(', ')) + '</span>' : '') + '</span><span class="wmf-add">' + (on ? '✓ ใส่แล้ว' : '+ ใส่') + '</span></button>';
      }).join('') + (l.length > 30 ? '<div class="wmf-empty">เจอ ' + l.length + ' รายการ แสดง 30 รายการแรก พิมพ์เพิ่มเพื่อให้แคบลง</div>' : '') : '<div class="wmf-empty">ไม่พบ "' + esc(v.trim()) + '" ถ้าเป็นของใหม่ ให้เพิ่มรายการเข้าระบบก่อน</div>';
    };
    var toggle = function (c) { var i = at(c); if (i >= 0) list.splice(i, 1); else { var old = had.indexOf(c) >= 0; list.push({ code: c, keep: old, old: old }); } drawList(); drawRes(); };
    Swal.fire({
      title: 'ใส่รายการในกล่อง', showCancelButton: true, confirmButtonText: 'บันทึก', cancelButtonText: 'ยกเลิก', showLoaderOnConfirm: true, allowOutsideClick: function () { return !Swal.isLoading() && !(diff().add.length + diff().remove.length); },
      html: '<div class="wmf"><div class="wmf-at">' + esc(pretty(slot)) + '</div>' + (S.sim ? '<div class="wmf-note">ตอนนี้อยู่ในโหมดจำลอง รายการด้านล่างคือของที่บันทึกไว้จริง เมื่อกดบันทึกจะกลับไปผังจริง</div>' : '') +
        '<div class="wmf-q"><input id="wmFQ" type="search" autocomplete="off" enterkeyhint="search" placeholder="ค้นหาชื่อ / รหัส / Part No." aria-label="ค้นหารายการที่จะใส่"><button type="button" id="wmFS"><i class="fas fa-qrcode" aria-hidden="true"></i> สแกน</button></div><div id="wmFR" class="wmf-res"></div><div id="wmFN" class="wmf-h" aria-live="polite"></div><div id="wmFL"></div></div>',
      didOpen: function () {
        var q = $('wmFQ'); drawList(); q.oninput = drawRes;
        // Enter (หรือเครื่องยิงบาร์โค้ด): ตรงรหัสพอดีหรือเจอรายการเดียว ให้ใส่เลย
        q.onkeydown = function (e) { if (e.key !== 'Enter') return; e.preventDefault(); e.stopPropagation(); var v = q.value.trim().toLowerCase(), l = findText(v), ex = l.filter(function (it) { return String(it.code).toLowerCase() === v || String(it.partNo || '').toLowerCase() === v; }), p = ex.length === 1 ? ex[0] : l.length === 1 ? l[0] : null; if (p) { if (at(String(p.code)) < 0) toggle(String(p.code)); q.value = ''; drawRes(); } };
        $('wmFR').onclick = function (e) { var b = e.target.closest('[data-c]'); if (b) toggle(b.getAttribute('data-c')); };
        $('wmFL').onclick = function (e) { var b = e.target.closest('[data-x]'); if (b) toggle(b.getAttribute('data-x')); };
        $('wmFL').onchange = function (e) { var i = at(e.target.getAttribute('data-k')); if (i >= 0) list[i].keep = !!e.target.value; };
        $('wmFS').onclick = function () {
          q.blur();
          scanOpen(function (c) {
            if (at(c) >= 0) return { ok: true, note: 'อยู่ในกล่องนี้แล้ว' };
            if (cap && list.length >= cap) return { ok: false, note: 'กล่องเต็ม ใส่ได้ ' + cap + ' รายการ' };
            var g = gridOf(findItem(c)).filter(function (x) { return x !== slot; }); toggle(c); return { ok: true, note: g.length ? 'ย้ายมาจาก ' + g.map(pretty).join(', ') : '' };
          }, function () { return list.length; }, function () { if ($('wmFL')) { q.value = ''; drawRes(); } });
        };
        // มือถือไม่เปิดคีย์บอร์ดเอง จะได้กดสแกนได้ทันที
        if (!window.matchMedia('(pointer:coarse)').matches) setTimeout(function () { if ($('wmFQ')) $('wmFQ').focus(); }, 60);
      },
      preConfirm: function () {
        var d = diff();
        if (cap && list.length > cap && list.length > had.length) { Swal.showValidationMessage('กล่องนี้ตั้งไว้ใส่ได้ ' + cap + ' รายการ เอาออกก่อน หรือเพิ่มจำนวนที่ใส่ได้'); return false; }
        return slotSave(slot, d.add, d.remove).then(function () { return true; }).catch(function (e) { Swal.showValidationMessage(esc(e.message || e)); return false; });
      }
    }).then(function (x) {
      if (!x || !x.isConfirmed) return;
      var wasSim = !!S.sim; S.sim = null; S.it = ''; S.sel = slot; index();
      if (wasSim) goTo([slot], slot); else { drawWorld(); side(); tip(); }
      alertBox('บันทึก ' + esc(pretty(slot)) + ' แล้ว มี ' + (S.occ[slot] || []).length + ' รายการ', 'success');
    });
  };

  // ---------- จำลองจัดเรียงตามหมวดหมู่ (ยังไม่บันทึกจริง) ----------
  var PAL = ['#5fb4f5', '#f59e0b', '#34d399', '#f472b6', '#a78bfa', '#fb7185', '#22d3ee', '#a3e635', '#fb923c', '#60a5fa', '#e879f9', '#2dd4bf', '#facc15', '#94a3b8', '#c084fc', '#4ade80', '#f87171', '#38bdf8'];
  function slotOrder() {
    var l = []; S.racks.slice().sort(function (a, b) { return (a.sort - b.sort) || (a.id < b.id ? -1 : 1); }).forEach(function (r) {
      for (var lv = 1; lv <= r.levels; lv++) for (var sl = 1; sl <= r.slots; sl++) if (!noBox(r.id + '-' + lv + '-' + sl)) l.push(r.id + '-' + lv + '-' + sl);
    });
    return l;
  }
  function natCmp(a, b) { return String(a.code).localeCompare(String(b.code), 'en', { numeric: true }); }
  function simBuild(k, order) {
    var all = slotOrder(), fixed = {}, items = allItems(), byCat = {}, taken = {};
    // กล่องที่ใส่ของไว้จริงแล้วคงไว้ จัดเฉพาะรายการที่ยังไม่มีที่ ลงกล่องที่ว่าง
    if (S.keep !== false) items.forEach(function (it) { var l = slotsOf(it, true); if (l.length) { fixed[it.code] = l; l.forEach(function (c) { (taken[c] = taken[c] || []).push(it); }); } });
    var slots = all.filter(function (c) { return !taken[c]; }), nf = Object.keys(fixed).length, nt = Object.keys(taken).length;
    items.forEach(function (it) { if (fixed[it.code]) return; var c = String(it.category || '(ไม่มีหมวด)').trim() || '(ไม่มีหมวด)'; (byCat[c] = byCat[c] || []).push(it); });
    var cats = Object.keys(byCat); cats.sort(function (a, b) { return order === 'name' ? a.localeCompare(b, 'th') : (byCat[b].length - byCat[a].length); });
    var sim = { k: k, order: order, blocks: [], occ: {}, slotBlock: {}, assign: {}, over: [], hi: null, total: items.length - nf, slotsAll: all.length, fixed: fixed, nf: nf, nt: nt }, ptr = 0;
    Object.keys(taken).forEach(function (c) { sim.occ[c] = taken[c]; }); Object.keys(fixed).forEach(function (c) { sim.assign[c] = fixed[c]; });
    cats.forEach(function (c, i) {
      var list = byCat[c].sort(natCmp), from = ptr, bi = sim.blocks.length;
      var blk = { cat: c, color: PAL[i % PAL.length], n: list.length, from: slots[from] || null, to: null, slots: 0 }, cnt = 0;
      // ใส่ทีละรายการ กล่องเต็ม (ตามค่าของกล่องนั้น หรือค่าปกติ k) แล้วขึ้นกล่องถัดไป
      list.forEach(function (it) {
        if (cnt >= (S.caps[slots[ptr]] || k)) { ptr++; cnt = 0; }
        cnt++; var code = slots[ptr]; if (!code) { sim.over.push(it); return; }
        (sim.occ[code] = sim.occ[code] || []).push(it); sim.slotBlock[code] = bi; sim.assign[it.code] = [code]; blk.to = code; blk.slots = ptr - from + 1;
      });
      ptr++;
      sim.blocks.push(blk);
    });
    sim.need = ptr + nt;
    sim.used = Math.min(ptr, slots.length) + nt;
    return sim;
  }
  function autoK() { var n = slotOrder().length || 1; for (var k = 1; k < 50; k++) if (simBuild(k, 'count').need <= n * 0.9) return k; return 50; }
  window.wmSimOpen = function () {
    S.edit = false;
    if (!S.racks.length) { alertBox('ยังไม่มีแล็คในผัง — สร้างแล็คก่อนจึงจะจำลองได้', 'warning'); return; }
    S.tgt = null; S.sel = ''; S.focus = ''; S.zone = 'all'; S.q = ''; S.sim = simBuild(autoK(), 'count'); render();
  };
  window.wmSimSet = function (k, order) { S.tgt = null; var kk = Math.max(1, Math.min(50, Number(k) || 1)); S.sim = simBuild(kk, order || S.sim.order); S.sel = ''; drawWorld(); side(); };
  window.wmSimKeep = function (v) { S.keep = !!v; wmSimSet(S.sim.k); };
  window.wmSimHi = function (i) {
    var sm = S.sim; if (sm.hi === i) { wmShowAll(); return; }
    sm.hi = i; goTo(Object.keys(sm.slotBlock).filter(function (c) { return sm.slotBlock[c] === i; }), '');
  };
  window.wmSimCancel = function () { S.tgt = null; S.sim = null; S.sel = ''; render(); };
  function slotLabel(code) { var m = code.match(TOKEN); if (!m) return code; var r = rackById(m[1]); return (r ? r.name : m[1]) + ' ชั้น ' + m[2] + ' ช่อง ' + m[3]; }
  function simSide(el) {
    var sm = S.sim, fmt = function (n) { return Number(n).toLocaleString('en-US'); };
    var capN = slotOrder().filter(function (c) { return S.caps[c]; }).length, util = Math.round(sm.used * 100 / sm.slotsAll);
    var h = '<div class="wm-card wm-simcard"><div class="d-flex justify-content-between align-items-start"><h6 class="fw-bold mb-1"><i class="fas fa-flask me-1" style="color:#38bdf8"></i>โหมดจำลอง (ยังไม่บันทึกจริง)</h6></div>' +
      '<div class="small text-muted mb-2">จัดเรียงสินค้า ' + fmt(sm.total) + ' รายการ ตามหมวดหมู่ในระบบ เรียงต่อกันตามแล็ค → ชั้น → ช่อง</div>' +
      '<div class="d-flex gap-2 align-items-end flex-wrap mb-2"><label class="small fw-bold">ปกติกล่องละ (รายการ)<input type="number" min="1" max="50" value="' + sm.k + '" class="form-control form-control-sm" style="width:90px" onchange="wmSimSet(this.value)"></label>' +
      '<label class="small fw-bold">เรียงหมวด<select class="form-select form-select-sm" onchange="wmSimSet(' + sm.k + ',this.value)"><option value="count"' + (sm.order === 'count' ? ' selected' : '') + '>มากไปน้อย</option><option value="name"' + (sm.order === 'name' ? ' selected' : '') + '>ตามชื่อ ก-ฮ</option></select></label></div>' +
      (Object.keys(S.occ).length ? '<label class="wm-keep"><input type="checkbox"' + (S.keep === false ? '' : ' checked') + ' onchange="wmSimKeep(this.checked)"> ไม่ยุ่งกับกล่องที่ใส่ของไว้แล้ว' + (sm.nt ? ' (' + fmt(sm.nt) + ' กล่อง ' + fmt(sm.nf) + ' รายการ)' : '') + '</label>' : '') +
      '<div class="small mb-2">ใช้ช่อง <b>' + fmt(sm.used) + '</b> จาก ' + fmt(sm.slotsAll) + ' (' + util + '%)' + (capN ? ' · กล่องที่ตั้งจำนวนเอง ' + fmt(capN) : '') + (sm.over.length ? ' <span style="color:#f87171"><b>· ไม่พอที่วาง ' + sm.over.length + ' รายการ</b> ต้องใช้ ' + fmt(sm.need) + ' ช่อง เพิ่มรายการต่อกล่องหรือเพิ่มแล็ค</span>' : '') + '</div>' +
      hitList() + '<div class="small text-muted mt-2">กดหมวดเพื่อซูมไปดู แล้วกดชื่อสินค้าเพื่อไปที่กล่อง</div><div class="wm-blocks">' + sm.blocks.map(function (b, i) { return '<div class="wm-blk' + (sm.hi === i ? ' on' : '') + '" onclick="wmSimHi(' + i + ')"><i class="lg" style="background:' + b.color + '"></i><div class="flex-grow-1"><b>' + esc(b.cat) + '</b> <span class="text-muted">' + b.n + ' รายการ · ' + b.slots + ' ช่อง</span><div class="small text-muted">' + (b.from ? esc(slotLabel(b.from)) + ' → ' + esc(slotLabel(b.to || b.from)) : 'ไม่มีที่วาง') + '</div></div></div>' + (sm.hi === i ? '<div class="wm-items">' + allItems().filter(function (it) { return !sm.fixed[it.code] && (String(it.category || '').trim() || '(ไม่มีหมวด)') === b.cat; }).sort(natCmp).map(goRow).join('') + '</div>' : ''); }).join('') + '</div>' +
      '<div id="wmSimAsk"></div><div class="wm-simfoot d-flex gap-2 flex-wrap"><button class="btn btn-outline-secondary btn-sm" onclick="wmSimCancel()">ออกจากจำลอง</button><button class="btn btn-success btn-sm fw-bold" onclick="wmSimAskApply()">บันทึกจริง</button></div></div>';
    var top = Array.prototype.map.call(el.querySelectorAll('.wm-blocks,.wm-items'), function (e) { return [e.className, e.scrollTop]; });
    el.innerHTML = h;
    var ne = el.querySelectorAll('.wm-blocks,.wm-items'); if (ne.length === top.length) top.forEach(function (t, i) { ne[i].scrollTop = t[1]; });
    var bl = el.querySelector('.wm-blocks'), on = el.querySelector('.wm-blk.on'); if (bl && on && ne.length !== top.length) bl.scrollTop = on.offsetTop - bl.offsetTop;
  }
  function sameLoc(it, l) { return tokens(it.location).map(function (t) { return t.toUpperCase(); }).filter(function (t) { return TOKEN.test(t); }).join() === l.join(); }
  window.wmSimAskApply = function () {
    var sm = S.sim, n = Object.keys(sm.assign).filter(function (c) { var it = findItem(c); return it && !sameLoc(it, sm.assign[c]); }).length;
    if (!n) { alertBox('ทุกรายการอยู่ตามผังนี้อยู่แล้ว', 'info'); return; }
    Swal.fire({ icon: 'warning', title: 'บันทึกตำแหน่งจริง ' + n + ' รายการ?', html: 'สินค้าจะถูกระบุตำแหน่งตามผังจำลองนี้ ตำแหน่งในผังเดิมของรายการเหล่านั้นจะถูกแทนที่<br><br>ใช้เวลาประมาณ ' + Math.max(1, Math.ceil(n / 90)) + ' นาที อย่าปิดหน้านี้', showCancelButton: true, focusCancel: true, confirmButtonText: 'บันทึกจริง', cancelButtonText: 'ยกเลิก' })
      .then(function (x) { if (x && x.isConfirmed && S.sim === sm) wmSimApply(); });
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
    Swal.fire({ icon: 'warning', title: 'ลบแล็ค ' + id + '?', text: 'ลบได้เมื่อไม่มีสินค้าวางอยู่', showCancelButton: true, confirmButtonText: 'ลบแล็ค', cancelButtonText: 'ยกเลิก' }).then(function (a) { if (a.isConfirmed) delRack(id); });
  };
  function delRack(id) {
    call('webRackDelete', [id]).then(function (r) { if (!r || !r.success) { alertBox(esc((r && r.error) || 'ลบไม่สำเร็จ'), 'danger'); return; } alertBox('ลบแล็ค ' + esc(id) + ' แล้ว', 'success'); load(function () { index(); renderEdit(); }); }).catch(function (e) { alertBox(esc(e.message || e), 'danger'); });
  }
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
