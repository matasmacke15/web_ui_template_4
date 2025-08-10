(function(){
  // External deps expected: pdf.js and pdf-lib via CDN
  // Worker for pdf.js
  const PDFJS_WORKER = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

  const log = (...args) => console.log('[MaskEditor]', ...args);

  class MaskEditor {
    constructor() {
      this.pdfBytes = null;      // Uint8Array | ArrayBuffer of current PDF (template or mask)
      this.pdfDoc = null;        // pdf.js document
      this.currentPage = 1;
      this.totalPages = 0;
      this.scale = 1.5;
      this.isDrawing = false;
      this.drawMode = null;      // 'white' | 'black'
      this.rectangles = [];      // Stored only until Save; not persisted beyond PDF write
      this.undo = [];
      this.redo = [];
      this.edited = false;       // Toggles Save button
      this.templateId = null;    // For uploads
      this.maskFileName = null;  // Computed when saving
      this.bound = false;
      this._renderTask = null;   // Track current render task for cancellation
    }

    async open({ templateId, sourceBytes, fileName }){
      this.templateId = templateId;
      this.maskFileName = fileName || '';
      await this._ensureLibs();
      // Always (re)bind events freshly to avoid stale handlers
      this._bindOnce(true);
      // Fresh overlay (with fresh canvases) is injected by caller before open
      await this._loadPdf(sourceBytes);
      this._toggleOverlay(true);
      log('Opened editor', { templateId, totalPages: this.totalPages });
      await this._renderCurrent();
      this._updatePageInfo();
      this._updateSaveButton();
    }

    close() {
      this.drawMode = null; this.isDrawing = false;
      this.rectangles = []; this.undo = []; this.redo = [];
      this.currentPage = 1; this.edited = false;
    // Cancel any in-flight render and wait for it to settle
    if (this._renderTask) {
      try { this._renderTask.cancel(); } catch {}
      try { /* await settles */ this._renderTask.promise && this._renderTask.promise.catch(()=>{}); } catch {}
      this._renderTask = null;
    }
    // Explicitly delete canvases to guarantee a fresh canvas next open
    this._deleteCanvases();
    this._toggleOverlay(false);
    // Destroy this instance; external code recreates a new instance next time
    try { document.dispatchEvent(new CustomEvent('mask-editor:closed')); } catch {}
    // Remove overlay from DOM so next injection yields a fresh editor DOM and canvases
    const overlay = document.getElementById('maskEditorOverlay');
    if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
    // Remove bound flag so a new instance will rebind properly
    this.bound = false;
    }

    async save() {
      if (!this.pdfBytes || this.rectangles.length === 0) return;
      try {
        const copy = this._copyBytes(this.pdfBytes);
        const pdfDoc = await PDFLib.PDFDocument.load(copy);
        const pages = pdfDoc.getPages();
        const canvas = document.getElementById('mePdfCanvas');
        const cw = canvas.width, ch = canvas.height;

        for (let pageIndex = 0; pageIndex < pages.length; pageIndex++){
          const page = pages[pageIndex];
          const { width: pw, height: ph } = page.getSize();
          const scaleX = pw / cw; const scaleY = ph / ch;
          const rects = this.rectangles.filter(r => r.page === (pageIndex+1));
          rects.forEach(r => {
            const x = r.x * scaleX;
            const y = ph - (r.y * scaleY) - (r.height * scaleY);
            const w = r.width * scaleX;
            const h = r.height * scaleY;
            const color = r.color === 'white' ? PDFLib.rgb(1,1,1) : PDFLib.rgb(0,0,0);
            page.drawRectangle({ x, y, width: w, height: h, color, borderColor: color, borderWidth: 1 });
          });
        }

        const out = await pdfDoc.save();
        this.pdfBytes = out; // replace current
        this.rectangles = []; this.undo = []; this.redo = [];
        this.edited = false; this._updateSaveButton();

        // Upload to server as mask
        const useName = await this._resolveMaskName();
        log('Uploading mask', { templateId: this.templateId, fileName: useName });
        const blob = new Blob([out], { type: 'application/pdf' });
        const f = new File([blob], useName, { type: 'application/pdf' });
        await MaskAPI.uploadMask(this.templateId, f);
        log('Upload complete. Refreshing mask UI...');

        // Update Uploaded Mask section
        const info = await MaskAPI.getMask(this.templateId);
        if (info && info.filename) {
          const nameEl = document.getElementById('tcMaskName');
          if (nameEl) nameEl.textContent = info.filename;
          const uploadedSection = document.getElementById('tcUploadedMaskSection');
          if (uploadedSection) uploadedSection.style.display = 'block';
          // set button states in template-config page via existing logic
          const btnEditMask = document.getElementById('btnEditMask');
          const btnDeleteMask = document.getElementById('btnDeleteMask');
          const btnCreateMask = document.getElementById('btnCreateMask');
          if (btnEditMask) btnEditMask.style.display = 'inline-flex';
          if (btnDeleteMask) btnDeleteMask.style.display = 'inline-flex';
          if (btnCreateMask) btnCreateMask.style.display = 'none';
        }

        try { document.dispatchEvent(new CustomEvent('mask-editor:saved', { detail: { templateId: this.templateId } })); } catch {}
        alert('Mask saved successfully');
        this.close();
      } catch (e) {
        console.error('[MaskEditor] Save failed', e);
        alert('Failed to save mask');
      }
    }

    async _loadPdf(bytes){
      this.pdfBytes = this._copyBytes(bytes);
      const forJs = this._copyBytes(bytes);
      // Avoid external standard font fetches to prevent CORS issues; let pdf.js fallback gracefully
      const task = pdfjsLib.getDocument({ data: forJs });
      this.pdfDoc = await task.promise;
      this.totalPages = this.pdfDoc.numPages;
      this.currentPage = Math.min(1, this.totalPages) || 1;
    }

    async _renderCurrent(){
      if (!this.pdfDoc) return;
      log('Render page', this.currentPage);
      const page = await this.pdfDoc.getPage(this.currentPage);
      const viewport = page.getViewport({ scale: this.scale });
      const pdfCanvas = document.getElementById('mePdfCanvas');
      const drawCanvas = document.getElementById('meDrawCanvas');
      const ctx = pdfCanvas.getContext('2d');
      pdfCanvas.width = viewport.width; pdfCanvas.height = viewport.height;
      drawCanvas.width = viewport.width; drawCanvas.height = viewport.height;
      // Center canvases inside the scrollable wrapper (horizontally always, vertically when space allows)
      try {
        const wrap = document.querySelector('.mask-editor-canvas-wrap');
        if (wrap) {
          const horizontalCenter = '50%';
          const verticalOffset = Math.max(0, Math.floor((wrap.clientHeight - viewport.height) / 2));
          [pdfCanvas, drawCanvas].forEach(c => {
            c.style.left = horizontalCenter;
            c.style.top = `${verticalOffset}px`;
            c.style.transform = 'translateX(-50%)';
          });
        }
      } catch {}
      // Cancel any in-flight render before starting a new one
      if (this._renderTask) {
        try { this._renderTask.cancel(); } catch {}
        try { await this._renderTask.promise; } catch {}
        this._renderTask = null;
      }
      this._renderTask = page.render({ canvasContext: ctx, viewport });
      try { await this._renderTask.promise; } finally { this._renderTask = null; }
      this._redrawRects();
    }

    _redrawRects(){
      const c = document.getElementById('meDrawCanvas');
      const ctx = c.getContext('2d');
      ctx.clearRect(0,0,c.width,c.height);
       this.rectangles.filter(r => r.page === this.currentPage).forEach(r => {
        ctx.fillStyle = r.color; ctx.strokeStyle = r.color; ctx.lineWidth = 2;
        ctx.fillRect(r.x, r.y, r.width, r.height);
        ctx.strokeRect(r.x, r.y, r.width, r.height);
      });
    }

    _updatePageInfo(){
      const el = document.getElementById('mePageInfo');
      if (el) el.textContent = `Page ${this.currentPage} of ${this.totalPages}`;
    }

    _updateSaveButton(){
      const save = document.getElementById('meSave');
      if (save) save.disabled = !this.edited;
    }

    _copyBytes(bytes){
      if (bytes instanceof Uint8Array) return bytes.slice(0);
      if (bytes instanceof ArrayBuffer) return bytes.slice(0);
      return new Uint8Array(bytes).slice(0);
    }

    _toggleOverlay(show){
      const ov = document.getElementById('maskEditorOverlay');
      if (!ov) return;
      if (show) { ov.classList.remove('hidden'); ov.style.display = 'flex'; }
      else { ov.classList.add('hidden'); ov.style.display = 'none'; }
    }

    _recreateCanvases(){
      const recreate = (id) => {
        const old = document.getElementById(id);
        if (old && old.nodeName && old.nodeName.toLowerCase() === 'canvas') {
          const fresh = document.createElement('canvas');
          fresh.id = old.id;
          fresh.className = old.className;
          const parent = old.parentNode;
          if (parent) parent.replaceChild(fresh, old);
        }
      };
      recreate('mePdfCanvas');
      recreate('meDrawCanvas');
    }

  _deleteCanvases(){
    const remove = (id) => {
      const el = document.getElementById(id);
      if (el && el.parentNode) {
        try { el.parentNode.removeChild(el); } catch {}
      }
    };
    remove('mePdfCanvas');
    remove('meDrawCanvas');
  }

    _bindOnce(force){
      if (this.bound && !force) return; this.bound = true;

      // Tool buttons
      DOM.on('meWhiteRect','click', () => { this.drawMode = 'white'; this._highlightTools(); });
      DOM.on('meBlackRect','click', () => { this.drawMode = 'black'; this._highlightTools(); });
      DOM.on('meUndo','click', () => this._undo());
      DOM.on('meRedo','click', () => this._redo());
      DOM.on('meSave','click', () => this.save());
      DOM.on('meClose','click', () => this.close());

      // Page nav
      DOM.on('mePrev','click', () => { if (this.currentPage>1){ this.currentPage--; this._renderCurrent(); this._updatePageInfo(); this._redrawRects(); } });
      DOM.on('meNext','click', () => { if (this.currentPage<this.totalPages){ this.currentPage++; this._renderCurrent(); this._updatePageInfo(); this._redrawRects(); } });
      const input = document.getElementById('mePageInput');
      if (input) input.addEventListener('change', () => {
        const v = parseInt(input.value, 10) || 1; if (v>=1 && v<=this.totalPages){ this.currentPage=v; log('Jump page', v); this._renderCurrent(); this._updatePageInfo(); }
      });

      // Drawing events
      const draw = document.getElementById('meDrawCanvas');
      draw.addEventListener('mousedown', (e) => this._startDraw(e));
      draw.addEventListener('mousemove', (e) => this._drawMove(e));
      draw.addEventListener('mouseup', (e) => this._endDraw(e));
      draw.addEventListener('mouseleave', (e) => this._endDraw(e));
    }

    _highlightTools(){
      const w = document.getElementById('meWhiteRect');
      const b = document.getElementById('meBlackRect');
      if (w) w.classList.toggle('active', this.drawMode==='white');
      if (b) b.classList.toggle('active', this.drawMode==='black');
    }

    _startDraw(e){
      if (!this.drawMode) return;
      const rect = e.target.getBoundingClientRect();
      this.startX = e.clientX - rect.left; this.startY = e.clientY - rect.top;
      this.isDrawing = true; this.tempRect = null;
    }
    _drawMove(e){
      if (!this.isDrawing || !this.drawMode) return;
      const rect = e.target.getBoundingClientRect();
      const cx = e.clientX - rect.left, cy = e.clientY - rect.top;
      const w = cx - this.startX, h = cy - this.startY;
      const c = document.getElementById('meDrawCanvas');
      const ctx = c.getContext('2d');
      this._redrawRects();
      ctx.fillStyle = this.drawMode; ctx.strokeStyle = this.drawMode; ctx.lineWidth = 2;
      ctx.fillRect(this.startX, this.startY, w, h); ctx.strokeRect(this.startX, this.startY, w, h);
    }
    _endDraw(e){
      if (!this.isDrawing || !this.drawMode) return;
      const rect = e.target.getBoundingClientRect();
      const ex = e.clientX - rect.left, ey = e.clientY - rect.top;
      const w = ex - this.startX, h = ey - this.startY;
      if (Math.abs(w) > 5 && Math.abs(h) > 5){
        const r = { x: Math.min(this.startX, ex), y: Math.min(this.startY, ey), width: Math.abs(w), height: Math.abs(h), color: this.drawMode, page: this.currentPage };
        this.rectangles.push(r); this.undo.push({ action:'add', rect: { ...r } }); this.redo = [];
        this.edited = true; this._updateSaveButton();
        log('Add rect', r);
      }
      this.isDrawing = false; this._redrawRects();
    }

    _undo(){
      if (!this.undo.length) return; const action = this.undo.pop(); this.redo.push(action);
      if (action.action==='add') {
        const i = this.rectangles.findIndex(rr => rr.page===action.rect.page && rr.x===action.rect.x && rr.y===action.rect.y);
        if (i>-1) this.rectangles.splice(i,1);
      }
      this.edited = this.rectangles.length>0; this._updateSaveButton(); this._redrawRects();
    }
    _redo(){
      if (!this.redo.length) return; const action = this.redo.pop(); this.undo.push(action);
      if (action.action==='add') this.rectangles.push(action.rect);
      this.edited = this.rectangles.length>0; this._updateSaveButton(); this._redrawRects();
    }

    async _ensureLibs(){
      if (typeof pdfjsLib === 'undefined') throw new Error('pdf.js missing');
      if (typeof PDFLib === 'undefined') throw new Error('pdf-lib missing');
      pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
    }

    async _resolveMaskName(){
      // If editing an existing mask, keep its filename
      if (this.maskFileName) return this.maskFileName;
      // Prefer the template's document_name from the API
      try {
        if (this.templateId && typeof TemplatesAPI?.getTemplates === 'function') {
          const list = await TemplatesAPI.getTemplates();
          const tpl = (list || []).find(t => t.id === this.templateId);
          const docName = tpl?.document_name || '';
          if (docName) {
            // Insert _MASK before extension if present; otherwise append
            if (/\.[A-Za-z0-9]+$/.test(docName)) {
              return docName.replace(/(\.[A-Za-z0-9]+)$/i, '_MASK$1');
            }
            return `${docName}_MASK.pdf`;
          }
        }
      } catch {}
      // Fallback: attempt to derive from DOM subheader
      try {
        const sub = document.getElementById('tplSubhead')?.textContent || '';
        if (sub) {
          if (/\.[A-Za-z0-9]+$/.test(sub)) return sub.replace(/(\.[A-Za-z0-9]+)$/i, '_MASK$1');
          return `${sub}_MASK.pdf`;
        }
      } catch {}
      return 'MASK.pdf';
    }
  }

  window.MaskEditor = new MaskEditor();
})();

