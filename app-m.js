/* หน้าจอมือถือชุดใหม่ของ Dashboard (≤768px)
   วาดหน้าจอจาก allData ชุดเดียวกับจอคอม และทุกปุ่มเรียกฟังก์ชันเดิมของระบบ — ไม่มีการเรียกหลังบ้านใหม่ */
(function () {
  var mq = window.matchMedia('(max-width:768px)');
  var F = { q: '', cat: '', st: '', loc: '', n: 20, type: 'items' }, T = { q: '', act: '', a: '', b: '', n: 20, open: false }, D = { code: '' };
  function $(s, r) { return (r || document).querySelector(s); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function num(v) { return typeof formatNumber === 'function' ? formatNumber(v) : String(v); }
  function D0() { return typeof allData === 'object' && allData ? allData : {}; }
  function role() { return currentUserProfile.role; }
  function isAdmin() { return role() === 'admin'; }
  function canReceive() { return isAdmin() || role() === 'staff'; }
  function canExport() { var s = D0().settings || {}; return isAdmin() || (role() === 'staff' ? !!s.permExportStaff : !!s.permExportUser); }
  function ico(n) { return '<i class="fas ' + n + '" aria-hidden="true"></i>'; }
  function img(it, big) {
    var f = big ? getFullImgUrl : getProxyImgUrl, u = it.imageUrl ? f(it.imageUrl) : '';
    return u ? '<img src="' + esc(u) + '" alt="' + esc(it.name) + '" ' + (big ? '' : 'loading="lazy" decoding="async" ') + 'onerror="this.parentNode.classList.add(\'none\');this.remove()">' : '';
  }
  function find(code) { var d = D0(), h = function (x) { return String(x.code) === String(code); }; return (d.items || []).find(h) || (d.tools || []).find(h); }
  function isTool(it) { return (D0().tools || []).indexOf(it) >= 0; }
  function low(it) { return Number(it.stock) <= Number(it.min); }
  function empty(icon, t) { return '<div class="mx-empty">' + ico(icon) + '<div>' + t + '</div></div>'; }

  // ---------- ประวัติ ----------
  var ACT = ['รับเข้า', 'เบิก', 'new item', 'ซ่อมแซมแล้ว', 'แจ้งชำรุด', 'คืน'];
  function act(h) { return String(h.action || '').trim().toLowerCase(); }
  function isOut(a) { return a === 'เบิก' || a === 'แจ้งชำรุด'; }
  function actName(h) { var a = act(h); return a === 'new item' ? 'ของใหม่' : a === 'เบิก' ? 'เบิกออก' : h.action; }
  function who(h) { return String(h.user || 'ไม่ระบุ').replace(/\[.*?\]/g, '').replace(/ \((แจ้งชำรุด|ซ่อมแซมแล้ว)\)/, ''); }
  function qty(h) { return String(h.amount == null ? '' : h.amount).replace(/^[+\-−]\s*/, ''); }
  function key(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function day(h) { var d = parseThaiDate(h.time); return d ? key(d) : ''; }
  function logs() { return (D0().history || []).filter(function (h) { return ACT.indexOf(act(h)) >= 0; }); }
  function logRow(h, i) {
    var a = act(h), o = isOut(a);
    return '<button type="button" class="mx-log" data-do="log" data-i="' + i + '"><span class="tag ' + (o ? 'out' : 'in') + '">' + esc(actName(h)) + '</span><span class="tx"><b>' + esc(h.itemName) + '</b><small>' + esc(h.time) + ' · ' + esc(who(h)) + '</small></span><span class="q ' + (o ? 'out' : 'in') + '">' + (o ? '−' : '+') + esc(qty(h)) + '</span></button>';
  }

  // ---------- 1 หน้าหลัก ----------
  function chart() {
    var days = [], t = new Date(), i; for (i = 6; i >= 0; i--) { var d = new Date(t.getFullYear(), t.getMonth(), t.getDate() - i, 12); days.push({ k: key(d), l: d.getDate(), a: 0, b: 0 }); }
    var m = {}; days.forEach(function (d) { m[d.k] = d; }); logs().forEach(function (h) { var x = m[day(h)]; if (x) { if (isOut(act(h))) x.b++; else x.a++; } });
    var mx = Math.max.apply(null, days.map(function (d) { return Math.max(d.a, d.b); }).concat([4])); mx = Math.ceil(mx / 4) * 4;
    var X = function (i) { return 34 + i * 47; }, Y = function (v) { return 116 - v / mx * 100; }, s = '';
    [0, .5, 1].forEach(function (g) { s += '<line x1="30" x2="322" y1="' + Y(mx * g) + '" y2="' + Y(mx * g) + '" class="g"/><text x="24" y="' + (Y(mx * g) + 4) + '" text-anchor="end">' + mx * g + '</text>'; });
    [['a', 'in'], ['b', 'out']].forEach(function (c) { s += '<polyline class="' + c[1] + '" points="' + days.map(function (d, i) { return X(i) + ',' + Y(d[c[0]]); }).join(' ') + '"/>' + days.map(function (d, i) { return '<circle class="' + c[1] + '" cx="' + X(i) + '" cy="' + Y(d[c[0]]) + '" r="3.5"/>'; }).join(''); });
    days.forEach(function (d, i) { s += '<text x="' + X(i) + '" y="136" text-anchor="middle">' + d.l + '</text>'; });
    return '<svg viewBox="0 0 330 142" role="img" aria-label="จำนวนรายการรับเข้าและเบิกออก 7 วันล่าสุด">' + s + '</svg>';
  }
  function home() {
    var d = D0(), items = d.items || [], tools = d.tools || [], today = key(new Date()), tl = logs().filter(function (h) { return day(h) === today; });
    var val = 0; items.concat(tools).forEach(function (i) { val += (Number(i.stock) || 0) * (Number(i.price) || 0); });
    var bell = $('#navApprovalBellBadge'), ap = bell && !bell.classList.contains('d-none') ? parseInt(bell.textContent, 10) || 0 : 0, lo = items.filter(low).length;
    var tile = function (go, ic, c, t, n, u) { return '<button type="button" class="mx-tile" data-do="' + go + '"><span class="ic ' + c + '">' + ico(ic) + '</span><span class="t">' + t + '</span><span class="v"><b>' + num(n) + '</b> ' + u + '</span></button>'; };
    var out = tl.filter(function (h) { return isOut(act(h)); }).length;
    return (userCanSeePrice() ? '<div class="mx-hero"><span class="ic">' + ico('fa-boxes-stacked') + '</span><div><div>มูลค่าคลังรวม</div><b>฿' + val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '</b></div></div>' : '') +
      '<div class="mx-tiles">' + tile('items', 'fa-gear', 'blue', 'จำนวนอะไหล่', items.length, 'รายการ') + tile('today', 'fa-right-left', 'green', 'รับ ' + (tl.length - out) + ' / เบิก ' + out + ' วันนี้', tl.length, 'รายการ') +
      (isAdmin() ? tile('approve', 'fa-clock', 'gold', 'งานรออนุมัติ', ap, 'รายการ') : tile('go:borrowedItems', 'fa-hand-holding', 'gold', 'ค้างยืม', (d.activeBorrows || []).length, 'รายการ')) + tile('low', 'fa-triangle-exclamation', 'red', 'ของใกล้หมด', lo, 'รายการ') + '</div>' +
      '<section class="mx-card"><div class="mx-h"><h2>รับ-เบิก 7 วันล่าสุด</h2><span class="lg in">รับเข้า</span><span class="lg out">เบิกออก</span></div>' + chart() + '</section>' +
      '<section class="mx-card"><div class="mx-h"><h2>รายการล่าสุด</h2><button type="button" data-do="tx">ดูทั้งหมด ' + ico('fa-chevron-right') + '</button></div>' + (logs().slice(0, 4).map(function (h) { return logRow(h, D0().history.indexOf(h)); }).join('') || empty('fa-inbox', 'ยังไม่มีรายการ')) + '</section>' + more('ดูข้อมูลวิเคราะห์ทั้งหมด', 'ซ่อนข้อมูลวิเคราะห์');
  }
  function more(a, b) { return '<button type="button" class="mx-more" data-do="full" data-a="' + a + '" data-b="' + b + '">' + a + '</button>'; }

  // ---------- 2 รับ / เบิก ----------
  function tx() {
    var big = function (go, c, ic, t) { return '<button type="button" class="mx-big ' + c + '" data-do="' + go + '">' + ico(ic) + '<span>' + t + '</span></button>'; };
    return '<div class="mx-bigs">' + (canReceive() ? big('in', 'in', 'fa-box-open', 'รับเข้า') : '') + big('out', 'out', 'fa-arrow-right-from-bracket', 'เบิกออก') + (isAdmin() ? big('new', '', 'fa-file-circle-plus', 'ทะเบียนใหม่') : '') + (canReceive() ? big('file', '', 'fa-cloud-arrow-up', 'รับจากไฟล์') : '') + '</div>' +
      '<div class="mx-sr"><label class="mx-search">' + ico('fa-magnifying-glass') + '<input type="search" data-in="tq" placeholder="ชื่อ รหัส หรือผู้ทำ" value="' + esc(T.q) + '" aria-label="ค้นหารายการ"></label><button type="button" class="mx-chip' + (T.act || T.a || T.b ? ' on' : '') + '" data-do="filter" aria-expanded="' + T.open + '">' + ico('fa-filter') + ' ตัวกรอง</button></div>' +
      '<div class="mx-card mx-filter"' + (T.open ? '' : ' hidden') + '><label>ประเภท<select data-in="tact"><option value="">ทุกประเภท</option>' + [['รับเข้า', 'รับเข้า'], ['เบิก', 'เบิกออก'], ['คืน', 'คืน'], ['new item', 'ของใหม่'], ['ซ่อมแซมแล้ว', 'ซ่อมแซมแล้ว'], ['แจ้งชำรุด', 'แจ้งชำรุด']].map(function (o) { return '<option value="' + o[0] + '"' + (T.act === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label><div class="two"><label>ตั้งแต่<input type="date" data-in="ta" value="' + T.a + '"></label><label>ถึง<input type="date" data-in="tb" value="' + T.b + '"></label></div><div class="two"><button type="button" class="mx-btn" data-do="tclear">ล้างตัวกรอง</button>' + (canExport() ? '<button type="button" class="mx-btn" data-do="texport">' + ico('fa-file-excel') + ' Export</button>' : '') + '</div></div>' +
      '<div class="mx-h"><h2>รายการล่าสุด</h2><span class="n" data-n></span></div><div data-list></div>';
  }
  function txList() {
    var q = T.q.trim().toLowerCase(), l = logs().filter(function (h) {
      var a = act(h); if (T.act === 'รับเข้า' ? !(a === 'รับเข้า' || a === 'new item') : T.act && a !== T.act) return false;
      if (q && [h.code, h.itemName, h.user, h.remark].join(' ').toLowerCase().indexOf(q) < 0) return false;
      if (T.a || T.b) { var d = day(h); if (!d || (T.a && d < T.a) || (T.b && d > T.b)) return false; } return true;
    }), all = D0().history || [];
    return [l.length, '<div class="mx-card">' + (l.slice(0, T.n).map(function (h) { return logRow(h, all.indexOf(h)); }).join('') || empty('fa-magnifying-glass', 'ไม่พบรายการ ลองเปลี่ยนคำค้นหรือตัวกรอง')) + '</div>' + (l.length > T.n ? '<button type="button" class="mx-more" data-do="tmore">แสดงเพิ่ม (เหลืออีก ' + num(l.length - T.n) + ')</button>' : '')];
  }

  // ---------- 3 อะไหล่ / เครื่องมือ ----------
  function src() { return (F.type === 'tools' ? D0().tools : D0().items) || []; }
  function sel(k, v, opts) { return '<label class="mx-sel' + (v ? ' on' : '') + '"><select data-in="' + k + '">' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (v === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>' + ico('fa-chevron-down') + '</label>'; }
  function rack(it) { var m = String(it.location || '').trim().match(/^[^\s\-–,]+/); return m ? m[0] : ''; }
  function items() {
    var c = {}, r = {}; src().forEach(function (i) { var x = getItemCategory(i); if (x) c[x] = 1; var y = rack(i); if (y) r[y] = 1; });
    var ks = function (o) { return Object.keys(o).sort(function (a, b) { return a.localeCompare(b, 'th', { numeric: true }); }).map(function (x) { return [x, x]; }); };
    return '<label class="mx-search">' + ico('fa-magnifying-glass') + '<input type="search" data-in="q" placeholder="ค้นหาชื่อ รหัส หรือ Part No." value="' + esc(F.q) + '" aria-label="ค้นหา"></label>' +
      '<div class="mx-sels">' + sel('cat', F.cat, [['', 'ทุกหมวด']].concat(ks(c))) + sel('st', F.st, [['', 'คงเหลือ'], ['low', 'ใกล้หมด'], ['zero', 'หมดแล้ว'], ['has', 'มีของ']]) + sel('loc', F.loc, [['', 'ตำแหน่ง'], ['-', 'ยังไม่ระบุ']].concat(ks(r))) + '</div>' +
      '<div class="mx-h"><span class="n" data-n></span>' + (isAdmin() ? '<button type="button" data-do="' + (F.type === 'tools' ? 'newtool' : 'new') + '">' + ico('fa-plus') + ' เพิ่มใหม่</button>' : '') + (canExport() ? '<button type="button" data-do="iexport">' + ico('fa-file-excel') + ' Export</button>' : '') + '</div><div data-list></div>' + (isAdmin() ? more('เลือกหลายรายการ / ย้ายหมวด / รวมรายการซ้ำ', 'ปิดโหมดเลือกหลายรายการ') : '');
  }
  function itemCard(it) {
    var tool = isTool(it), c = esc(it.code), ad = isAdmin(), od = !tool && low(it) && typeof _orderListGet === 'function', on = od && !!_orderListGet()[it.code];
    var bt = function (go, cls, h, lb) { return '<button type="button" class="' + cls + '" data-do="' + go + '" data-c="' + c + '" aria-label="' + lb + '">' + h + '</button>'; };
    return '<article class="mx-item"><button type="button" class="pic" data-do="pic" data-c="' + c + '" aria-label="ดูรูป">' + (img(it) || '<span class="ph">' + ico('fa-camera') + (ad ? '<small>เพิ่มรูป</small>' : '') + '</span>') + '</button><div class="bd"><button type="button" class="nm" data-do="open" data-c="' + c + '"><b>' + esc(it.name) + '</b><small>รหัส: ' + c + '</small><span class="' + (low(it) ? 'lo' : 'ok') + '">' + (tool ? 'พร้อมใช้' : 'คงเหลือ') + ': <b>' + num(it.stock) + '</b> ' + esc(it.unit || '') + '<em> / ขั้นต่ำ ' + num(it.min || 0) + '</em></span><small>ตำแหน่ง: ' + esc(it.location || 'ยังไม่ระบุ') + '</small></button><div class="ac">' +
      (tool ? bt('dmg', 'mx-ib r', ico('fa-heart-crack'), 'แจ้งเสีย') + (ad ? bt('fix', 'mx-ib g', ico('fa-wrench'), 'ซ่อมแล้ว') : '') : ad ? bt('sub', 'mx-ib', ico('fa-minus'), 'ลดยอด') + bt('add', 'mx-ib', ico('fa-plus'), 'เพิ่มยอด') : '') +
      (od ? bt('order', 'mx-ib' + (on ? ' g' : ' y'), ico(on ? 'fa-check' : 'fa-cart-plus'), on ? 'อยู่ในรายการสั่งซื้อ' : 'เพิ่มในรายการสั่งซื้อ') : '') + bt('open', 'mx-gold', 'เพิ่มเติม', 'ดูรายละเอียด ' + esc(it.name)) + '</div></div></article>';
  }
  function itemList() {
    var q = F.q.trim().toLowerCase(), l = src().filter(function (i) {
      if (F.cat && getItemCategory(i) !== F.cat) return false; if (F.loc && (F.loc === '-' ? rack(i) : rack(i) !== F.loc)) return false; var s = Number(i.stock) || 0;
      if (F.st === 'low' ? !low(i) : F.st === 'zero' ? s > 0 : F.st === 'has' ? s <= 0 : false) return false;
      return !q || [i.code, i.name, i.partNo, getItemCategory(i), i.location].join(' ').toLowerCase().indexOf(q) >= 0;
    });
    return [l.length, (l.slice(0, F.n).map(itemCard).join('') || empty('fa-magnifying-glass', 'ไม่พบสินค้า ลองเปลี่ยนคำค้นหรือตัวกรอง')) + (l.length > F.n ? '<button type="button" class="mx-more" data-do="imore">แสดงเพิ่ม (เหลืออีก ' + num(l.length - F.n) + ')</button>' : '')];
  }

  // ---------- 4 รายละเอียด ----------
  function detail() {
    var it = find(D.code); if (!it) return empty('fa-box-open', 'ไม่พบสินค้านี้แล้ว'); var tool = isTool(it), u = esc(it.unit || ''), all = D0().history || [], h = logs().filter(function (x) { return String(x.code) === String(it.code); }).slice(0, 10);
    var rows = [['fa-barcode', 'Part No.', esc(it.partNo || '-')], ['fa-layer-group', 'หมวดหมู่', esc(getItemCategory(it) || '-')]]; if (userCanSeePrice()) rows.push(['fa-tag', 'ราคา', it.price ? Number(it.price).toLocaleString('en-US', { maximumFractionDigits: 2 }) + ' บาท' : '-']);
    rows.push(['fa-location-dot', 'ตำแหน่ง', esc(it.location || 'ยังไม่ระบุ')], ['fa-cubes', tool ? 'พร้อมใช้' : 'คงเหลือ', '<b class="' + (low(it) ? 'lo' : 'ok') + '">' + num(it.stock) + '</b> ' + u], ['fa-flag', 'ขั้นต่ำ', num(it.min || 0) + ' ' + u]);
    var b = function (go, cls, ic, t) { return '<button type="button" class="mx-btn ' + cls + '" data-do="' + go + '" data-c="' + esc(it.code) + '">' + ico(ic) + ' ' + t + '</button>'; };
    return '<button type="button" class="mx-photo" data-do="pic" data-c="' + esc(it.code) + '">' + (img(it, true) || '<span class="ph">' + ico('fa-camera') + '<small>' + (isAdmin() ? 'กดเพื่อเพิ่มรูป' : 'ยังไม่มีรูป') + '</small></span>') + '</button><h2 class="mx-name">' + esc(it.name) + '</h2><div class="mx-code">รหัส: ' + esc(it.code) + '</div>' +
      '<dl class="mx-dl">' + rows.map(function (r) { return '<div><dt>' + ico(r[0]) + r[1] + '</dt><dd>' + r[2] + '</dd></div>'; }).join('') + '</dl><div class="two">' + b('hist', 'gold', 'fa-clock-rotate-left', 'ประวัติ') + (isAdmin() ? b('edit', '', 'fa-pen', 'แก้ไข') : b('qr', '', 'fa-qrcode', 'QR Code')) + '</div>' +
      '<div class="two">' + (canReceive() ? b('din', 'in', 'fa-box-open', 'รับเข้า') : '') + b('dout', 'out', 'fa-arrow-right-from-bracket', 'เบิกออก') + '</div>' + (isAdmin() ? '<div class="two">' + b('qr', '', 'fa-qrcode', 'QR Code') + b('del', 'dan', 'fa-trash', 'ลบ') + '</div>' : '') +
      '<div class="mx-h"><h2>รายการล่าสุด</h2></div><div class="mx-line">' + (h.map(function (x) { var o = isOut(act(x)); return '<button type="button" class="' + (o ? 'out' : 'in') + '" data-do="log" data-i="' + all.indexOf(x) + '"><b>' + esc(actName(x)) + ' ' + esc(qty(x)) + ' ' + u + '</b><small>' + esc(x.time) + ' · ' + esc(who(x)) + (x.remark && x.remark !== '-' ? ' · ' + esc(x.remark) : '') + '</small></button>'; }).join('') || empty('fa-inbox', 'ยังไม่มีรายการในช่วงล่าสุด')) + '</div>';
  }

  // ---------- 8 เมนูทั้งหมด (เฉพาะที่มีจริงในระบบ) ----------
  function menu() {
    var A = isAdmin(), R = canReceive(), pr = $('#navPartReqBadge'), bell = $('#navApprovalBellBadge'), bd = function (e) { var v = e && !e.classList.contains('d-none') ? e.textContent.trim() : ''; return v && v !== '0' ? '<em>' + esc(v) + '</em>' : ''; };
    var G = [['ทำรายการ', [['home', 'หน้าหลัก', 'fa-house', 'gold', 1], ['in', 'รับเข้า', 'fa-box-open', 'green', R], ['out', 'เบิกออก', 'fa-arrow-right-from-bracket', 'red', 1], ['new', 'ทะเบียนใหม่', 'fa-file-circle-plus', 'gold', A], ['file', 'รับจากไฟล์', 'fa-cloud-arrow-up', 'blue', R], ['approve', 'รออนุมัติ', 'fa-clipboard-check', 'green', A, bd(bell)], ['staff', 'แอปพนักงาน', 'fa-mobile-screen', 'blue', 1]]],
      ['คลังสินค้า', [['items', 'อะไหล่', 'fa-gear', 'gold', 1], ['tools', 'เครื่องมือ', 'fa-toolbox', 'blue', 1], ['go:warehouseMap', 'ผังคลัง', 'fa-cubes', 'gold', A], ['go:borrowedItems', 'ยืม / คืน', 'fa-hand-holding', 'green', 1], ['go:stockTakeMgmt', 'นับสต็อก', 'fa-list-check', 'blue', 1], ['go:takenMarks', 'หยิบไปก่อน', 'fa-hand', 'red', A]]],
      ['เอกสาร', [['go:monthlyOrders', 'ใบสั่งซื้อ', 'fa-cart-shopping', 'gold', 1], ['parts', 'คำขออะไหล่', 'fa-screwdriver-wrench', 'red', A, bd(pr)], ['go:history', 'ประวัติ', 'fa-clock-rotate-left', 'blue', 1], ['go:receiptPrint', 'พิมพ์ใบเบิก', 'fa-print', 'green', 1], ['go:replacementSlip', 'ออกใบแทน', 'fa-clone', 'gold', A], ['go:qrManagement', 'QR Code', 'fa-qrcode', 'blue', 1], ['go:archiveMgmt', 'เอกสารเก่า', 'fa-box-archive', 'gold', A]]],
      ['อื่นๆ', [['go:notes', 'โน้ต', 'fa-note-sticky', 'gold', 1], ['go:aiCenter', 'AI วิเคราะห์', 'fa-robot', 'blue', 1], ['go:settings', 'ตั้งค่า', 'fa-sliders', 'gold', A], ['reload', 'โหลดข้อมูล', 'fa-rotate', 'green', 1], ['theme', 'สว่าง / มืด', 'fa-circle-half-stroke', 'blue', 1], ['flat', 'โหมดเรียบ', 'fa-table-columns', 'blue', 1], ['install', 'ติดตั้งแอป', 'fa-download', 'green', !($('#navInstallBtn') || document.body).classList.contains('d-none')], ['pin', 'เปลี่ยน PIN', 'fa-key', 'gold', 1], ['pass', 'รหัส Dashboard', 'fa-shield-halved', 'red', 1], ['logout', 'ออกจากระบบ', 'fa-power-off', 'red', 1]]]];
    return '<div class="mx-user">' + ico('fa-circle-user') + '<div><b>' + esc(currentUserProfile.name) + '</b><small>' + ({ admin: 'แอดมิน', staff: 'สตาฟ', user: 'ผู้ใช้' }[role()] || esc(role())) + '</small></div></div>' + G.map(function (g) { return '<h2 class="mx-g">' + g[0] + '</h2><div class="mx-grid">' + g[1].filter(function (x) { return x[4]; }).map(function (x) { return '<button type="button" data-do="' + x[0] + '"><i class="fas ' + x[2] + ' ' + x[3] + '"></i>' + (x[5] || '') + '<span>' + x[1] + '</span></button>'; }).join('') + '</div>'; }).join('');
  }

  // ---------- การวาด ----------
  var OWN = { dashboard: home, transactionsInOut: tx, items: items, tools: items }, KEEP = { dashboard: ['sysNotices', 'backupReminder'] };
  // วาดเฉพาะตอนเนื้อหาเปลี่ยน: ระบบรีเฟรชข้อมูลเองทุกไม่กี่วินาที ถ้าสร้างใหม่ทุกรอบรูปจะกะพริบ
  function put(el, html) {
    var t = document.createElement('template'); t.innerHTML = html;
    var live = el.querySelectorAll('[data-in]'), nw = t.content.querySelectorAll('[data-in]');
    if (el._h === html) { nw.forEach(function (n, i) { var o = live[i]; if (o && o !== document.activeElement && o.value !== n.value) o.value = n.value; }); return; }
    var ol = el.querySelector('[data-list]'), nl = t.content.querySelector('[data-list]'); if (ol && nl && ol._h != null) nl.replaceWith(ol);   // รายการเดิมให้ fill() เทียบเอง
    var pool = {}; el.querySelectorAll('img').forEach(function (i) { (pool[i.getAttribute('src')] = pool[i.getAttribute('src')] || []).push(i); });
    t.content.querySelectorAll('img').forEach(function (i) { var l = pool[i.getAttribute('src')], o = l && l.shift(); if (o && o !== i && o.className === i.className && !(ol && ol.contains(o))) i.replaceWith(o); });
    el.replaceChildren(t.content); el._h = html;
  }
  function listOf(id) { return id === 'transactionsInOut' ? txList() : itemList(); }
  function fill(id) { var b = $('#' + id + '>.mx'); if (!b || !$('[data-list]', b)) return; var r = listOf(id); put($('[data-list]', b), r[1]); $('[data-n]', b).textContent = num(r[0]) + ' รายการ'; }
  function draw(id) {
    var s = document.getElementById(id); if (!s || !OWN[id] || !mq.matches) return; if (id === 'items' || id === 'tools') { if (F.type !== id) { F.type = id; F.q = F.cat = F.st = F.loc = ''; F.n = 20; } }
    var b = $('#' + id + '>.mx'); if (!b) { b = document.createElement('div'); b.className = 'mx'; s.classList.add('mx-own'); s.insertBefore(b, s.firstChild); (KEEP[id] || []).forEach(function (k) { var e = document.getElementById(k); if (e) e.classList.add('mx-keep'); }); }
    if (b.contains(document.activeElement) && document.activeElement.matches('input,select')) { fill(id); return; }   // กำลังพิมพ์อยู่ อัปเดตแค่รายการ
    try { put(b, OWN[id]()); fill(id); } catch (e) { console.error('mobile draw', id, e); b._h = null; b.innerHTML = '<div class="mx-empty">' + ico('fa-triangle-exclamation') + '<div>แสดงหน้านี้ไม่สำเร็จ</div><button type="button" class="mx-btn" data-do="reload">ลองใหม่</button></div>'; }
    var f = $('.mx-more[data-a]', b); if (f && s.classList.contains('mx-full')) f.textContent = f.dataset.b;
  }
  function cur() { var s = $('.section-view.active'); return s ? s.id : ''; }
  function page(name) {   // หน้าซ้อน: เมนู / รายละเอียด
    var p = $('.mx-page'); if (!p) { p = document.createElement('div'); p.className = 'mx mx-page'; p.hidden = true; document.body.appendChild(p); }
    if (!name) { if (!p.hidden) { p.hidden = true; p.dataset.p = ''; document.body.classList.remove('mx-over'); } head(); return; }
    var fresh = p.hidden || p.dataset.p !== name; p.dataset.p = name; put(p, name === 'menu' ? menu() : detail()); p.hidden = false; if (fresh) p.scrollTop = 0; document.body.classList.add('mx-over'); head();
  }
  function open(name) { var was = !!$('.mx-page') && !$('.mx-page').hidden; page(name); if (!was) try { history.pushState({ mx: 1 }, ''); } catch (e) {} }
  function shut() { if ($('.mx-page') && !$('.mx-page').hidden) { page(''); if (history.state && history.state.mx) history.back(); } }
  window.addEventListener('popstate', function () { page(''); });
  function head() { var p = $('.mx-page'), o = p && !p.hidden ? p.dataset.p : '', t = $('.m-title'); document.body.classList.toggle('mx-sub', o === 'detail' || (!o && ['dashboard', 'transactionsInOut', 'items', 'pendingApprovals'].indexOf(cur()) < 0)); if (o && t) t.textContent = o === 'menu' ? 'เมนูทั้งหมด' : 'รายละเอียดอะไหล่'; else if (window.mxSync) mxSync(); }
  window.mxOver = function () { var p = $('.mx-page'); return p && !p.hidden ? p.dataset.p : ''; };
  window.mxMenu = function () { if (mxOver() === 'menu') shut(); else open('menu'); };
  window.mxGo = function (id) { page(''); goTo(id); window.scrollTo(0, 0); };
  window.mxBack = function () { if (mxOver()) shut(); else open('menu'); };

  // ---------- ปุ่ม → ฟังก์ชันเดิม ----------
  function pick(type, code) { openTxModal(type); if (code) setTimeout(function () { if (window.txSelectInstance) window.txSelectInstance.setValue(code); }, 300); }
  function byBtn(id) { var b = document.getElementById(id); if (b) b.click(); }
  var DO = {
    home: function () { mxGo('dashboard'); }, items: function () { F.type = 'items'; F.q = F.cat = F.st = F.loc = ''; F.n = 20; mxGo('items'); }, tools: function () { mxGo('tools'); }, tx: function () { mxGo('transactionsInOut'); },
    low: function () { F.type = 'items'; F.q = F.cat = F.loc = ''; F.st = 'low'; F.n = 20; mxGo('items'); }, today: function () { T.a = T.b = key(new Date()); T.act = T.q = ''; T.open = true; mxGo('transactionsInOut'); }, approve: function () { page(''); goToApprovals(); }, parts: function () { page(''); goToPartRequests(); },
    'in': function () { page(''); pick('รับเข้า'); }, out: function () { page(''); pick('เบิก'); }, 'new': function () { page(''); openNewItemModal('Items'); }, newtool: function () { openNewItemModal('Tools'); }, file: function () { page(''); brOpen(); }, staff: function () { openTransactionPage(); },
    din: function (c) { pick('รับเข้า', c); }, dout: function (c) { pick('เบิก', c); },
    open: function (c) { D.code = c; open('detail'); }, pic: function (c) { var it = find(c); if (!it) return; var t = isTool(it) ? 'tool' : 'item'; if (getProxyImgUrl(it.imageUrl)) viewItemImage(it.code, t, it.name); else if (isAdmin()) triggerImgUpload(it.code, t); },
    add: function (c) { var i = find(c); openAdjustModal(i.code, i.name, i.unit || '', 'add'); }, sub: function (c) { var i = find(c); openAdjustModal(i.code, i.name, i.unit || '', 'remove'); }, dmg: function (c) { var i = find(c); openDamageModal(i.code, i.name, i.unit || ''); }, fix: function (c) { var i = find(c); openRepairModal(i.code, i.name, i.unit || ''); },
    order: function (c, e) { orderListToggle(c, e); setTimeout(function () { fill(cur()); }, 50); }, hist: function (c) { showReceiveHistory(c); }, qr: function (c) { var i = find(c); showQRCode(i.code, i.name); }, del: function (c) { var i = find(c); deleteProductItem(i.code, i.name, isTool(i) ? 'tool' : 'item'); },
    edit: function (c) { var i = find(c); openEditItemModal(i.code, i.name, getItemCategory(i), i.unit || '', i.min, isTool(i) ? 'tool' : 'item', i.location || '', Number(i.price) || 0, i.partNo || ''); },
    log: function (c, e, b) { var h = (D0().history || [])[+b.dataset.i]; if (!h) return; var a = act(h); if (a.indexOf('เบิก') >= 0 || a.indexOf('ยืม') >= 0) viewSlipReceipt(h.code, h.time, who(h), h.amount, h.action); else if (find(h.code)) { D.code = h.code; open('detail'); } },
    filter: function () { T.open = !T.open; draw('transactionsInOut'); }, tclear: function () { T.q = T.act = T.a = T.b = ''; T.n = 20; draw('transactionsInOut'); }, tmore: function () { T.n += 30; fill('transactionsInOut'); }, imore: function () { F.n += 30; fill(cur()); },
    texport: function () { var v = function (i, x) { var e = document.getElementById(i); if (e) e.value = x; }; v('txSearch', T.q); v('txTypeFilter', T.act); v('txStartDate', T.a); v('txEndDate', T.b); filterTxTable(); exportExcel('txTable', 'Transactions_InOut'); },
    iexport: function () { var b = $('#' + cur() + ' [onclick*="exportExcel("]'); if (b) b.click(); },
    full: function (c, e, b) { var s = document.getElementById(cur()), on = s.classList.toggle('mx-full'); b.textContent = on ? b.dataset.b : b.dataset.a; if (on) { window.dispatchEvent(new Event('resize')); var n = s.querySelector(':scope>.mx').nextElementSibling; if (n) n.scrollIntoView({ block: 'start' }); } },
    reload: function () { page(''); loadData(); }, theme: function () { toggleThemeQuick(); }, flat: function () { toggleFlat(); }, install: function () { byBtn('navInstallBtn'); }, pin: function () { page(''); openChangePinModal(); }, pass: function () { page(''); openChangeDashboardPasswordModal(); }, logout: function () { page(''); logout(); }
  };
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.mx [data-do]'); if (!b) return; var k = b.dataset.do; e.preventDefault();
    if (k.indexOf('go:') === 0) { mxGo(k.slice(3)); return; } if (DO[k]) DO[k](b.dataset.c, e, b);
  });
  var wait = 0;
  document.addEventListener('input', function (e) {
    var k = e.target.dataset && e.target.dataset.in; if (!k || !e.target.closest('.mx')) return; var v = e.target.value;
    if (k === 'tq') { T.q = v; T.n = 20; } else if (k === 'tact') { T.act = v; T.n = 20; } else if (k === 'ta') T.a = v; else if (k === 'tb') T.b = v; else { F[k] = v; F.n = 20; var l = e.target.closest('.mx-sel'); if (l) l.classList.toggle('on', !!v); }
    clearTimeout(wait); wait = setTimeout(function () { fill(cur()); }, e.target.type === 'search' ? 160 : 0);
  });

  // ---------- ต่อเข้ากับระบบเดิม ----------
  function refresh() { if (!mq.matches) return; draw(cur()); if (mxOver()) page(mxOver()); }
  ['onDataLoaded', '_doGoTo'].forEach(function (n) { var o = window[n]; if (typeof o !== 'function') return; window[n] = function () { var r = o.apply(this, arguments); if (n === '_doGoTo') page(''); try { refresh(); head(); } catch (e) { console.error(e); } return r; }; });
  function start() {
    if (mq.addEventListener) mq.addEventListener('change', function () { page(''); refresh(); });
    var b = $('#navApprovalBellBadge'); if (b) new MutationObserver(function () { if (cur() === 'dashboard') draw('dashboard'); if (mxOver() === 'menu') page('menu'); }).observe(b, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    refresh();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
