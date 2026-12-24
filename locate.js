/* ตำแหน่งของในแอปพนักงาน (qrstock): ป้าย 📍 ในรายการ + ผังหน้าแล็คแบบดูอย่างเดียว
   ตำแหน่งมาจาก allData ที่โหลดอยู่แล้ว  รูปแล็คมาจาก box-api (webSlotMap) */
(function () {
  var L = { racks: null, gone: {}, at: 0, busy: false, code: '', rack: '', slot: '' }, TOKEN = /^([A-Z0-9]+)-(\d+)-(\d+)$/;
  function $(id) { return document.getElementById(id); }
  function rack(id) { return (L.racks || []).filter(function (r) { return r.id === id; })[0]; }
  function toks(it) { return String((it && it.location) || '').split(/[,;\n]/).map(function (t) { return t.trim(); }).filter(Boolean); }
  function ok(t) { var m = t.toUpperCase().match(TOKEN), r = m && rack(m[1]); return !!r && +m[2] >= 1 && +m[2] <= r.levels && +m[3] >= 1 && +m[3] <= r.slots; }
  function slots(it) { return toks(it).filter(ok).map(function (t) { return t.toUpperCase(); }); }
  function pretty(c) { var m = c.match(TOKEN), r = rack(m[1]); return (r ? r.name : m[1]) + ' · ชั้น ' + m[2] + ' · ช่อง ' + m[3]; }
  function item(c) { return getAllItems().filter(function (i) { return i.code === c; })[0]; }
  function occ() { var o = {}; getAllItems().forEach(function (it) { slots(it).forEach(function (s) { (o[s] = o[s] || []).push(it); }); }); return o; }

  function load(cb) {
    if (L.racks && Date.now() - L.at < 300000) { cb && cb(); return; }
    if (L.busy) return; L.busy = true;
    callGAS('webSlotMap', [], function (r) { L.busy = false; L.at = Date.now(); L.racks = r.racks || []; L.gone = {}; (r.removed || []).forEach(function (c) { L.gone[c] = 1; }); fill(); cb && cb(); },
      function (e) { L.busy = false; L.at = 0; if (cb) { if (L.racks) cb(); else showToast(esc(e || 'โหลดผังไม่สำเร็จ'), 'error'); } });
  }
  // ป้ายในรายการ: ยังไม่มีใครวางของในผังเลย = ไม่แสดงอะไร (หน้าเดิมเหมือนเดิม)
  function label(it, any) {
    var s = slots(it), rest = toks(it).filter(function (t) { return !TOKEN.test(t.toUpperCase()); });
    if (s.length) return '<button type="button" class="loc-b" data-c="' + esc(it.code) + '" onclick="event.stopPropagation();locOpen(this.dataset.c)"><i class="fas fa-location-dot"></i> ' + esc(pretty(s[0])) + (s.length > 1 ? ' (+' + (s.length - 1) + ')' : '') + '</button>';
    if (rest.length) return '<span class="loc-t"><i class="fas fa-location-dot"></i> ' + esc(rest.join(', ')) + '</span>';
    return any ? '<span class="loc-t">ยังไม่ระบุตำแหน่ง</span>' : '';
  }
  function fill() {
    if (!L.racks) return; var by = {}, any = false;
    getAllItems().forEach(function (it) { by[it.code] = it; if (!any && slots(it).length) any = true; });
    Array.prototype.forEach.call(document.querySelectorAll('.loc[data-loc]'), function (e) { var it = by[e.getAttribute('data-loc')]; e.innerHTML = it ? label(it, any) : ''; });
    var b = $('locBrowse'); if (b) b.style.display = L.racks.length ? '' : 'none';
  }
  window.locSlot = function (code) { return '<div class="loc" data-loc="' + esc(code) + '"></div>'; };
  window.locFill = function () { if (L.racks) fill(); load(); };

  window.locOpen = function (code) {
    load(function () {
      var it = code ? item(code) : null, s = it ? slots(it) : [];
      if (code && !s.length) { showToast('ยังไม่ระบุตำแหน่ง', 'error'); return; }
      if (!L.racks.length) { showToast('ยังไม่มีผังแล็ค', 'error'); return; }
      L.code = code || ''; L.slot = s[0] || ''; L.rack = L.slot ? L.slot.split('-')[0] : L.racks[0].id; draw();
      $('sheetLocate').classList.add('open');
    });
  };
  window.locPick = function (slot) { L.slot = slot; L.rack = slot.split('-')[0]; draw(); };
  window.locRack = function (id) { var it = L.code && item(L.code), s = it ? slots(it).filter(function (c) { return c.split('-')[0] === id; }) : []; L.rack = id; L.slot = s[0] || ''; draw(); };
  window.locAdd = function (code) { addToCart(code, (allData.tools || []).some(function (t) { return t.code === code; }) ? 'borrow' : 'withdraw'); draw(); };

  function draw() {
    var it = L.code ? item(L.code) : null, mine = it ? slots(it) : [], r = rack(L.rack), o = occ(), h = '';
    $('locTitle').textContent = it ? it.name : 'ผังคลัง';
    if (L.slot) h += '<div class="loc-big"><i class="fas fa-location-dot"></i> ' + esc(pretty(L.slot)) + '</div>';
    if (mine.length > 1) h += '<div class="loc-chips">' + mine.map(function (c) { return '<button type="button" class="' + (c === L.slot ? 'on' : '') + '" onclick="locPick(\'' + c + '\')">' + esc(pretty(c)) + '</button>'; }).join('') + '</div>';
    if (L.racks.length > 1) h += '<div class="loc-chips">' + L.racks.map(function (x) { return '<button type="button" class="' + (x.id === L.rack ? 'on' : '') + '" onclick="locRack(\'' + esc(x.id) + '\')">' + esc(x.name) + '</button>'; }).join('') + '</div>';
    h += '<div class="loc-map" role="group" aria-label="หน้าแล็ค ' + esc(r.name) + '">';
    for (var lv = r.levels; lv >= 1; lv--) {
      h += '<div class="loc-lv"><span>ชั้น ' + lv + '</span><div class="loc-row">';
      for (var sl = 1; sl <= r.slots; sl++) {
        var c = r.id + '-' + lv + '-' + sl, n = (o[c] || []).length, gone = L.gone[c] && !n;
        h += '<button type="button" class="' + (gone ? 'no' : n ? 'has' : '') + (c === L.slot ? ' cur' : mine.indexOf(c) >= 0 ? ' me' : '') + '"' + (gone ? ' disabled' : '') + ' onclick="locPick(\'' + c + '\')" aria-label="ชั้น ' + lv + ' ช่อง ' + sl + (n ? ' มี ' + n + ' รายการ' : ' ว่าง') + '"></button>';
      }
      h += '</div></div>';
    }
    h += '<div class="loc-lv num"><span>ช่อง</span><div class="loc-row">'; var cur = L.slot ? +L.slot.split('-')[2] : 0;
    for (sl = 1; sl <= r.slots; sl++) h += '<i class="' + (sl === cur ? 'cur' : '') + '">' + (sl === cur || ((sl === 1 || sl % 5 === 0) && Math.abs(sl - cur) > 1) ? sl : '') + '</i>';
    h += '</div></div></div><div class="loc-key"><span><i class="cur"></i>กล่องที่เลือก</span><span><i class="has"></i>มีของ</span><span><i></i>กล่องเปล่า</span></div>';
    if (L.slot) {
      var l = (o[L.slot] || []).slice().sort(function (a, b) { return (b.code === L.code) - (a.code === L.code); });
      h += '<div class="loc-h">ในกล่องนี้มี ' + l.length + ' รายการ</div>' + l.map(function (x) {
        var u = getProxyImgUrl(x.imageUrl), tool = (allData.tools || []).indexOf(x) >= 0, no = isItemDamaged(x.code) || (!tool && x.stock <= 0), ct = (tool ? borrowCart : withdrawCart).filter(function (k) { return k.code === x.code; })[0];
        return '<div class="loc-it' + (x.code === L.code ? ' on' : '') + '">' + (u ? '<img src="' + esc(u) + '" alt="" onerror="this.remove()">' : '') + '<div><b>' + esc(x.name) + '</b><small>' + esc(x.code) + ' · คงเหลือ ' + esc(String(x.stock)) + ' ' + esc(x.unit) + '</small></div><button type="button" data-c="' + esc(x.code) + '" onclick="locAdd(this.dataset.c)"' + (no ? ' disabled' : '') + '>' + (no ? 'เบิกไม่ได้' : ct ? '✓ ' + ct.qty + ' เพิ่มอีก' : tool ? '+ ยืม' : '+ เบิก') + '</button></div>';
      }).join('');
    } else h += '<div class="loc-h">' + (Object.keys(o).length ? 'แตะกล่องสีเหลืองเพื่อดูว่ามีอะไรข้างใน' : 'ยังไม่มีรายการในผัง แอดมินต้องใส่ของลงกล่องก่อน') + '</div>';
    $('locBody').innerHTML = h;
  }

  document.head.insertAdjacentHTML('beforeend', '<style>' +
    '.loc-b{display:inline-flex;align-items:center;gap:6px;max-width:100%;min-height:36px;margin-top:5px;padding:4px 10px;border:1px solid #ef4444;border-radius:8px;background:rgba(239,68,68,.14);color:#fecaca;font:700 13px/1.3 inherit;font-family:inherit;text-align:left;cursor:pointer}.loc-b i{color:#ef4444}' +
    '.loc-t{display:block;margin-top:4px;font-size:12px;color:var(--text2)}' +
    '#sheetLocate .loc-hd{display:flex;align-items:flex-start;gap:10px;padding:16px 16px 10px}#locTitle{flex:1;min-width:0;font-weight:700;font-size:15px;overflow-wrap:anywhere}#sheetLocate .loc-x{flex:0 0 44px;height:44px;border:1px solid var(--border2);border-radius:10px;background:none;color:inherit;font-size:18px}' +
    '#locBody{overflow-y:auto;padding:0 16px calc(20px + env(safe-area-inset-bottom))}.loc-big{font-size:22px;font-weight:800;line-height:1.35;margin-bottom:10px}.loc-big i{color:#ef4444}' +
    '.loc-chips{display:flex;gap:8px;overflow-x:auto;padding-bottom:10px}.loc-chips button{flex:0 0 auto;min-height:44px;padding:0 14px;border-radius:10px;border:1px solid var(--border2);background:none;color:inherit;font:600 14px inherit;font-family:inherit}.loc-chips .on{background:var(--amber);border-color:var(--amber);color:#111}' +
    '.loc-map{padding:10px 8px 4px;border:1px solid var(--border2);border-radius:12px;background:#0d1424}.loc-lv{display:flex;align-items:flex-end;gap:6px;margin-bottom:8px}.loc-lv>span{flex:0 0 38px;font-size:12px;color:var(--text2);line-height:40px}.loc-row{flex:1;min-width:0;display:flex;gap:2px;border-bottom:3px solid #b4262c}' +
    '.loc-row button{flex:1 1 0;min-width:0;height:44px;padding:0;border:1px solid #64748b;border-radius:2px;background:#334155;cursor:pointer}.loc-row .has{background:#f0b400;border-color:#f0b400}.loc-row .no{visibility:hidden}.loc-row .me{background:#ef4444;border-color:#ef4444}.loc-row .cur{background:#ef4444;border-color:#fff;outline:2px solid #ef4444;position:relative;z-index:1}' +
    '.loc-lv.num{margin-bottom:0}.loc-lv.num>span{line-height:20px}.loc-lv.num .loc-row{border:0}.loc-row i{flex:1 1 0;min-width:0;display:flex;justify-content:center;font:12px/20px inherit;font-style:normal;color:var(--text2);white-space:nowrap}.loc-row i.cur{color:#fff;font-weight:800;font-size:15px;background:none;border:0;outline:0}' +
    '.loc-key{display:flex;flex-wrap:wrap;gap:6px 14px;margin:8px 0;font-size:12px;color:var(--text2)}.loc-key i{display:inline-block;width:12px;height:12px;margin-right:5px;border-radius:2px;background:#334155;border:1px solid #64748b;vertical-align:-2px}.loc-key .has{background:#f0b400;border-color:#f0b400}.loc-key .cur{background:#ef4444;border-color:#ef4444}' +
    '.loc-h{font-weight:700;margin:14px 0 4px}.loc-it{display:flex;align-items:center;gap:10px;padding:8px 6px;border-bottom:1px solid var(--border2)}.loc-it.on{background:rgba(239,68,68,.12)}.loc-it img{flex:0 0 48px;width:48px;height:48px;object-fit:cover;border-radius:8px}.loc-it div{flex:1;min-width:0;overflow-wrap:anywhere;font-size:14px}.loc-it small{display:block;color:var(--text2);font-size:12px}.loc-it button{flex:0 0 auto;min-height:44px;padding:0 14px;border:0;border-radius:10px;background:var(--amber);color:#111;font:700 14px inherit;font-family:inherit}.loc-it button:disabled{background:#334155;color:#94a3b8}' +
    '#locBrowse{display:flex;width:100%;align-items:center;justify-content:center;gap:8px;min-height:48px;margin:0 0 12px;border:1px solid var(--border2);border-radius:12px;background:none;color:inherit;font:700 15px inherit;font-family:inherit}</style>');
  document.body.insertAdjacentHTML('beforeend', '<div class="sheet-overlay" id="sheetLocate" onclick="overlayClose(event,\'sheetLocate\')"><div class="sheet"><div class="loc-hd"><div id="locTitle"></div><button type="button" class="loc-x" aria-label="ปิด" onclick="closeSheet(\'sheetLocate\')"><i class="fas fa-xmark"></i></button></div><div id="locBody"></div></div></div>');
  var g = $('wCatGrid'); if (g) g.insertAdjacentHTML('beforebegin', '<button type="button" id="locBrowse" style="display:none" onclick="locOpen(\'\')"><i class="fas fa-location-dot"></i> ดูผังคลัง</button>');
})();
