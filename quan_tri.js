// Who may do what with a design. Levels: 0 nothing, 1 look only, 2 also change colours, dim and keep scenes on the own device (never the published version).
// The public level stands in kho/quyen.json (key there = public, chi = look only); the level of an account in kho/qt.bin (xem, chi) and in the file of that account.
import { giai, docJson, khoaLai, nhapP8, capMoi, capMk, goiTk, soTk, b64 } from './khoa.js?v=62caa143fa';
const chu8 = b => new TextDecoder().decode(b);
export const doiMoi = () => ({ cong: {}, xem: {}, them: [], xoa: new Set(), moi: new Set() }), coDoi = d => Object.keys(d.cong).length + Object.keys(d.xem).length + d.them.length + d.xoa.size + d.moi.size > 0;
export const mucCong = t => !t || !t.khoa ? 0 : t.chi ? 1 : 2, mucTk = (n, id) => !n.xem.includes(id) ? 0 : (n.chi || []).includes(id) ? 1 : 2;
const datMuc = (n, id, m) => { n.xem = n.xem.filter(x => x !== id); n.chi = (n.chi || []).filter(x => x !== id); if (m) n.xem.push(id); if (m === 1) n.chi.push(id); };

/** the changes of the owner put on top of the newest files; gives the files to write. doi: cong {id: level}, xem {account: {id: level}}, them [{ten, muc: {id: level}}]. mk: Map(account name -> new password), filled here */
export async function lam(doc, chu, doi, ten, mk) {
  mk.clear(); const K = async t => { const b = await doc('kho/' + t); if (!b) throw new Error('thieu ' + t); return b; }, Q = JSON.parse(chu8(await K('quyen.json'))), N = docJson(await giai(chu.khoa, await K('qt.bin'), 'qt')).nguoi, ra = new Map(), xoay = new Set(), ghiTk = new Set();
  const p8 = {}, khoaCua = async id => p8[id] = p8[id] || await giai(chu.khoa, await K('k-' + id + '.bin'), 'k-' + id);
  for (const id in doi.cong) { const t = Q.tk[id], m = doi.cong[id]; if (!t || mucCong(t) === m) continue; if (!m) { delete t.khoa; delete t.chi; xoay.add(id); } else { t.khoa = t.khoa || '?'; if (m === 1) t.chi = true; else delete t.chi; } }
  for (const h of doi.xoa) { const j = N.findIndex(n => n.h === h); if (j < 0) continue; N[j].xem.forEach(id => xoay.add(id)); N.splice(j, 1); if (await doc('kho/nguoi/' + h + '.json')) ra.set('kho/nguoi/' + h + '.json', null); }
  for (const n of N) {
    if (doi.moi.has(n.h)) { n.xem.forEach(id => xoay.add(id)); const c = await capMk(); n.muoi = c.muoi; n.khoa = c.khoa; mk.set(n.ten, c.mk); ghiTk.add(n.h); }
    const x = doi.xem[n.h]; for (const id in x || {}) if (Q.tk[id] && mucTk(n, id) !== x[id]) { if (!x[id]) xoay.add(id); datMuc(n, id, x[id]); ghiTk.add(n.h); }
  }
  for (const t of doi.them) { const h = await soTk(t.ten); if (N.some(n => n.h === h)) throw Object.assign(new Error('trung'), { trung: t.ten }); const c = await capMk(), n = { h, ten: t.ten, muoi: c.muoi, khoa: c.khoa, xem: [], chi: [] }; for (const id in t.muc) if (Q.tk[id]) datMuc(n, id, t.muc[id]); N.push(n); mk.set(t.ten, c.mk); ghiTk.add(h); }
  // somebody lost sight of a design that is not public: new keys, and everything in it is locked again
  for (const id of xoay) { if (Q.tk[id].khoa) continue; const cuK = await nhapP8(await khoaCua(id)), moi = await capMoi(), lai = async t => { ra.set('kho/' + t + '.bin', await khoaLai(moi.pub, await giai(cuK, await K(t + '.bin'), t), t)); }, m = docJson(await giai(cuK, await K(id + '/ds.bin'), id + '/ds'));
    await Promise.all([id + '/ds', 'canh-' + id, ...new Set(Object.values(m).map(x => id + '/' + x))].map(lai)); p8[id] = moi.p8; Q.tk[id].pub = moi.pub; ra.set('kho/k-' + id + '.bin', await khoaLai(chu.pub, moi.p8, 'k-' + id)); N.forEach(n => { if (n.xem.includes(id)) ghiTk.add(n.h); }); }
  for (const id in Q.tk) { const t = Q.tk[id]; if (t.khoa) Object.assign(t, { khoa: b64(await khoaCua(id)) }, ten[id]); else Q.tk[id] = { pub: t.pub }; }
  for (const n of N) if (ghiTk.has(n.h)) ra.set('kho/nguoi/' + n.h + '.json', await goiTk(n, await Promise.all(n.xem.map(async id => ({ id, ...ten[id], khoa: b64(await khoaCua(id)), chi: mucTk(n, id) === 1 || undefined })))));
  ra.set('kho/quyen.json', JSON.stringify(Q)); ra.set('kho/qt.bin', await khoaLai(chu.pub, new TextEncoder().encode(JSON.stringify({ nguoi: N })), 'qt')); return { ra, Q, N };
}
