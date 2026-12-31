// LK's own management, three layers: buildings > options of a building > who may look at or change an option. kho/ds.bin (locked) says which buildings there are; the rest is read from each building's own files, so there is one place for the truth.
// Addresses: #/  #/BUILDING  #/BUILDING/tai-khoan  #/BUILDING/OPTION
import { layKhoa, mo, giu, dangGiu, ra, danhSach, lay, layQuyen, giai, docJson, nhapP8, theTk } from './khoa.js?v=8e24d4e948'; import { ghi, sua, ngu, doiNgu, so, napTu } from './ngu.js?v=8e24d4e948'; import { tao, docMoi, ghiKho, voiMa } from './gh.js?v=8e24d4e948'; import { lam, doiMoi, coDoi, mucCong, mucTk } from './quan_tri.js?v=8e24d4e948';
const $ = i => document.getElementById(i), noi = $('noi'); let chu = null, CT = [], url = [];
const nutHinh = d => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '0 0 20 20'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', d); s.append(p); return s; };

// ---- sign in
function dangNhap(nhac) {
  $('raNgoai').hidden = $('duong').hidden = $('luu').hidden = true; noi.className = 'vao'; noi.textContent = ''; const loi = tao('p', { class: 'ql-loi', role: 'alert', text: nhac || '' }), mk = tao('input', { type: 'password', id: 'mk', autocomplete: 'current-password', required: true }), nho = tao('input', { type: 'checkbox', id: 'nho' }), nut = tao('button', { class: 'chinh', type: 'submit', text: 'Đăng nhập' });
  noi.append(tao('form', { onsubmit: async e => {
    e.preventDefault(); if (nut.disabled) return; nut.disabled = true; ghi(loi, ''); ghi(nut, 'Đang mở'); try { const k = await layKhoa(), khoa = await mo(k, mk.value); if (!khoa) { ghi(loi, 'Mật khẩu chưa đúng.'); mk.select(); return; } const d = await danhSach(khoa); await giu(khoa, k.pub, nho.checked); await vao(khoa, k.pub, d); }
    catch (x) { console.warn(x); ghi(loi, 'Chưa mở được. Kiểm tra mạng rồi thử lại.'); } finally { nut.disabled = false; ghi(nut, 'Đăng nhập'); }
  } }, tao('h1', { text: 'Đăng nhập' }), tao('p', { text: 'Trang này dành cho chủ trang. Khách xem công trình bằng link riêng đã nhận.' }), tao('input', { type: 'text', name: 'username', value: 'LK Facade Studio', autocomplete: 'username', hidden: true }), tao('label', { for: 'mk', text: 'Mật khẩu' }), mk, loi, tao('label', { class: 'ql-nho' }, nho, tao('span', { text: 'Luôn đăng nhập trên máy này' })), nut)); mk.focus();
}

// ---- the data of one building
async function napCt(c) {
  const p = { ...c, id: c.goc.split('/').filter(x => x && x !== '..').pop(), doi: doiMoi(), mk: null, bao: '', ban: false, hinh: {} }; try {
    p.ds = await danhSach(chu.khoa, c.goc); try { const d = await docMoi(p.ds.repo); p.Q = JSON.parse(new TextDecoder().decode(await d('kho/quyen.json'))); p.N = docJson(await giai(chu.khoa, await d('kho/qt.bin'), 'qt')).nguoi; } catch (e) { p.Q = await layQuyen(c.goc); p.N = docJson(await lay(chu.khoa, 'qt', c.goc)).nguoi; }
    p.muc = p.ds.cong_trinh.flatMap(x => x.hang_muc); p.opt = p.muc.flatMap((m, i) => m.thiet_ke.map((t, j) => ({ ...t, id: t.mo || i + '-' + j, muc: m.ten }))); p.co3d = p.opt.filter(t => t.mo); p.ten3 = Object.fromEntries(p.co3d.map(t => [t.mo, { ten: t.ten, nhom: t.nhom, con: t.con }]));
  } catch (e) { console.warn(e); p.hong = true; } return p;
}
const cong = (p, id) => id in p.doi.cong ? p.doi.cong[id] : mucCong(p.Q.tk[id]), nguoi = p => [...p.N.filter(n => !p.doi.xoa.has(n.h)), ...p.doi.them], muc = (p, n, id) => !n.h ? n.muc[id] || 0 : (p.doi.xem[n.h] || {})[id] ?? mucTk(n, id);
function datCong(p, id, m) { if (mucCong(p.Q.tk[id]) === m) delete p.doi.cong[id]; else p.doi.cong[id] = m; xong(p); }
function datMuc(p, n, id, m) { if (!n.h) n.muc[id] = m; else { const x = p.doi.xem[n.h] = p.doi.xem[n.h] || {}; if (mucTk(n, id) === m) delete x[id]; else x[id] = m; if (!Object.keys(x).length) delete p.doi.xem[n.h]; } xong(p); }
const xong = p => { p.bao = ''; ve(); }, tong = t => (t.den || []).reduce((s, d) => ({ so: s.so + (d.m ? 0 : d.sl), m: s.m + (d.m || 0), w: s.w + d.w * (d.m || d.sl) }), { so: 0, m: 0, w: 0 }), soDen = t => { const q = tong(t); return so(q.so) + ' đèn' + (q.m ? ', ' + so(q.m, q.m % 1 ? 1 : 0) + ' m đèn dây' : ''); };
const linkKhach = (p, id) => new URL(p.goc + (id ? '?xem=' + id : ''), location.href).href, tomQuyen = (p, t) => { if (!t.mo) return ['Chưa có mô hình 3D']; const m = cong(p, t.mo), n = nguoi(p).filter(x => muc(p, x, t.mo)).length; return m ? [m === 1 ? 'Công khai, chỉ xem' : 'Công khai, được chỉnh', true] : [n ? n + ' tài khoản' : 'Chỉ bạn']; };

// pictures are locked too: opened once, kept while the page is open
async function moHinh(p, id) { const k = await nhapP8(await lay(chu.khoa, 'k-' + id, p.goc)), m = docJson(await lay(k, id + '/ds', p.goc)), t = Object.keys(m).filter(x => x.startsWith('anh/canh-')).sort((a, b) => parseInt(a.slice(9)) - parseInt(b.slice(9)))[/RGBW/.test((p.co3d.find(x => x.mo === id) || {}).loai) ? 1 : 0]; return lay(k, id + '/' + m[t], p.goc); }
function anh(p, id) { const i = tao('span', { class: 'anh' }); (p.hinh[id] = p.hinh[id] || (id === '' ? lay(chu.khoa, p.anh) : moHinh(p, id)).then(b => { const u = URL.createObjectURL(new Blob([b], { type: 'image/webp' })); url.push(u); return u; })).then(u => i.append(tao('img', { src: u, alt: '' }))).catch(e => console.warn(e)); return i; }

/** one row of the rights: name, and the three levels side by side */
function hangQuyen(ten, phu, nay, dat, khong, tat) { return tao('div', { class: 'hang' }, tao('p', {}, tao('b', { text: ten }), phu && tao('small', { text: phu })), tao('div', { class: 'ba', role: 'group', 'aria-label': ten }, ...[khong, 'Chỉ xem', 'Được chỉnh'].map((t, m) => tao('button', { 'aria-pressed': String(nay === m), disabled: tat, text: t, onclick: () => { if (nay !== m) dat(m); } })))); }
const chuThich = () => tao('p', { class: 'phu', text: 'Được chỉnh: đổi màu, dim và lưu cảnh trên máy của người xem. Bản trên link không đổi.' });
function themTk(p, id) {
  const i = tao('input', { type: 'text', id: 'tenTk', maxlength: 40, autocomplete: 'off', spellcheck: 'false', placeholder: 'Ví dụ: Chủ đầu tư', disabled: p.ban }), l = tao('p', { class: 'ql-loi', role: 'alert' });
  return tao('form', { class: 'them', onsubmit: e => { e.preventDefault(); const v = i.value.trim().replace(/\s+/g, ' '); if (v.length < 2) { ghi(l, 'Tên cần ít nhất 2 ký tự.'); return; } if (nguoi(p).some(n => n.ten.toLowerCase() === v.toLowerCase())) { ghi(l, 'Tên này đã có.'); return; } p.mk = null; p.doi.them.push({ ten: v, muc: id ? { [id]: 1 } : {} }); xong(p); $('tenTk').focus(); } }, tao('label', { for: 'tenTk', text: 'Thêm tài khoản' }), tao('div', {}, i, tao('button', { type: 'submit', text: 'Thêm', disabled: p.ban })), l);
}
function guiKhach(p) {
  const M = [...(p.mk || [])].filter(([t]) => p.N.some(n => n.ten === t)); if (!M.length) return null; return tao('section', { class: 'gui', role: 'status' }, tao('h2', { text: 'Gửi cho khách' }), tao('p', { class: 'phu', text: 'Mật khẩu chỉ hiện một lần. Chép ngay trước khi đóng.' }), ...M.map(([t, m]) => { const v = `Link: ${linkKhach(p)}\nTài khoản: ${t}\nMật khẩu: ${m}`, c = tao('code'), b = tao('button', { text: 'Chép', onclick: () => chep(v, b, c) }); c.append(m); return tao('div', {}, tao('b', { text: t }), c, b); }), tao('button', { class: 'dong', text: 'Đã gửi, đóng lại', onclick: () => { p.mk = null; p.bao = ''; ve(); } }));
}
/** one line per person who may open this option: the right, and right below it the link that carries it. A right that is not saved yet has the save button in the place of the link */
function linkQuyen(p, t) {
  const c = cong(p, t.mo), dong = (hang, m, u, on) => { hang.classList.add('co-link'); if (m && on) { const i = tao('input', { type: 'text', readonly: '', value: u, 'aria-label': 'Link', onfocus: () => i.select() }), b = tao('button', { class: 'chinh', text: 'Chép link', disabled: p.ban, onclick: () => chep(u, b) }); hang.append(tao('div', { class: 'lk' }, i, b)); } else if (!on) hang.append(tao('div', { class: 'lk' }, tao('p', { text: 'Chưa có hiệu lực. Lưu để đưa lên link.' }), tao('button', { class: 'chinh', text: 'Lưu quyền này', disabled: p.ban, onclick: () => luu(p) }))); return hang; };
  return tao('section', { class: 'quyen gl' }, tao('h2', { text: 'Link và quyền' }), chuThich(),
    dong(hangQuyen('Ai có link', ['Người lạ không mở được', 'Mở link là xem, không cần tài khoản', 'Mở link là xem và chỉnh, không cần tài khoản'][c], c, m => datCong(p, t.mo, m), 'Riêng tư', p.ban), c, linkKhach(p, t.mo), mucCong(p.Q.tk[t.mo]) === c),
    ...nguoi(p).map(n => { const m = muc(p, n, t.mo), theo = c && c >= m, cu = n.h && mucTk(n, t.mo) === m && !p.doi.moi.has(n.h), h = hangQuyen(n.ten, !n.h ? 'Mới, chưa lưu' : theo ? 'Theo quyền của link công khai' : '', m, x => datMuc(p, n, t.mo, x), 'Không', p.ban); return dong(h, theo ? 0 : m, n.h && linkKhach(p, t.mo) + theTk(n), cu); }),
    nguoi(p).length > 0 && tao('p', { class: 'phu', text: 'Link của tài khoản mở được mọi option tài khoản đó có quyền. Ai giữ link đều vào được. Muốn thu hồi, cấp mật khẩu mới hoặc xóa tài khoản.' }));
}
async function chep(v, nut, chon) { try { await navigator.clipboard.writeText(v); const cu = nut._vi; ghi(nut, 'Đã chép'); setTimeout(() => ghi(nut, cu), 2500); } catch (e) { if (chon) getSelection().selectAllChildren(chon); else prompt('Link', v); } }

// ---- layer 1: buildings
function lopCongTrinh() {
  return [tao('h1', { text: 'Dự án' }), tao('div', { class: 'luoi' }, ...CT.map(p => tao('a', { class: 'the', href: '#/' + p.id }, anh(p, ''), tao('h2', { text: p.ten }), tao('p', { class: 'phu', text: p.noi }), p.hong ? tao('p', { class: 'loi', role: 'alert', text: 'Chưa mở được. Kiểm tra mạng rồi thử lại.' }) : tao('p', { text: p.co3d.length + ' option, ' + p.co3d.filter(t => cong(p, t.mo)).length + ' công khai, ' + nguoi(p).length + ' tài khoản' }))))];
}
// ---- layer 2: options and accounts of one building
function lopOption(p, tab) {
  const chepL = tao('button', { text: 'Chép link khách', onclick: () => chep(linkKhach(p), chepL) }), dau = tao('div', { class: 'dau-ct' }, tao('div', {}, tao('h1', { text: p.ten }), tao('p', { class: 'phu', text: p.noi })), tao('div', { class: 'nut' }, chepL, tao('a', { class: 'chinh', href: linkKhach(p), text: 'Mở trang khách' })));
  const the = tao('nav', { class: 'tab', 'aria-label': 'Mục của dự án' }, tao('a', { href: '#/' + p.id, 'aria-current': tab ? undefined : 'page', text: 'Option' }), tao('a', { href: '#/' + p.id + '/tai-khoan', 'aria-current': tab ? 'page' : undefined, text: 'Tài khoản' })); if (tab) return [dau, the, guiKhach(p), lopTaiKhoan(p)];
  return [dau, the, guiKhach(p), ...p.muc.map(m => tao('section', { class: 'muc' }, tao('h2', { text: m.ten }), ...p.opt.filter(t => t.muc === m.ten).map(t => { const [q, on] = tomQuyen(p, t); return tao('a', { class: 'opt', href: '#/' + p.id + '/' + t.id }, t.mo ? anh(p, t.mo) : tao('span', { class: 'anh' }), tao('span', {}, tao('b', { text: t.ten }), tao('small', { text: soDen(t) + ', ' + so(tong(t).w) + ' W' })), tao('em', { class: on && 'cong', text: q }), nutHinh('m8 4.500 5.500 5.500L8 15.500')); })))];
}
function lopTaiKhoan(p) {
  const N = nguoi(p); return tao('section', { class: 'muc' }, chuThich(), !N.length && tao('p', { class: 'trong', text: 'Chưa có tài khoản nào. Thêm tên khách, rồi chọn quyền cho từng option.' }), ...N.map(n => { const moi = n.h && p.doi.moi.has(n.h); return tao('div', { class: 'tk' }, tao('header', {}, tao('h2', { text: n.ten }), (!n.h || moi) && tao('small', { text: moi ? 'Sẽ cấp mật khẩu mới khi lưu' : 'Mới, chưa lưu' }), tao('div', { class: 'nut' }, n.h && tao('button', { text: moi ? 'Giữ mật khẩu cũ' : 'Mật khẩu mới', disabled: p.ban, onclick: () => { moi ? p.doi.moi.delete(n.h) : p.doi.moi.add(n.h); xong(p); } }), tao('button', { text: 'Xóa', 'aria-label': 'Xóa tài khoản ' + n.ten, disabled: p.ban, onclick: () => { if (n.h) { p.doi.xoa.add(n.h); p.doi.moi.delete(n.h); delete p.doi.xem[n.h]; } else p.doi.them.splice(p.doi.them.indexOf(n), 1); xong(p); } }))), ...p.co3d.map(t => hangQuyen(t.ten, cong(p, t.mo) ? 'Đang công khai' : '', muc(p, n, t.mo), m => datMuc(p, n, t.mo, m), 'Không', p.ban))); }), themTk(p));
}
// ---- layer 3: one option: rights and lamps
function lopQuyen(p, t) {
  const q = tong(t), ben = tao('aside', {}, t.mo && anh(p, t.mo), tao('dl', {}, ...[['Loại thiết kế', t.loai], ['Số lượng', soDen(t)], ['Công suất tối đa', so(q.w) + ' W'], ['Hạng mục', t.muc]].map(([a, b]) => tao('div', {}, tao('dt', { text: a }), tao('dd', { text: b })))), ...(t.ghi || []).map(g => tao('p', { class: 'phu', text: g })));
  const quyen = t.mo ? tao('div', {}, linkQuyen(p, t), themTk(p, t.mo)) : tao('section', { class: 'quyen' }, tao('h2', { text: 'Quyền' }), tao('p', { class: 'trong', text: 'Option này chưa có mô hình 3D nên chưa có gì để chia sẻ.' }));
  const khu = [...new Set((t.den || []).map(d => d.khu || ''))], bang = tao('section', { class: 'den' }, tao('h2', { text: 'Danh sách đèn' }), ...khu.map(k => tao('table', {}, k && tao('caption', { text: k }), tao('thead', {}, tao('tr', {}, ...['Mã', 'Đèn', 'Vị trí', 'Số lượng', 'Mỗi đèn'].map(x => tao('th', { text: x, scope: 'col' })))), tao('tbody', {}, ...t.den.filter(d => (d.khu || '') === k).map(d => tao('tr', {}, tao('td', { text: d.ma }), tao('td', {}, tao('span', { text: d.ten }), tao('small', { text: d.dat })), tao('td', { text: d.vi || '' }), tao('td', { text: d.m ? so(d.m, d.m % 1 ? 1 : 0) + ' m' : String(d.sl) }), tao('td', { text: so(d.w, d.w % 1 ? 1 : 0) + (d.m ? ' W/m' : ' W') })))))), t.nguon && tao('p', { class: 'phu', text: t.nguon }));
  return [tao('div', { class: 'dau-ct' }, tao('div', {}, tao('h1', { text: t.ten })), t.mo && tao('div', { class: 'nut' }, tao('a', { class: 'chinh', href: linkKhach(p, t.mo), text: 'Mở mô hình 3D' }))), guiKhach(p), tao('div', { class: 'cot' }, quyen, ben), bang];
}

// ---- where we are
let nay = null, truoc = ''; const duong = ds => { const d = $('duong'); d.hidden = ds.length < 2; d.textContent = ''; ds.forEach(([t, h], i) => { if (i) d.append(nutHinh('m8 4.500 5.500 5.500L8 15.500')); d.append(tao('a', { href: h, 'aria-current': i === ds.length - 1 ? 'page' : undefined, text: t })); }); };
function ve() {
  if (!chu) return; const [a, b] = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent), p = CT.find(x => x.id === a && !x.hong), t = p && b && b !== 'tai-khoan' ? p.opt.find(x => x.id === b) : null, cuon = truoc === location.hash ? scrollY : 0, net = document.activeElement, viTri = net && noi.contains(net) && net.tagName === 'BUTTON' ? [...noi.querySelectorAll('button')].indexOf(net) : -1, o = $('tenTk') ? $('tenTk').value : ''; nay = p; const giuO = truoc === location.hash; truoc = location.hash;
  noi.className = 'trang'; noi.textContent = ''; noi.append(...(t ? lopQuyen(p, t) : p ? lopOption(p, b === 'tai-khoan') : lopCongTrinh()).filter(Boolean)); duong([['Dự án', '#/'], ...(p ? [[p.ten, '#/' + p.id]] : []), ...(t ? [[t.ten, location.hash]] : p && b === 'tai-khoan' ? [['Tài khoản', location.hash]] : [])]);
  if (giuO && $('tenTk') && !(p && p.doi.them.some(n => n.ten === o.trim().replace(/\s+/g, ' ')))) $('tenTk').value = o; const n = noi.querySelectorAll('button')[viTri]; if (giuO && n) n.focus({ preventScroll: true }); scrollTo(0, cuon); veLuu();
}
function veLuu() {
  const l = $('luu'), p = nay, d = p && coDoi(p.doi); l.hidden = !p || !d && !p.bao; if (l.hidden) return; l.textContent = ''; l.append(tao('p', { role: 'status', id: 'luuBao', text: p.bao || 'Có thay đổi chưa lưu.' })); if (d) l.append(tao('button', { text: 'Bỏ thay đổi', disabled: p.ban, onclick: () => { p.doi = doiMoi(); xong(p); } }), tao('button', { class: 'chinh', text: 'Lưu lên link', disabled: p.ban, onclick: () => luu(p) }));
}
async function luu(p) {
  const mk = new Map(); let kq; p.ban = true; p.bao = 'Đang lưu'; ve(); try { const co = await voiMa(p.ds.repo, () => ghiKho(p.ds.repo, async doc => { kq = await lam(doc, chu, p.doi, p.ten3, mk); return kq.ra; }, 'Update access', x => { if (nay === p && $('luuBao')) ghi($('luuBao'), 'Đang lưu ' + Math.round(x * 100) + ' %'); })); p.ban = false; if (!co) { p.bao = 'Chưa lưu: máy này chưa có mã GitHub nên link vẫn như cũ.'; ve(); return; } p.Q = kq.Q; p.N = kq.N; p.doi = doiMoi(); if (mk.size) p.mk = new Map([...(p.mk || []), ...mk]); p.bao = 'Đã lưu. Khoảng một phút nữa có hiệu lực trên link.'; ve(); if (mk.size && nay === p) noi.querySelector('.gui').scrollIntoView({ block: 'center' }); }
  catch (e) { console.warn(e); p.ban = false; p.bao = e.trung ? 'Tên ' + e.trung + ' đã có. Chọn tên khác.' : e.dong ? 'GitHub đang giới hạn lượt ghi. Đợi vài phút rồi bấm lưu lại.' : e.ma ? 'GitHub chưa nhận thay đổi (mã lỗi ' + e.ma + '). Bấm lưu lại sau ít phút.' : e.name === 'TypeError' ? 'Chưa lưu được. Kiểm tra mạng rồi bấm lưu lại.' : 'Chưa lưu được vì trang đọc dữ liệu bị lỗi. Tải lại trang rồi lưu lại.'; ve(); }
}
async function vao(khoa, pub, d) { chu = { khoa, pub }; CT = await Promise.all(d.cong_trinh.map(napCt)); $('raNgoai').hidden = false; truoc = ''; ve(); }
addEventListener('hashchange', ve); addEventListener('beforeunload', e => { if (CT.some(p => p.ban || coDoi(p.doi) || p.mk)) e.preventDefault(); });
$('raNgoai').onclick = async () => { if (CT.some(p => p.ban || coDoi(p.doi)) && !confirm(ngu() === 'en' ? 'There are unsaved changes. Sign out?' : 'Có thay đổi chưa lưu. Vẫn đăng xuất?')) return; await ra(); chu = null; CT = []; url.forEach(u => URL.revokeObjectURL(u)); url = []; dangNhap(); };
const veNgu = () => { for (const b of $('ngu').children) b.setAttribute('aria-pressed', String(b.dataset.ng === ngu())); }; $('ngu').onclick = e => { const b = e.target.closest('button'); if (b) { doiNgu(b.dataset.ng); veNgu(); ve(); } };
napTu({ 'Mặt tiền': 'Facade' }); sua(document.body, true); veNgu();
try { const q = await dangGiu(); if (!q) dangNhap(); else { const k = await layKhoa(); if (k.pub !== q.pub) { await ra(); dangNhap(); } else await vao(q.khoa, q.pub, await danhSach(q.khoa)); } } catch (e) { console.warn(e); dangNhap('Chưa mở được. Kiểm tra mạng rồi thử lại.'); }
