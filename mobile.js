/* ประสบการณ์มือถือของ Dashboard: แถบล่าง ชื่อหน้า ตารางเป็นการ์ด คีย์บอร์ด และแจ้งเวอร์ชันใหม่
   ไม่แตะข้อมูลหรือการเรียกหลังบ้าน — ปุ่มทุกปุ่มเรียกฟังก์ชันเดิม (goTo ฯลฯ) */
(function () {
  var mq = window.matchMedia('(max-width:768px)');
  function $(s, r) { return (r || document).querySelector(s); }
  function all(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  // ---------- ชื่อหน้า + แถบล่าง ----------
  var NAMES = { dashboard: 'หน้าหลัก', transactionsInOut: 'รับ / เบิก', pendingApprovals: 'รออนุมัติ', monthlyOrders: 'ใบสั่งซื้อ', borrowedItems: 'ยืม / คืน', items: 'อะไหล่', tools: 'เครื่องมือ', bulkReceive: 'รับเข้าจากไฟล์', warehouseMap: 'ผังคลัง', qrManagement: 'QR Code', history: 'ประวัติ', notes: 'โน้ต', aiCenter: 'AI วิเคราะห์คลัง', receiptPrint: 'พิมพ์ใบเบิก', replacementSlip: 'ออกใบแทน', archiveMgmt: 'คลังเอกสารเก่า', takenMarks: 'หยิบไปก่อน', stockTakeMgmt: 'ตรวจนับสต็อก', settings: 'ตั้งค่า' };
  var TABS = [['dashboard', 'หน้าหลัก', 'fa-house'], ['transactionsInOut', 'รับ/เบิก', 'fa-right-left'], ['items', 'อะไหล่', 'fa-gear'], ['pendingApprovals', 'อนุมัติ', 'fa-clipboard-check'], ['', 'เมนู', 'fa-bars']];
  function admin() { try { return currentUserProfile.role === 'admin'; } catch (e) { return false; } }
  function build() {
    var bar = $('.topnav-inner'), burger = $('.mobile-menu-btn');
    if (bar && burger && !$('.m-title')) { var t = document.createElement('div'); t.className = 'm-title'; burger.after(t);
      var bk = document.createElement('button'); bk.type = 'button'; bk.className = 'm-back'; bk.setAttribute('aria-label', 'กลับ'); bk.innerHTML = '<i class="fas fa-chevron-left"></i>'; bk.onclick = function () { mxBack(); }; burger.after(bk);
      var lg = document.createElement('img'); lg.className = 'm-logo'; lg.src = 'logo-mountain.png'; lg.alt = ''; bk.after(lg); }
    if (!$('.m-nav')) {
      var n = document.createElement('nav'); n.className = 'm-nav'; n.setAttribute('aria-label', 'เมนูหลัก');
      TABS.forEach(function (x) {
        var b = document.createElement('button'); b.type = 'button'; b.dataset.go = x[0];
        b.innerHTML = '<i class="fas ' + x[2] + '" aria-hidden="true"></i><span class="t">' + x[1] + '</span><span class="n"></span>';
        b.onclick = function () { if (b.dataset.go) mxGo(b.dataset.go); else mxMenu(); };
        n.appendChild(b);
      });
      document.body.appendChild(n);
    }
    // ปุ่มที่ย้ายจากแถบบนมาอยู่ในเมนู
    var p = $('#mobileNavPanel');
    if (p && !$('.m-only', p)) [['โหมดเรียบ', 'fa-table-columns', 'flatBtn'], ['สลับโหมดสว่าง / มืด', 'fa-circle-half-stroke', 'navThemeBtn'], ['ติดตั้งเป็นแอป', 'fa-download', 'navInstallBtn']].forEach(function (x) {
      var a = document.createElement('a'); a.className = 'm-only'; a.dataset.for = x[2]; a.innerHTML = '<i class="fas ' + x[1] + '"></i> ' + x[0];
      a.onclick = function () { toggleMobileNav(false); var b = document.getElementById(x[2]); if (b) b.click(); }; p.appendChild(a);
    });
  }
  window.mxSync = function () { sync(); };
  function sync() {
    var ov = window.mxOver ? mxOver() : '', s = $('.section-view.active'), id = s ? s.id : 'dashboard', t = $('.m-title'); if (t && !ov) t.textContent = id === 'dashboard' ? 'คลังอะไหล่เมาท์เทน' : NAMES[id] || '';
    var hit = false, isAdmin = admin();
    all('.m-nav button').forEach(function (b, i) {
      if (i === 3) { var g = isAdmin ? 'pendingApprovals' : 'borrowedItems'; if (b.dataset.go !== g) { b.dataset.go = g; $('.t', b).textContent = isAdmin ? 'อนุมัติ' : 'ยืม/คืน'; } }
      var on = ov === 'menu' ? false : b.dataset.go === id; if (on) hit = true; if (!b.dataset.go) on = !hit; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    var bell = $('#navApprovalBellBadge'), n = all('.m-nav .n')[3]; if (n) { var v = isAdmin && bell && !bell.classList.contains('d-none') ? bell.textContent.trim() : ''; if (v === '0') v = ''; if (n.textContent !== v) n.textContent = v; }
    var ins = $('.m-only[data-for=navInstallBtn]'), ib = $('#navInstallBtn'); if (ins && ib) ins.style.display = ib.classList.contains('d-none') ? 'none' : '';
  }

  // ---------- ตาราง → การ์ด (ใส่ชื่อคอลัมน์ให้แต่ละช่องจากหัวตารางเดิม) ----------
  var SKIP = '.desktop-table-view,[id*="Preview"],#slipReceiptModal,.slip-print,.no-cards,.swal2-container';
  function cards(tb) {
    if (tb.closest(SKIP)) return; var hr = tb.tHead && tb.tHead.rows[tb.tHead.rows.length - 1]; if (!hr) return;
    var heads = []; Array.prototype.forEach.call(hr.cells, function (c) { var x = c.textContent.replace(/\s+/g, ' ').trim(); for (var i = 0; i < (c.colSpan || 1); i++) heads.push(x); if ($('input[type=checkbox]', c)) { c.classList.add('m-tool'); tb.classList.add('m-head'); } });
    tb.classList.add('m-cards');
    Array.prototype.forEach.call(tb.tBodies, function (b) {
      Array.prototype.forEach.call(b.rows, function (r) {
        var k = 0; Array.prototype.forEach.call(r.cells, function (c) {
          var h = heads[k]; k += c.colSpan || 1;
          if (c.colSpan > 1 || !h) { if (c.dataset.label) delete c.dataset.label; } else if (c.dataset.label !== h) c.dataset.label = h;
          c.classList.toggle('m-empty', !c.children.length && !c.textContent.trim());
        });
      });
    });
  }
  var q = 0;
  function sweep() { q = 0; if (!mq.matches) return; all('.section-view.active table, .modal.show table').forEach(cards); sync(); }
  function later() { if (!q) q = setTimeout(sweep, 60); }

  // ---------- คีย์บอร์ด: ซ่อนแถบล่าง และเลื่อนช่องที่กรอกให้เห็น ----------
  function typing(e) { return e && e.matches && e.matches('input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]):not([type=button]):not([type=date]),textarea'); }
  document.addEventListener('focusin', function (e) {
    if (!mq.matches || !typing(e.target)) return; document.body.classList.add('m-kb');
    setTimeout(function () { var v = window.visualViewport, r = e.target.getBoundingClientRect(), h = v ? v.height : innerHeight; if (document.activeElement === e.target && (r.bottom > h - 12 || r.top < 60)) e.target.scrollIntoView({ block: 'center' }); }, 320);
  });
  document.addEventListener('focusout', function () { setTimeout(function () { if (!typing(document.activeElement)) document.body.classList.remove('m-kb'); }, 80); });

  // ---------- แจ้งเวอร์ชันใหม่ (ไม่รีโหลดเอง ผู้ใช้กดเท่านั้น) ----------
  var last = 0;
  function check() {
    var me = window.APP_V, now = Date.now(); if (!me || location.protocol === 'file:' || document.hidden || now - last < 300000) return; last = now;
    fetch('version.json?t=' + now, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (!j || !j.v || !(Number(j.v) > Number(me)) || $('.m-update')) return;
      var d = document.createElement('div'); d.className = 'm-update'; d.setAttribute('role', 'status');
      d.innerHTML = '<span>มีเวอร์ชันใหม่</span><button type="button" class="go">อัปเดต</button><button type="button" class="no" aria-label="ไว้ทีหลัง">ไว้ทีหลัง</button>';
      $('.go', d).onclick = function () { var u = new URL(location.href); u.searchParams.set('v', j.v); location.replace(u.toString()); };
      $('.no', d).onclick = function () { d.remove(); last = Date.now() + 3600000; };
      document.body.appendChild(d);
    }).catch(function () {});
  }

  function start() {
    build(); sweep(); check(); setInterval(check, 600000);
    document.addEventListener('visibilitychange', check);
    new MutationObserver(later).observe(document.getElementById('content') || document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    document.addEventListener('shown.bs.modal', later);
    all('.modal').forEach(function (m) { new MutationObserver(later).observe(m, { childList: true, subtree: true }); });
    if (mq.addEventListener) mq.addEventListener('change', later);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
