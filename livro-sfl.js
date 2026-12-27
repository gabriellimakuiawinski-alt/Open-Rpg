/* Leitor exclusivo do Search For Light: só abre para quem participa de uma campanha SFL (livro-sfl.html?camp=<id>). Para atualizar o conteúdo, só substituir livros/sfl.pdf.
   PDF.js local, carregado apenas nesta página; numPages, sumário e destinos vêm do próprio PDF. */
import { getDocument, GlobalWorkerOptions } from './libs/pdfjs-dist@5.6.205/legacy/build/pdf.min.mjs';

const LIB = new URL('./libs/pdfjs-dist@5.6.205/', import.meta.url);
const PDF = new URL('./livros/sfl.pdf', import.meta.url);
GlobalWorkerOptions.workerSrc = new URL('legacy/build/pdf.worker.min.mjs', LIB).href;
const el = id => document.getElementById(id);
const pg = el('pg'), n = el('n'), cap = el('cap'), prev = el('prev'), next = el('next'),
  wrap = el('wrap'), sheet = el('sheet'), links = el('links'), zoom = el('zoom'), status = el('status');
let doc, page = 1, task, request = 0, zoomed = false, activePdfPage, resizeTimer;
const clamp = value => Math.max(1, Math.min(doc.numPages, Math.round(Number(value)) || 1));

async function destination(dest) {
  const d = typeof dest === 'string' ? await doc.getDestination(dest) : dest;
  if (!Array.isArray(d) || !d.length) return null;
  const ref = d[0];
  if (Number.isInteger(ref)) return ref + 1;
  return ref ? (await doc.getPageIndex(ref)) + 1 : null;
}

function controls() {
  n.value = page; n.max = doc.numPages;
  prev.disabled = page <= 1; next.disabled = page >= doc.numPages;
  n.disabled = zoom.disabled = false;
  el('total').textContent = '/ ' + doc.numPages;
  el('open').href = PDF.href + '#page=' + page;
  const opts = Array.from(cap.options).filter(o => Number(o.value) <= page && o.value);
  opts.sort((a, b) => Number(a.value) - Number(b.value));
  cap.value = opts.at(-1)?.value || '';
}

async function createLinks(p, viewport, id) {
  const annotations = await p.getAnnotations({intent: 'display'});
  if (id !== request) return;
  const frag = document.createDocumentFragment();
  for (const a of annotations) {
    if (a.subtype !== 'Link' || !a.rect) continue;
    const rect = viewport.convertToViewportRectangle(a.rect);
    const x = Math.min(rect[0], rect[2]), y = Math.min(rect[1], rect[3]);
    const link = document.createElement('a');
    if (a.dest) {
      const target = await destination(a.dest).catch(() => null);
      if (!target || target < 1 || target > doc.numPages) continue;
      link.href = '#p=' + target;
      link.setAttribute('aria-label', 'Ir para a página ' + target);
      link.addEventListener('click', e => { e.preventDefault(); go(target); });
    } else if (a.url) {
      let url; try { url = new URL(a.url); } catch { continue; }
      if (!['https:', 'http:', 'mailto:'].includes(url.protocol)) continue;
      link.href = url.href; link.target = '_blank'; link.rel = 'noopener noreferrer';
      link.setAttribute('aria-label', url.href);
    } else continue;
    link.style.left = 100 * x / viewport.width + '%';
    link.style.top = 100 * y / viewport.height + '%';
    link.style.width = 100 * Math.abs(rect[2] - rect[0]) / viewport.width + '%';
    link.style.height = 100 * Math.abs(rect[3] - rect[1]) / viewport.height + '%';
    frag.append(link);
  }
  if (id === request) links.replaceChildren(frag);
}

async function go(value, scroll = true) {
  if (!doc) return;
  const id = ++request;
  page = clamp(value); controls();
  history.replaceState(null, '', '#p=' + page);
  if (scroll) { window.scrollTo(0, 0); wrap.scrollLeft = 0; }
  links.replaceChildren();
  status.textContent = 'Carregando página ' + page + '…';
  const requested = page, oldTask = task;
  if (oldTask) {
    oldTask.cancel();
    try { await oldTask.promise; } catch { /* renderização anterior cancelada */ }
  }
  if (id !== request) return;
  try {
    const p = await doc.getPage(requested);
    if (id !== request) return;
    const original = p.getViewport({scale: 1});
    const cssWidth = Math.max(1, sheet.clientWidth);
    // Evita canvas enormes no celular. Mantém aproximadamente 2x a largura visível.
    const maxWidth = Math.min(2400, cssWidth * Math.min(2, window.devicePixelRatio || 1));
    const viewport = p.getViewport({scale: maxWidth / original.width});
    if (activePdfPage && activePdfPage !== p) activePdfPage.cleanup();
    activePdfPage = p;
    pg.width = Math.ceil(viewport.width); pg.height = Math.ceil(viewport.height);
    pg.style.aspectRatio = viewport.width + ' / ' + viewport.height;
    pg.setAttribute('aria-label', 'Página ' + requested + ' do Livro do Jogador');
    task = p.render({canvas: pg, viewport});
    await task.promise;
    if (id !== request) return;
    task = null;
    status.textContent = 'Página ' + requested + ' de ' + doc.numPages + ' · Para pesquisar ou selecionar texto, use Abrir PDF.';
    await createLinks(p, viewport, id);
  } catch (error) {
    if (id !== request || error?.name === 'RenderingCancelledException') return;
    status.textContent = 'Não foi possível exibir esta página. Use Abrir PDF ou tente novamente.';
    console.warn('Leitor SFL:', error);
  }
}

async function outline() {
  const items = await doc.getOutline();
  const entries = [];
  async function walk(list, depth = 0) {
    for (const item of list || []) {
      const p = item.dest ? await destination(item.dest).catch(() => null) : null;
      if (p && p >= 1 && p <= doc.numPages) entries.push({p, title: '— '.repeat(depth) + (item.title || 'Página ' + p)});
      await walk(item.items, depth + 1);
    }
  }
  await walk(items);
  const opts = document.createDocumentFragment();
  const first = document.createElement('option'); first.value = ''; first.textContent = entries.length ? 'Escolher seção' : 'PDF sem sumário navegável'; opts.append(first);
  for (const e of entries) {
    const op = document.createElement('option'); op.value = String(e.p); op.textContent = e.title + ' (p. ' + e.p + ')'; opts.append(op);
  }
  cap.replaceChildren(opts); cap.disabled = !entries.length; controls();
}
prev.onclick = () => go(page - 1); next.onclick = () => go(page + 1);
n.onchange = () => go(n.value); cap.onchange = () => { if (cap.value) go(cap.value); };
zoom.onclick = () => { zoomed = wrap.classList.toggle('zoom'); zoom.setAttribute('aria-pressed', String(zoomed)); zoom.textContent = zoomed ? 'Reduzir' : 'Ampliar'; go(page, false); };
document.addEventListener('keydown', e => {
  if (!doc || ['INPUT', 'SELECT', 'BUTTON', 'A'].includes(e.target.tagName)) return;
  if (e.key === 'ArrowLeft') go(page - 1);
  if (e.key === 'ArrowRight') go(page + 1);
});
window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => go(page, false), 180); });
window.addEventListener('hashchange', () => go(new URLSearchParams(location.hash.slice(1)).get('p') || 1));

/* a campanha precisa ser SFL e a pessoa precisa participar dela (o RLS só devolve campanhas de quem participa) */
async function liberado() {
  const nega = t => { el('aviso').textContent = t; return false; };
  const db = window.Mesa && window.Mesa.db, camp = new URLSearchParams(location.search).get('camp');
  if (!db) return nega('Não consegui carregar o login. Confira a internet.');
  if (!camp) return nega('Abra o livro pela sua campanha de Search For Light.');
  const u = await window.Mesa.exigirLogin();
  const [c, m] = await Promise.all([db.from('campanhas').select('sistema').eq('id', camp).maybeSingle(), db.from('campanha_membros').select('user_id').eq('campanha_id', camp).eq('user_id', u.id)]);
  if (!c.data || c.data.sistema !== 'sfl' || !(m.data || []).length) return nega('Este livro só abre em campanhas de Search For Light.');
  el('aviso').hidden = true; el('leitor').hidden = el('open').hidden = el('baixar').hidden = false;
  el('open').href = el('baixar').href = PDF.href;
  return true;
}

async function start() {
  try { if (!await liberado()) return; } catch (error) { el('aviso').textContent = 'Não consegui conferir a campanha. Recarregue a página.'; console.warn('Leitor SFL:', error); return; }
  try {
    const loader = getDocument({
      url: PDF.href, disableAutoFetch: true, disableStream: true, rangeChunkSize: 65536,
      standardFontDataUrl: new URL('standard_fonts/', LIB).href,
      wasmUrl: new URL('wasm/', LIB).href, iccUrl: new URL('iccs/', LIB).href,
      isEvalSupported: false
    });
    doc = await loader.promise;
    go(new URLSearchParams(location.hash.slice(1)).get('p') || 1, false);
    // Metadados e índice não bloqueiam a primeira página.
    doc.getMetadata().then(({info}) => {
      if (typeof info?.Title === 'string' && info.Title.trim()) {
        el('bookTitle').textContent = info.Title.trim();
        document.title = info.Title.trim();
      }
    }).catch(() => {});
    outline().catch(() => { cap.options[0].textContent = 'Sumário indisponível'; });
  } catch (error) {
    status.textContent = 'Não foi possível abrir o livro no leitor. Use Abrir PDF ou Baixar.';
    console.warn('Leitor SFL:', error);
  }
}
start();
