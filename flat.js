/* มาตรฐานป๊อปอัพของ Dashboard (ใช้ทุกโหมด ทุกธีม) — หน้าตาอยู่ใน popup.css
   1) แจ้งผลสั้นๆ (สำเร็จ/ผิดพลาด)        -> แถบมุมขวาบน หายเอง
   2) ถามก่อนทำ / กรอกช่องเดียว / กำลังโหลด -> กล่องเล็กกลางจอ (งานเสี่ยง ปุ่มแดง)
   3) ฟอร์ม / รายละเอียด / ตาราง           -> แผงด้านขวา (รวม Bootstrap modal)
   เรียก Swal.fire เหมือนเดิมได้เลย ไฟล์นี้เลือกแบบและแต่งสีให้เอง ไม่ต้องใส่ background/color/confirmButtonColor */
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
    '@keyframes flatIn{from{opacity:0;transform:translateX(16px)}to{opacity:1;transform:none}}' +
    '@media (prefers-reduced-motion:reduce){.flat-msg{animation:none}}';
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
  function isLoader(o) { return /showLoading/.test(String(o.didOpen || o.willOpen || '')) || (o.showConfirmButton === false && !o.showCancelButton && !o.showDenyButton && !o.timer && (o.allowOutsideClick === false || o.allowEscapeKey === false) && !/<(input|select|textarea|table|button)\b/i.test(String(o.html || ''))); }
  function kind(o) {
    if (isLoader(o)) return 'loader';
    if (o.didOpen || o.willOpen || o.didRender || o.allowOutsideClick === false) return 'native';   // บังคับให้กดรับทราบก่อน ห้ามแปลงเป็นแถบแจ้ง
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
  // ฟอร์มหลายช่อง/ตาราง/รูป/ข้อความยาว = แผงขวา   กรอกช่องเดียวหรืองานเสี่ยง = กลางจอ
  function drawerOk(o) {
    if (o.toast || o.target || isDanger(o)) return false;
    var h = String(o.html && typeof o.html !== 'string' ? o.html.outerHTML || '' : o.html || '');
    if (o.input && !/<(input|select|textarea|table)\b/i.test(h)) return false;
    return !!o.imageUrl || /<(input|select|textarea|table|ul|ol|img|canvas|pre|iframe|video|button)\b/i.test(h) || plain(h).length > 320;
  }
  function styled(o, k) {
    var c = o.customClass, x = Object.assign({}, o, { reverseButtons: true });
    c = typeof c === 'string' ? { popup: c } : Object.assign({}, c || {});
    var add = function (key, v) { c[key] = (c[key] ? [].concat(c[key]).join(' ') + ' ' : '') + v; };
    var drawer = k !== 'loader' && k !== 'confirm' && drawerOk(o), del = !!o.showCancelButton && /ลบ|ล้าง|ถาวร|ปฏิเสธ|รีเซ็ต|reset|กู้คืน|ปิดคีย์|ยกเลิก/i.test(plain((o.title || '') + ' ' + (o.confirmButtonText || '')));
    add('container', drawer ? 'flat-drawer pp-side' : 'pp-center');
    add('popup', 'pp' + (del ? ' pp-danger' : '') + (k === 'loader' ? ' pp-load' : ''));
    ['background', 'color', 'confirmButtonColor', 'cancelButtonColor', 'denyButtonColor', 'padding'].forEach(function (n) { delete x[n]; });
    if (!drawer) { if (!(parseInt(o.width, 10) > 460)) x.width = 420; } else delete x.width;
    if (!x.cancelButtonText) x.cancelButtonText = 'ยกเลิก'; if (!x.confirmButtonText) x.confirmButtonText = 'ตกลง';
    if (drawer && x.showCloseButton === undefined && o.allowOutsideClick !== false) x.showCloseButton = true;
    if (del && x.focusCancel === undefined && !o.input) x.focusCancel = true;
    x.customClass = c; return x;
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
  Swal.fire = function (a, b, c) {
    var o;
    try {
      o = norm(a, b, c); var k = kind(o);
      if (k === 'toast') { if (Swal.isVisible() && !(Swal.getPopup() && Swal.getPopup().classList.contains('swal2-toast'))) Swal.close(); return toast(o); }
      if (o.toast) return orig(o);
      // ล้างข้อมูลทั้งก้อน: ต้องพิมพ์ยืนยันก่อน
      if (k === 'danger' && WIPE.test(plain(o.title || '')) && !o.input) o = Object.assign({}, o, { input: 'text', inputPlaceholder: 'พิมพ์ "ยืนยัน" เพื่อดำเนินการต่อ', inputValidator: function (v) { return String(v || '').trim() === 'ยืนยัน' ? undefined : 'ต้องพิมพ์คำว่า "ยืนยัน" ให้ตรงก่อน'; } });
      o = styled(o, k);
    } catch (e) { return orig.apply(Swal, arguments); }
    return orig(o);
  };

  // ปุ่มท้ายฟอร์ม (Bootstrap modal): ปิด/ยกเลิก = เส้นขอบ, ลบ = แดง, ปุ่มหลัก = สีหลัก
  function tag(m) {
    Array.prototype.forEach.call(m.querySelectorAll('.modal-footer button, .modal-footer .btn'), function (x) {
      var t = x.textContent.trim(), no = x.hasAttribute('data-bs-dismiss') || /^(✕ ?)?(ปิด|ยกเลิก)$/.test(t);
      x.classList.toggle('pp-no', no); x.classList.toggle('pp-del', !no && /^ลบ/.test(t)); x.classList.toggle('pp-yes', !no && !/^ลบ/.test(t));
    });
  }
  document.addEventListener('show.bs.modal', function (e) { tag(e.target); });
})();
