// The owner's front page. kho/ds.bin (locked) says which buildings there are; everything else is read from each building's own page, so there is one place for the truth. Visitors never need this page and learn nothing from it.
import { layKhoa, mo, giu, dangGiu, ra, danhSach, lay, layQuyen } from './khoa.js'; import { ghi, sua, ngu, doiNgu } from './ngu.js'; import { tao } from './gh.js'; import { bangCua } from './quan_ly.js';
const $ = i => document.getElementById(i), noi = $('noi'); let anh = [];
function dangNhap(nhac) {
  $('raNgoai').hidden = true; noi.className = 'vao'; noi.textContent = ''; const loi = tao('p', { class: 'ql-loi', role: 'alert', text: nhac || '' }), mk = tao('input', { type: 'password', id: 'mk', autocomplete: 'current-password', required: true }), nho = tao('input', { type: 'checkbox', id: 'nho' }), nut = tao('button', { class: 'chinh', type: 'submit', text: 'Đăng nhập' });
  noi.append(tao('form', { onsubmit: async e => {
    e.preventDefault(); if (nut.disabled) return; nut.disabled = true; ghi(loi, ''); ghi(nut, 'Đang mở'); try { const k = await layKhoa(), khoa = await mo(k, mk.value); if (!khoa) { ghi(loi, 'Mật khẩu chưa đúng.'); mk.select(); return; } const d = await danhSach(khoa); await giu(khoa, k.pub, nho.checked); await veDs(khoa, k.pub, d); }
    catch (x) { console.warn(x); ghi(loi, 'Chưa mở được. Kiểm tra mạng rồi thử lại.'); } finally { nut.disabled = false; ghi(nut, 'Đăng nhập'); }
  } }, tao('h1', { text: 'Đăng nhập' }), tao('p', { text: 'Trang này dành cho chủ trang. Khách xem công trình bằng link riêng đã nhận.' }), tao('input', { type: 'text', name: 'username', value: 'LK Facade Studio', autocomplete: 'username', hidden: true }), tao('label', { for: 'mk', text: 'Mật khẩu' }), mk, loi, tao('label', { class: 'ql-nho' }, nho, tao('span', { text: 'Luôn đăng nhập trên máy này' })), nut)); mk.focus();
}
async function hang(khoa, pub, c) {
  const h = tao('article', { class: 'ct' }), hinh = tao('a', { class: 'anh', href: c.goc, tabindex: '-1', 'aria-hidden': 'true' }), ben = tao('div'); h.append(hinh, ben); ben.append(tao('h2', { text: c.ten }), tao('p', { class: 'noi', text: c.noi }));
  lay(khoa, c.anh).then(b => { const u = URL.createObjectURL(new Blob([b], { type: 'image/webp' })); anh.push(u); hinh.append(tao('img', { src: u, alt: '' })); }).catch(e => console.warn(e));
  try {
    const [ds, q0] = await Promise.all([danhSach(khoa, c.goc), layQuyen(c.goc)]); let quyen = q0; const cua = ds.cong_trinh, tk = cua.flatMap(x => x.hang_muc.flatMap(m => m.thiet_ke)), dau = tk.find(t => t.mo), ul = tao('ul'), cong = t => !!(t.mo && quyen.tk[t.mo] && quyen.tk[t.mo].khoa);
    const veUl = () => { ul.textContent = ''; for (const x of cua) for (const m of x.hang_muc) { const co = m.thiet_ke.filter(t => t.mo); if (!co.length) ul.append(tao('li', {}, tao('span', { text: m.ten }), tao('span', { text: 'Chưa có mô hình 3D' }))); for (const t of co) ul.append(tao('li', {}, tao('span', { text: t.ten }), tao('span', { class: cong(t) && 'cong', text: cong(t) ? 'Công khai' : 'Riêng tư' }))); } }; veUl();
    const bang = qt => bangCua({ ds, quyen, khoa, pub, goc: c.goc, qt, khiDoi: q => { quyen = q; veUl(); } }), link = c.goc + (dau ? '?xem=' + dau.mo : ''); hinh.href = link; ben.append(ul, tao('div', { class: 'nut' }, tao('a', { class: 'chinh', href: link, text: 'Mở công trình' }), tao('button', { text: 'Quyền xem và tài khoản', onclick: () => bang(true) }), tao('button', { text: 'Danh sách đèn', onclick: () => bang(false) })));
  } catch (e) { console.warn(e); ben.append(tao('p', { class: 'loi', role: 'alert', text: 'Chưa mở được. Kiểm tra mạng rồi thử lại.' })); } return h;
}
async function veDs(khoa, pub, d) { const hs = await Promise.all(d.cong_trinh.map(c => hang(khoa, pub, c))); noi.className = 'ds'; noi.textContent = ''; noi.append(tao('h1', { text: 'Công trình của tôi' }), ...hs); $('raNgoai').hidden = false; }
$('raNgoai').onclick = async () => { await ra(); anh.forEach(u => URL.revokeObjectURL(u)); anh = []; dangNhap(); };
const veNgu = () => { for (const b of $('ngu').children) b.setAttribute('aria-pressed', String(b.dataset.ng === ngu())); }; $('ngu').onclick = e => { const b = e.target.closest('button'); if (b) { doiNgu(b.dataset.ng); veNgu(); } };
sua(document.body, true); veNgu();
try { const q = await dangGiu(); if (!q) dangNhap(); else { const k = await layKhoa(); if (k.pub !== q.pub) { await ra(); dangNhap(); } else await veDs(q.khoa, q.pub, await danhSach(q.khoa)); } } catch (e) { console.warn(e); dangNhap('Chưa mở được. Kiểm tra mạng rồi thử lại.'); }
