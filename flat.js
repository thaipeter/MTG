/* โหมดเรียบ: แทนกล่อง SweetAlert แบบเด้งกลางจอ ด้วยแถบข้อความ/แถบยืนยันในหน้า
   - ข้อความแจ้งผลสั้นๆ  -> แถบข้อความบนขวา หายเอง
   - ถามยืนยัน (ไม่มีช่องกรอก) -> แถบยืนยันติดขอบบน
   - กล่องที่มีช่องกรอก/รูป/ตาราง/ตัวโหลด -> ใช้กล่องเดิม (รอทำเป็นแผงด้านขวา)
   ทำงานเฉพาะเมื่อ <html> มีคลาส "flat" — ปิดโหมดเรียบแล้วกลับเป็นของเดิมทันที */
(function () {
  if (!window.Swal || Swal.__flatPatched) return;
  var orig = Swal.fire.bind(Swal);
  Swal.__flatPatched = true;
  var ICON = { success: ['✓', '#16a34a'], error: ['✕', '#dc2626'], warning: ['!', '#d97706'], info: ['i', '#2563eb'], question: ['?', '#2563eb'] };

  var css = document.createElement('style');
  css.textContent =
    '#flatMsgBox{position:fixed;top:72px;right:16px;z-index:3000;display:flex;flex-direction:column;gap:8px;width:min(420px,calc(100vw - 32px));pointer-events:none}' +
    '.flat-msg{pointer-events:auto;display:flex;gap:10px;align-items:flex-start;background:var(--card-bg,#1E293B);color:var(--text-main,#F8FAFC);border:1px solid var(--border-color,#334155);border-left:4px solid var(--fc,#2563eb);border-radius:8px;padding:10px 12px;animation:flatIn .18s ease-out}' +
    '.flat-msg .fi{flex:0 0 22px;height:22px;border-radius:50%;background:var(--fc);color:#fff;font-weight:700;font-size:13px;display:flex;align-items:center;justify-content:center;line-height:1}' +
    '.flat-msg .ft{flex:1;min-width:0;overflow-wrap:anywhere}.flat-msg .ft b{display:block}.flat-msg .ft div{font-size:.92em;opacity:.9}' +
    '.flat-msg .fx{background:none;border:0;color:inherit;opacity:.6;font-size:18px;line-height:1;cursor:pointer;padding:0 2px}' +
    '#flatConfirmBar{position:fixed;top:0;left:0;right:0;z-index:3100;display:flex;justify-content:center;padding:10px 12px;pointer-events:none}' +
    '#flatConfirmBar .fc-box{pointer-events:auto;width:min(760px,100%);display:flex;flex-wrap:wrap;gap:12px;align-items:center;background:var(--card-bg,#1E293B);color:var(--text-main,#F8FAFC);border:1px solid var(--border-color,#334155);border-top:4px solid var(--fc,#d97706);border-radius:8px;padding:12px 14px;animation:flatDown .18s ease-out}' +
    '#flatConfirmBar .fc-txt{flex:1 1 280px;min-width:0;overflow-wrap:anywhere}#flatConfirmBar .fc-txt b{display:block;font-size:1.05em}#flatConfirmBar .fc-txt div{font-size:.93em;opacity:.9}' +
    '#flatConfirmBar .fc-btns{display:flex;gap:8px;flex-wrap:wrap}#flatConfirmBar button{border:0;border-radius:6px;padding:7px 16px;font-weight:600;cursor:pointer;color:#fff}' +
    '#flatConfirmBar .fc-no{background:transparent;color:inherit;border:1px solid var(--border-color,#334155)}' +
    '@keyframes flatIn{from{opacity:0;transform:translateX(16px)}to{opacity:1;transform:none}}@keyframes flatDown{from{opacity:0;transform:translateY(-14px)}to{opacity:1;transform:none}}' +
    '.swal2-container.flat-drawer{display:flex!important;justify-content:flex-end!important;align-items:stretch!important;padding:0!important;background:rgba(0,0,0,.28)!important}' +
    '.flat-drawer .swal2-popup{width:min(560px,100vw)!important;max-width:100vw;height:100vh;max-height:100vh;margin:0!important;border-radius:0!important;align-content:start;overflow-y:auto;animation:flatIn .18s ease-out;box-shadow:-8px 0 24px rgba(0,0,0,.25)}' +
    '.flat-drawer .swal2-title{text-align:left;justify-content:flex-start;padding:18px 20px 8px;font-size:1.25rem}' +
    '.flat-drawer .swal2-html-container{text-align:left;margin:0;padding:8px 20px}' +
    '.flat-drawer .swal2-actions{position:sticky;bottom:0;margin:auto 0 0;padding:12px 20px;justify-content:flex-end;width:100%;box-sizing:border-box;background:inherit;border-top:1px solid var(--border-color,#334155)}' +
    '@media (prefers-reduced-motion:reduce){.flat-msg,#flatConfirmBar .fc-box,.flat-drawer .swal2-popup{animation:none}}';
  document.head.appendChild(css);

  function norm(a, b, c) {
    if (a && typeof a === 'object') return a;
    var o = { title: a }; if (b != null) o.text = b; if (c) o.icon = c; return o;
  }
  function plain(h) { return String(h || '').replace(/<[^>]*>/g, ''); }
  // การกระทำเสี่ยง (ลบ/ล้างทั้งหมด/ปิดงวด/กู้คืน/ตัดหรือปรับสต็อก/เปลี่ยนสิทธิ์) ให้คงเป็นกล่องกลางจอ
  var DANGER = /ล้าง|ลบ.*(ถาวร|ทั้งหมด)|ถาวร|ทั้งหมด|เลิกทำ|รวมรายการ|ปิดเดือน|ปิดรอบ|ปิดเฉพาะ|ปิดคีย์|Archive|กู้คืนข้อมูล|ปรับยอด|ปรับสต็อกจริง|ตัดสต็อก|ส่งแจ้งเตือน|เปลี่ยนสิทธิ์|ผิดปกติ|รีเซ็ต|reset|ย้อนหลัง|ยืนยันรับสินค้า|ลบรายการ PO|ลบรูป/i;
  var SAFE = /ไม่กระทบสต็อก|ไม่กระทบสินค้า|สินค้าในคลังไม่ถูกลบ|ลบออกจากโน้ตเท่านั้น/;
  var WIPE = /ล้างประวัติ|ล้างคำขอค้างทั้งหมด/;
  function isDanger(o) { var t = plain((o.title || '') + ' ' + (o.html != null ? o.html : (o.text || ''))); return DANGER.test(t) && !SAFE.test(t); }
  function kind(o) {
    if (o.toast || o.input || o.preConfirm || o.showLoaderOnConfirm || o.imageUrl || o.target || o.footer) return 'native';
    if (o.html && typeof o.html !== 'string') return 'native';
    var h = String(o.html || '');
    if (/<(input|select|textarea|table|ul|ol|img|canvas|pre|iframe|video)\b/i.test(h)) return 'native';
    if ((o.allowOutsideClick === false || o.allowEscapeKey === false) && o.showConfirmButton === false) return 'native';
    if (o.showCancelButton || o.showDenyButton) return (plain(h).length > 600 || isDanger(o)) ? 'danger' : 'confirm';
    if (o.showConfirmButton === false && !o.timer) return 'native';
    if (plain(h).length > 320) return 'native';
    return 'toast';
  }
  function drawerOk(o) {
    if (o.toast || isDanger(o)) return false;
    if (o.showConfirmButton === false && o.showCancelButton !== true && o.showDenyButton !== true && !o.footer && !o.imageUrl && !/<(input|select|textarea|table|img)\b/i.test(String(o.html || ''))) return false; // ตัวโหลด/แจ้งรอ
    if (o.allowOutsideClick === false && o.showConfirmButton === false) return false;
    return true;
  }
  function box() {
    var b = document.getElementById('flatMsgBox');
    if (!b) { b = document.createElement('div'); b.id = 'flatMsgBox'; b.setAttribute('role', 'status'); b.setAttribute('aria-live', 'polite'); document.body.appendChild(b); }
    return b;
  }
  function body(o) {
    var t = o.title ? '<b>' + (o.titleText ? plain(o.titleText) : o.title) + '</b>' : '';
    var d = o.html != null ? o.html : (o.text != null ? String(o.text).replace(/&/g, '&amp;').replace(/</g, '&lt;') : '');
    return t + (d ? '<div>' + d + '</div>' : '');
  }
  function toast(o) {
    return new Promise(function (resolve) {
      var ic = ICON[o.icon] || ICON.info, el = document.createElement('div');
      el.className = 'flat-msg'; el.style.setProperty('--fc', ic[1]);
      el.innerHTML = '<span class="fi">' + ic[0] + '</span><div class="ft">' + body(o) + '</div><button class="fx" aria-label="ปิด">×</button>';
      var b = box(); b.appendChild(el); while (b.children.length > 4) b.removeChild(b.firstChild);
      var life = o.timer || ({ success: 3500, info: 4500, question: 4500, warning: 7000, error: 10000 }[o.icon] || 4500), done = false;
      function close() { if (el.parentNode) el.parentNode.removeChild(el); }
      el.querySelector('.fx').onclick = close;
      setTimeout(close, life);
      setTimeout(function () { if (done) return; done = true; resolve(o.timer ? { isConfirmed: false, isDenied: false, isDismissed: true, dismiss: 'timer' } : { isConfirmed: true, isDenied: false, isDismissed: false, value: true }); }, o.timer ? Math.min(o.timer, 1500) : 700);
    });
  }
  var queue = Promise.resolve();
  function confirmBar(o) {
    var run = function () {
      return new Promise(function (resolve) {
        var ic = ICON[o.icon] || ICON.question, bar = document.createElement('div');
        bar.id = 'flatConfirmBar';
        var yes = o.confirmButtonText || 'ยืนยัน', no = o.cancelButtonText || 'ยกเลิก';
        var col = o.confirmButtonColor || (o.icon === 'warning' || o.icon === 'error' ? '#dc2626' : '#16a34a');
        bar.innerHTML = '<div class="fc-box" role="alertdialog" aria-live="assertive" style="--fc:' + ic[1] + '"><div class="fc-txt">' + body(o) + '</div><div class="fc-btns">' +
          (o.showDenyButton ? '<button class="fc-deny" style="background:' + (o.denyButtonColor || '#6b7280') + '">' + (o.denyButtonText || 'ไม่') + '</button>' : '') +
          (o.showCancelButton !== false ? '<button class="fc-no">' + no + '</button>' : '') +
          '<button class="fc-yes" style="background:' + col + '">' + yes + '</button></div></div>';
        document.body.appendChild(bar);
        function end(r) { document.removeEventListener('keydown', key, true); if (bar.parentNode) bar.parentNode.removeChild(bar); resolve(r); }
        function key(e) { if (e.key === 'Escape') { e.stopPropagation(); end({ isConfirmed: false, isDenied: false, isDismissed: true, dismiss: 'esc' }); } }
        document.addEventListener('keydown', key, true);
        bar.querySelector('.fc-yes').onclick = function () { end({ isConfirmed: true, isDenied: false, isDismissed: false, value: true }); };
        var n = bar.querySelector('.fc-no'); if (n) n.onclick = function () { end({ isConfirmed: false, isDenied: false, isDismissed: true, dismiss: 'cancel' }); };
        var d = bar.querySelector('.fc-deny'); if (d) d.onclick = function () { end({ isConfirmed: false, isDenied: true, isDismissed: false, value: false }); };
        bar.querySelector('.fc-yes').focus();
      });
    };
    var p = queue.then(run, run); queue = p.then(function () { }, function () { }); return p;
  }

  Swal.fire = function (a, b, c) {
    var args = arguments;
    try {
      if (document.documentElement.classList.contains('flat')) {
        var o = norm(a, b, c), k = kind(o);
        // มาตรฐาน: ฟอร์ม/รายละเอียด -> แผงด้านขวา ; เสี่ยง/ตัวโหลด -> ป๊อปอัพกลางจอ
        if (k === 'native' && drawerOk(o)) {
          var cc = o.customClass; if (!cc || typeof cc === 'object') { var o3 = Object.assign({}, o, { customClass: Object.assign({}, cc || {}, { container: ((cc && cc.container) ? cc.container + ' ' : '') + 'flat-drawer' }) }); args = [o3]; }
        }
        if (k === 'toast') return toast(o);
        if (k === 'confirm') return confirmBar(o);
        if (k === 'danger' && WIPE.test(plain(o.title || '')) && !o.input) {
          var o2 = Object.assign({}, o, { input: 'text', inputPlaceholder: 'พิมพ์ "ยืนยัน" เพื่อดำเนินการต่อ', inputValidator: function (v) { return String(v || '').trim() === 'ยืนยัน' ? undefined : 'ต้องพิมพ์คำว่า "ยืนยัน" ให้ตรงก่อน'; }, confirmButtonColor: '#dc2626' });
          return orig(o2);
        }
      }
    } catch (e) { }
    return orig.apply(Swal, args);
  };
})();
