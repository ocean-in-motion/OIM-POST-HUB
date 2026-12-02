// OIM SOCIAL HUB — photo editor, text cards and caption styling
// Everything happens in this browser; the finished photo is saved as a high-quality JPEG.
'use strict';
(function () {
  // ================= caption styling (Unicode "styled letters") =================
  // Social apps can't carry real bold/underline/fonts in captions, so these swap letters for look-alike characters.
  const RANGES = {
    bold:       { A: 0x1D5D4, a: 0x1D5EE, d: 0x1D7EC },
    italic:     { A: 0x1D608, a: 0x1D622 },
    bolditalic: { A: 0x1D63C, a: 0x1D656 },
    serifbold:  { A: 0x1D400, a: 0x1D41A, d: 0x1D7CE },
    script:     { A: 0x1D4D0, a: 0x1D4EA },
    mono:       { A: 0x1D670, a: 0x1D68A, d: 0x1D7F6 },
  };
  const COMBINE = { underline: '̲', strike: '̶' };
  function plain(text) {
    return [...String(text).normalize('NFKC')].filter(c => c !== '̲' && c !== '̶').join('');
  }
  function style(text, kind) {
    const t = plain(text);
    if (kind === 'plain') return t;
    if (COMBINE[kind]) return [...t].map(c => (/\s/.test(c) ? c : c + COMBINE[kind])).join('');
    const r = RANGES[kind]; if (!r) return t;
    return [...t].map(c => {
      const n = c.codePointAt(0);
      if (n >= 65 && n <= 90) return String.fromCodePoint(r.A + n - 65);
      if (n >= 97 && n <= 122) return String.fromCodePoint(r.a + n - 97);
      if (n >= 48 && n <= 57 && r.d) return String.fromCodePoint(r.d + n - 48);
      return c;
    }).join('');
  }
  const hasStyled = text => /[\u{1D400}-\u{1D7FF}]|̲|̶/u.test(String(text));

  // ================= photo editor =================
  const FONTS = [
    ['Clean', 'Inter, "Segoe UI", system-ui, -apple-system, Helvetica, Arial, sans-serif'],
    ['Bold block', 'Impact, "Arial Black", "Helvetica Neue", sans-serif'],
    ['Heavy', '"Arial Black", "Segoe UI Black", Arial, sans-serif'],
    ['Classic serif', 'Georgia, "Times New Roman", serif'],
    ['Elegant', '"Didot", "Bodoni 72", "Bodoni MT", Georgia, serif'],
    ['Script', '"Brush Script MT", "Segoe Script", "Snell Roundhand", cursive'],
    ['Handwritten', '"Bradley Hand", "Segoe Print", "Comic Sans MS", cursive'],
    ['Rounded', '"Arial Rounded MT Bold", "Trebuchet MS", "Verdana", sans-serif'],
    ['Typewriter', '"Courier New", Courier, monospace'],
    ['Futura', 'Futura, "Century Gothic", "Trebuchet MS", sans-serif'],
  ];
  const ASPECTS = [['orig', 'Original'], ['1:1', 'Square 1:1'], ['4:5', 'Portrait 4:5'], ['9:16', 'Story 9:16'], ['16:9', 'Wide 16:9'], ['1.91:1', 'Link 1.91:1']];
  const CARD_BGS = [['#3DBCCA', '#1f6f7a'], ['#14212b', '#2a3c4a'], ['#ffffff', '#eef3f6'], ['#F28C6B', '#d94f6b'], ['#8B7CF6', '#4b3fb8'], ['#F5B841', '#f28c6b'], ['#000000', '#000000'], ['#fdf6ec', '#f3e3cb']];
  const MAX_LONG = 3000, MAX_BYTES = 4.8 * 1048576; // X's photo limit is 5 MB, so every app can take the same file

  const newText = (o = {}) => ({ text: 'Your text', font: 0, size: 0.08, color: '#ffffff', bold: true, italic: false, underline: false, align: 'center', bg: 'none', bgColor: '#000000', shadow: true, x: 0.5, y: 0.5, ...o });
  const defaults = card => ({ aspect: card ? '4:5' : 'orig', zoom: 1, panX: 0, panY: 0, rot: 0, flip: false, adj: { b: 100, c: 100, s: 100, w: 0 }, texts: card ? [newText({ text: 'Your message here', size: 0.085, y: 0.45 })] : [], card: card ? { bg1: CARD_BGS[0][0], bg2: CARD_BGS[0][1] } : null });
  const clone = o => JSON.parse(JSON.stringify(o));

  function outSize(st, src) {
    let rw = 1080, rh = 1350;
    if (src) { rw = st.rot % 180 ? src.height : src.width; rh = st.rot % 180 ? src.width : src.height; }
    let ratio;
    if (st.aspect === 'orig') ratio = rw / rh; else { const [a, b] = st.aspect.split(':').map(Number); ratio = a / b; }
    const long = src ? Math.min(MAX_LONG, Math.max(rw, rh)) : 2160;
    return ratio >= 1 ? [long, Math.round(long / ratio)] : [Math.round(long * ratio), long];
  }
  // Draws the whole photo at W×H. Returns text boxes (for clicking/dragging text).
  function render(ctx, W, H, st, src) {
    ctx.save();
    ctx.clearRect(0, 0, W, H);
    if (st.card) { const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, st.card.bg1); g.addColorStop(1, st.card.bg2); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
    else { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); }
    if (src) {
      const rw = st.rot % 180 ? src.height : src.width, rh = st.rot % 180 ? src.width : src.height;
      const sc = Math.max(W / rw, H / rh) * st.zoom, dw = rw * sc, dh = rh * sc;
      const ox = (W - dw) / 2 + st.panX * Math.max(0, (dw - W) / 2), oy = (H - dh) / 2 + st.panY * Math.max(0, (dh - H) / 2);
      ctx.save();
      ctx.filter = `brightness(${st.adj.b}%) contrast(${st.adj.c}%) saturate(${st.adj.s}%)`;
      ctx.translate(ox + dw / 2, oy + dh / 2); ctx.rotate(st.rot * Math.PI / 180); if (st.flip) ctx.scale(-1, 1);
      const [iw, ih] = st.rot % 180 ? [dh, dw] : [dw, dh];
      ctx.drawImage(src, -iw / 2, -ih / 2, iw, ih);
      ctx.restore();
      if (st.adj.w) { ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = st.adj.w > 0 ? `rgba(255,150,40,${st.adj.w / 100 * 0.55})` : `rgba(40,120,255,${-st.adj.w / 100 * 0.55})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
    }
    const boxes = [];
    st.texts.forEach((t, i) => {
      const px = Math.max(8, t.size * Math.min(W, H) * 1.25);
      ctx.font = `${t.italic ? 'italic ' : ''}${t.bold ? '700' : '400'} ${px}px ${FONTS[t.font][1]}`;
      ctx.textBaseline = 'middle'; ctx.textAlign = t.align;
      // wrap long lines so text never runs off the edge
      const maxLine = W * 0.88, lines = [];
      for (const raw of String(t.text || ' ').split('\n')) {
        let cur = '';
        for (const w of raw.split(/(\s+)/)) {
          const next = cur + w;
          if (cur.trim() && ctx.measureText(next.trimEnd()).width > maxLine) { lines.push(cur.trimEnd()); cur = w.trimStart(); }
          else cur = next;
        }
        lines.push(cur);
      }
      const lh = px * 1.22;
      const widths = lines.map(l => ctx.measureText(l || ' ').width), maxW = Math.max(...widths);
      const cx = t.x * W, cy = t.y * H, top = cy - (lines.length * lh) / 2;
      const left = t.align === 'left' ? cx : t.align === 'right' ? cx - maxW : cx - maxW / 2;
      const pad = px * 0.35;
      if (t.bg === 'box') { ctx.fillStyle = t.bgColor; roundRect(ctx, left - pad, top - pad * 0.6, maxW + pad * 2, lines.length * lh + pad * 1.2, pad * 0.6); ctx.fill(); }
      lines.forEach((l, k) => {
        const y = top + lh * (k + 0.5);
        ctx.save();
        if (t.shadow && t.bg !== 'box') { ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = px * 0.18; ctx.shadowOffsetY = px * 0.04; }
        ctx.fillStyle = t.color; ctx.fillText(l, cx, y);
        ctx.restore();
        if (t.underline && l.trim()) {
          const w = widths[k], x0 = t.align === 'left' ? cx : t.align === 'right' ? cx - w : cx - w / 2;
          ctx.fillStyle = t.color; ctx.fillRect(x0, y + px * 0.42, w, Math.max(2, px * 0.06));
        }
      });
      boxes.push({ i, x: left - pad, y: top - pad, w: maxW + pad * 2, h: lines.length * lh + pad * 2 });
    });
    ctx.restore();
    return boxes;
  }
  function roundRect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

  async function exportJpeg(st, src) {
    let [W, H] = outSize(st, src), q = 0.93, blob;
    for (let i = 0; i < 12; i++) {
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      render(c.getContext('2d'), W, H, st, src);
      blob = await new Promise(r => c.toBlob(r, 'image/jpeg', q));
      if (blob.size <= MAX_BYTES) return { blob, w: W, h: H };
      if (q > 0.84) q -= 0.03; else { W = Math.round(W * 0.88); H = Math.round(H * 0.88); }
    }
    return { blob, w: W, h: H };
  }

  // ---------- the editor window ----------
  let ed = null;
  function build() {
    if (document.getElementById('editor')) return;
    const el = document.createElement('div');
    el.className = 'overlay'; el.id = 'editor';
    el.innerHTML = `<div class="modal editor">
      <div class="edhead"><h2 id="edTitle">Edit photo</h2><span class="spacer"></span><button class="btn" id="edCancel" type="button">Cancel</button><button class="btn primary" id="edSave" type="button">Save photo</button></div>
      <div class="edbody">
        <div class="edstage" id="edStage"><canvas id="edCanvas"></canvas><div class="edhint" id="edHint">Drag the photo to move it · drag text to place it</div></div>
        <div class="edside">
          <div class="tabs" id="edTabs"><button data-t="crop" class="on" type="button">Crop</button><button data-t="adjust" type="button">Adjust</button><button data-t="text" type="button">Text</button><button data-t="bg" type="button">Background</button></div>
          <div data-pane="crop">
            <label class="f">Shape</label><div class="edgrid" id="edAspect">${ASPECTS.map(([v, l]) => `<button type="button" data-v="${v}">${l}</button>`).join('')}</div>
            <label class="f" style="margin-top:12px">Zoom</label><input type="range" id="edZoom" min="1" max="4" step="0.01">
            <div class="row" style="gap:6px;margin-top:12px"><button class="btn small" type="button" id="edRotL">⟲ Rotate</button><button class="btn small" type="button" id="edRotR">Rotate ⟳</button><button class="btn small" type="button" id="edFlip">⇋ Flip</button><button class="btn small ghost" type="button" id="edCenter">Re-center</button></div>
            <p class="small muted" style="margin:12px 0 0">Instagram takes shapes from Portrait 4:5 to Wide 1.91:1. Story 9:16 gets cropped in the feed.</p>
          </div>
          <div data-pane="adjust" class="hidden">
            ${[['b', 'Brightness', 50, 150], ['c', 'Contrast', 50, 150], ['s', 'Saturation', 0, 200], ['w', 'Warmth', -100, 100]].map(([k, l, a, b]) => `<label class="f" style="margin-top:8px">${l} <span class="muted" data-val="${k}"></span></label><input type="range" data-adj="${k}" min="${a}" max="${b}" step="1">`).join('')}
            <button class="btn small ghost" type="button" id="edAdjReset" style="margin-top:10px;padding-left:0">Reset adjustments</button>
          </div>
          <div data-pane="text" class="hidden">
            <div class="row" style="gap:6px"><button class="btn small primary" type="button" id="edAddText">+ Add text</button><div id="edLayers" class="row" style="gap:4px"></div></div>
            <div id="edTextBox" class="hidden" style="margin-top:12px">
              <textarea id="edText" rows="3"></textarea>
              <div class="row" style="gap:6px;margin-top:8px">
                <select id="edFont" style="flex:1">${FONTS.map(([n, f], i) => `<option value="${i}" style="font-family:${f.replace(/"/g, '&quot;')}">${n}</option>`).join('')}</select>
                <input type="color" id="edColor" title="Text color" class="swatchin">
              </div>
              <div class="row" style="gap:4px;margin-top:8px">
                <button type="button" class="tbtn" id="edB" title="Bold"><b>B</b></button><button type="button" class="tbtn" id="edI" title="Italic"><i>I</i></button><button type="button" class="tbtn" id="edU" title="Underline"><u>U</u></button>
                <span class="sep"></span>
                <button type="button" class="tbtn" data-al="left" title="Align left">⇤</button><button type="button" class="tbtn" data-al="center" title="Center">≡</button><button type="button" class="tbtn" data-al="right" title="Align right">⇥</button>
                <span class="sep"></span>
                <button type="button" class="tbtn" id="edBox" title="Box behind text">▣</button><input type="color" id="edBoxColor" title="Box color" class="swatchin sm">
                <button type="button" class="tbtn" id="edShadow" title="Soft shadow">◐</button>
              </div>
              <div class="edswatches" id="edSwatches"></div>
              <label class="f" style="margin-top:10px">Size</label><input type="range" id="edSize" min="0.02" max="0.25" step="0.002">
              <button class="btn small ghost danger" type="button" id="edDelText" style="margin-top:8px;padding-left:0">Remove this text</button>
            </div>
            <p class="small muted" id="edTextHint" style="margin:10px 0 0">Click <b>Add text</b>, then drag it on the photo.</p>
          </div>
          <div data-pane="bg" class="hidden">
            <p class="small muted" style="margin:0 0 8px" id="edBgNote">Background for this text card:</p>
            <div class="edswatches big" id="edBgs">${CARD_BGS.map(([a, b], i) => `<button type="button" data-bg="${i}" style="background:linear-gradient(135deg,${a},${b})"></button>`).join('')}</div>
            <div class="row" style="gap:8px;margin-top:10px"><label class="small">From <input type="color" id="edBg1" class="swatchin"></label><label class="small">To <input type="color" id="edBg2" class="swatchin"></label></div>
          </div>
        </div>
      </div></div>`;
    document.body.appendChild(el);
  }
  const $e = id => document.getElementById(id);
  const SWATCH = ['#ffffff', '#000000', '#3DBCCA', '#14212b', '#F28C6B', '#F5B841', '#8B7CF6', '#e63946', '#2a9d8f', '#ffd6e0'];

  function draw() {
    const c = $e('edCanvas'), stage = $e('edStage');
    const [W, H] = outSize(ed.st, ed.src);
    const sc = Math.min((stage.clientWidth - 24) / W, (stage.clientHeight - 48) / H);
    const dpr = window.devicePixelRatio || 1;
    c.style.width = Math.round(W * sc) + 'px'; c.style.height = Math.round(H * sc) + 'px';
    c.width = Math.round(W * sc * dpr); c.height = Math.round(H * sc * dpr);
    ed.boxes = render(c.getContext('2d'), c.width, c.height, ed.st, ed.src).map(b => ({ ...b, x: b.x / dpr, y: b.y / dpr, w: b.w / dpr, h: b.h / dpr }));
    if (ed.sel !== null && ed.boxes[ed.sel]) {
      const b = ed.boxes[ed.sel], x = c.getContext('2d');
      x.save(); x.scale(dpr, dpr); x.strokeStyle = '#3DBCCA'; x.setLineDash([6, 4]); x.lineWidth = 1.5; x.strokeRect(b.x, b.y, b.w, b.h); x.restore();
    }
  }
  function syncUI() {
    const st = ed.st, t = ed.sel !== null ? st.texts[ed.sel] : null;
    document.querySelectorAll('#edAspect button').forEach(b => b.classList.toggle('on', b.dataset.v === st.aspect));
    $e('edZoom').value = st.zoom;
    document.querySelectorAll('[data-adj]').forEach(r => { r.value = st.adj[r.dataset.adj]; document.querySelector(`[data-val="${r.dataset.adj}"]`).textContent = st.adj[r.dataset.adj] + (r.dataset.adj === 'w' ? '' : '%'); });
    $e('edTextBox').classList.toggle('hidden', !t); $e('edTextHint').classList.toggle('hidden', !!t);
    $e('edLayers').innerHTML = st.texts.map((x, i) => `<button type="button" class="chip ${i === ed.sel ? 'on' : ''}" data-layer="${i}">${(x.text || '…').split('\n')[0].slice(0, 12) || 'Text'}</button>`).join('');
    document.querySelectorAll('[data-layer]').forEach(b => b.onclick = () => { ed.sel = Number(b.dataset.layer); syncUI(); draw(); });
    if (t) {
      if (document.activeElement !== $e('edText')) $e('edText').value = t.text;
      $e('edFont').value = t.font; $e('edColor').value = t.color; $e('edSize').value = t.size; $e('edBoxColor').value = t.bgColor;
      $e('edB').classList.toggle('on', t.bold); $e('edI').classList.toggle('on', t.italic); $e('edU').classList.toggle('on', t.underline);
      $e('edBox').classList.toggle('on', t.bg === 'box'); $e('edShadow').classList.toggle('on', t.shadow);
      document.querySelectorAll('[data-al]').forEach(b => b.classList.toggle('on', b.dataset.al === t.align));
      $e('edSwatches').innerHTML = SWATCH.map(c => `<button type="button" data-sw="${c}" style="background:${c}" title="${c}" class="${c === t.color ? 'on' : ''}"></button>`).join('');
      document.querySelectorAll('[data-sw]').forEach(b => b.onclick = () => { t.color = b.dataset.sw; syncUI(); draw(); });
    }
    const tabBg = document.querySelector('#edTabs [data-t="bg"]'); tabBg.classList.toggle('hidden', !st.card);
    if (st.card) { $e('edBg1').value = st.card.bg1; $e('edBg2').value = st.card.bg2; }
    document.querySelector('#edTabs [data-t="adjust"]').classList.toggle('hidden', !ed.src);
    $e('edHint').textContent = ed.src ? 'Drag the photo to move it · drag text to place it' : 'Drag text to place it';
  }
  function bind() {
    const T = () => ed.sel !== null ? ed.st.texts[ed.sel] : null, upd = () => { syncUI(); draw(); };
    document.querySelectorAll('#edTabs button').forEach(b => b.onclick = () => {
      document.querySelectorAll('#edTabs button').forEach(x => x.classList.toggle('on', x === b));
      document.querySelectorAll('#editor [data-pane]').forEach(p => p.classList.toggle('hidden', p.dataset.pane !== b.dataset.t));
    });
    document.querySelectorAll('#edAspect button').forEach(b => b.onclick = () => { ed.st.aspect = b.dataset.v; ed.st.panX = ed.st.panY = 0; upd(); });
    $e('edZoom').oninput = e => { ed.st.zoom = Number(e.target.value); draw(); };
    $e('edRotL').onclick = () => { ed.st.rot = (ed.st.rot + 270) % 360; upd(); };
    $e('edRotR').onclick = () => { ed.st.rot = (ed.st.rot + 90) % 360; upd(); };
    $e('edFlip').onclick = () => { ed.st.flip = !ed.st.flip; draw(); };
    $e('edCenter').onclick = () => { ed.st.panX = ed.st.panY = 0; ed.st.zoom = 1; upd(); };
    document.querySelectorAll('[data-adj]').forEach(r => r.oninput = () => { ed.st.adj[r.dataset.adj] = Number(r.value); syncUI(); draw(); });
    $e('edAdjReset').onclick = () => { ed.st.adj = { b: 100, c: 100, s: 100, w: 0 }; upd(); };
    $e('edAddText').onclick = () => { ed.st.texts.push(newText({ y: Math.min(0.85, 0.3 + ed.st.texts.length * 0.15), color: ed.st.card && ed.st.card.bg1 === '#ffffff' ? '#14212b' : '#ffffff' })); ed.sel = ed.st.texts.length - 1; upd(); setTimeout(() => { $e('edText').focus(); $e('edText').select(); }, 20); };
    $e('edText').oninput = e => { T().text = e.target.value; syncUI(); draw(); };
    $e('edFont').onchange = e => { T().font = Number(e.target.value); draw(); };
    $e('edColor').oninput = e => { T().color = e.target.value; draw(); };
    $e('edBoxColor').oninput = e => { T().bgColor = e.target.value; T().bg = 'box'; upd(); };
    $e('edSize').oninput = e => { T().size = Number(e.target.value); draw(); };
    $e('edB').onclick = () => { T().bold = !T().bold; upd(); };
    $e('edI').onclick = () => { T().italic = !T().italic; upd(); };
    $e('edU').onclick = () => { T().underline = !T().underline; upd(); };
    $e('edBox').onclick = () => { T().bg = T().bg === 'box' ? 'none' : 'box'; upd(); };
    $e('edShadow').onclick = () => { T().shadow = !T().shadow; upd(); };
    document.querySelectorAll('[data-al]').forEach(b => b.onclick = () => { T().align = b.dataset.al; upd(); });
    $e('edDelText').onclick = () => { ed.st.texts.splice(ed.sel, 1); ed.sel = ed.st.texts.length ? ed.st.texts.length - 1 : null; upd(); };
    document.querySelectorAll('[data-bg]').forEach(b => b.onclick = () => { const [a, c] = CARD_BGS[Number(b.dataset.bg)]; ed.st.card = { bg1: a, bg2: c }; upd(); });
    $e('edBg1').oninput = e => { ed.st.card.bg1 = e.target.value; draw(); };
    $e('edBg2').oninput = e => { ed.st.card.bg2 = e.target.value; draw(); };
    // drag text, or drag the photo to move the crop
    const c = $e('edCanvas');
    c.onpointerdown = e => {
      const r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      const hit = [...ed.boxes].reverse().find(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
      ed.drag = { x0: e.clientX, y0: e.clientY, w: r.width, h: r.height, text: hit ? hit.i : null, sx: hit ? ed.st.texts[hit.i].x : ed.st.panX, sy: hit ? ed.st.texts[hit.i].y : ed.st.panY };
      if (hit) { ed.sel = hit.i; syncUI(); }
      c.setPointerCapture(e.pointerId); draw();
    };
    c.onpointermove = e => {
      const d = ed.drag; if (!d) return;
      const dx = (e.clientX - d.x0) / d.w, dy = (e.clientY - d.y0) / d.h;
      if (d.text !== null) { const t = ed.st.texts[d.text]; t.x = Math.min(1, Math.max(0, d.sx + dx)); t.y = Math.min(1, Math.max(0, d.sy + dy)); }
      else if (ed.src) { ed.st.panX = Math.min(1, Math.max(-1, d.sx + dx * 2.2)); ed.st.panY = Math.min(1, Math.max(-1, d.sy + dy * 2.2)); }
      draw();
    };
    c.onpointerup = () => { ed.drag = null; };
    window.addEventListener('resize', () => { if (ed && document.getElementById('editor').classList.contains('show')) draw(); });
  }

  // open({ src: ImageBitmap|null, state, title }) → Promise<{ blob, w, h, state } | null>
  function open({ src = null, state = null, title }) {
    build();
    if (!open.bound) { bind(); open.bound = true; }
    return new Promise(resolve => {
      ed = { src, st: state ? clone(state) : defaults(!src), sel: null, boxes: [], drag: null };
      if (ed.st.texts.length && !src) ed.sel = 0;
      $e('edTitle').textContent = title || (src ? 'Edit photo' : 'Text card');
      $e('edSave').textContent = src ? 'Save photo' : 'Save card';
      document.querySelectorAll('#edTabs button').forEach(x => x.classList.toggle('on', x.dataset.t === (src ? 'crop' : 'text')));
      document.querySelectorAll('#editor [data-pane]').forEach(p => p.classList.toggle('hidden', p.dataset.pane !== (src ? 'crop' : 'text')));
      $e('editor').classList.add('show');
      syncUI(); requestAnimationFrame(draw);
      const close = v => { $e('editor').classList.remove('show'); document.removeEventListener('keydown', key); resolve(v); };
      const key = e => { if (e.key === 'Escape' && !e.target.matches('textarea')) close(null); };
      document.addEventListener('keydown', key);
      $e('edCancel').onclick = () => close(null);
      $e('edSave').onclick = async () => {
        $e('edSave').disabled = true; $e('edSave').textContent = 'Saving…';
        try { const out = await exportJpeg(ed.st, ed.src); close({ ...out, state: clone(ed.st) }); }
        finally { $e('edSave').disabled = false; }
      };
    });
  }
  // A photo added without editing still goes through here: upright, JPEG, ≤ 3000 px, ≤ 4.8 MB.
  const prepare = (src, state) => exportJpeg(state ? clone(state) : defaults(false), src);
  const isEdited = st => !!st && (st.aspect !== 'orig' || st.zoom !== 1 || st.rot || st.flip || st.texts.length || st.adj.b !== 100 || st.adj.c !== 100 || st.adj.s !== 100 || st.adj.w);

  window.OIMEditor = { open, prepare, isEdited, defaults };
  window.OIMStyle = { style, plain, hasStyled };
})();
