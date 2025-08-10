// Transactions / Templates / Configuration (Dynamic by template ID)
const transactionstemplateConfigPage = {
  // Guard against re-entrant file dialog opens
  _pickerActive: false,
  _pickerTimer: null,
  _generationInProgress: false,
  render: async (templateId) => {
    console.log('[TemplateConfig] Render start', { templateId });
    const baseHtml = await DOM.loadHTML('components/html/template-config.html');

    // Title/subtitle will be set during init after DOM is injected

    // Attempt to render fields if schema file exists (served statically)
    try {
      const url = new URL(`data/schemas/${encodeURIComponent(templateId)}.json`, window.location.href);
      const res = await fetch(url, { cache: 'no-store' });
      if (res.ok) {
        const schemaJson = await res.json();
        const fields = Array.isArray(schemaJson.schema) ? schemaJson.schema : [];
        const items = [];
        for (const f of fields) {
          const card = document.createElement('div');
          card.className = 'tc-field-card';
          const extras = [];
          if (Array.isArray(f.options) && f.options.length) {
            const chips = f.options.map(o => `<span class="tc-pill option">${DOM.escapeHTML(String(o))}</span>`).join('');
            extras.push(`<div class="tc-field-extra">${chips}</div>`);
          }
          if (Array.isArray(f.columns) && f.columns.length) {
            const chips = f.columns.map(c => `<span class="tc-pill column">${DOM.escapeHTML(String(c))}</span>`).join('');
            extras.push(`<div class="tc-field-extra">${chips}</div>`);
          }
          card.innerHTML = `
              <div class="tc-field-left">
                <h3 class="tc-field-name">${DOM.escapeHTML(f.field_name || '')}</h3>
                <p class="tc-field-desc">${DOM.escapeHTML(f.description || '')}</p>
                <p class="tc-field-type">Type: ${DOM.escapeHTML(f.data_type || '')}</p>
                ${extras.join('')}
              </div>
              <div class="tc-field-actions">
                <button class="btn btn-secondary pill btn-edit" type="button">Edit</button>
                <button class="btn btn-outline pill btn-delete" type="button">Delete</button>
              </div>`;
          items.push(card);
        }
        // Defer DOM insert to init()
        transactionstemplateConfigPage._pendingCards = items;
      } else {
        transactionstemplateConfigPage._pendingCards = [];
      }
    } catch {
      transactionstemplateConfigPage._pendingCards = [];
    }

    console.log('[TemplateConfig] Render complete');
    return baseHtml;
  },

  init: async (templateId) => {
    console.log('[TemplateConfig] Init start', { templateId });
    // Fill title/subtitle from templates list once DOM is present
    try {
      const list = await TemplatesAPI.getTemplates();
      const tpl = (list || []).find(t => t.id === templateId);
      const sub = document.getElementById('tplSubhead');
      const titleEl = document.querySelector('#template-config .main-title');
      if (tpl && titleEl) titleEl.textContent = tpl.name;
      if (sub) sub.textContent = tpl && (tpl.document_subheading || tpl.document_name) ? (tpl.document_subheading || tpl.document_name) : '';
    } catch (e) {
      console.warn('[TemplateConfig] Failed to set title/subtitle', e);
    }

    const host = document.getElementById('dataFields');
    if (host && Array.isArray(transactionstemplateConfigPage._pendingCards) && transactionstemplateConfigPage._pendingCards.length) {
      const frag = document.createDocumentFragment();
      transactionstemplateConfigPage._pendingCards.forEach(el => frag.appendChild(el));
      host.innerHTML = '';
      host.appendChild(frag);
      // Wire events for pre-rendered cards
      transactionstemplateConfigPage._wireFieldCardEvents(templateId, host);
    } else {
      // Fall back to fetching schema via API if available
      await transactionstemplateConfigPage._reloadFields(templateId);
    }
    // Generate Schema button behavior
    const gen = document.getElementById('btnGenerateSchema');
    if (gen && !gen.__bound) {
      gen.__bound = true;
      gen.addEventListener('click', async () => {
        if (transactionstemplateConfigPage._generationInProgress) return;
        console.log('[TemplateConfig] Generate Schema clicked');
        await transactionstemplateConfigPage._generateSchema(templateId);
      });
    }

    // Mask upload handlers
    const maskArea = document.getElementById('tcMaskArea');
    const maskInput = document.getElementById('tcMaskInput');
    const maskError = document.getElementById('tcMaskError');
    const btnCreateMask = document.getElementById('btnCreateMask');
    const btnEditMask = document.getElementById('btnEditMask');
    const btnDeleteMask = document.getElementById('btnDeleteMask');
    const uploadedSection = document.getElementById('tcUploadedMaskSection');
    const maskName = document.getElementById('tcMaskName');
    const btnViewMask = document.getElementById('btnViewMask');
    const overlay = document.getElementById('tcViewerOverlay');
    const overlayFrame = document.getElementById('tcOverlayFrame');
    const overlayClose = document.getElementById('tcOverlayClose');

    const setMaskButtons = (has, filename) => {
      btnEditMask.style.display = has ? 'inline-flex' : 'none';
      btnDeleteMask.style.display = has ? 'inline-flex' : 'none';
      btnCreateMask.style.display = has ? 'none' : 'inline-flex';
      if (has) maskArea?.classList.add('disabled'); else maskArea?.classList.remove('disabled');
      if (uploadedSection) uploadedSection.style.display = has ? 'block' : 'none';
      if (maskName) maskName.textContent = has ? filename || '' : '';
      console.log('[TemplateConfig] Mask button state', { has, filename });
      const genBtn = document.getElementById('btnGenerateSchema');
      if (genBtn) genBtn.disabled = !has || transactionstemplateConfigPage._generationInProgress;
    };

    const loadExistingMask = async () => {
      try {
        const info = await MaskAPI.getMask(templateId);
        const has = !!info?.filename;
        setMaskButtons(has, info?.filename || '');
        if (has) {
          console.log('[Mask] existing file', info.filename);
        }
      } catch {}
    };
    await loadExistingMask();

    const clearMaskError = () => { maskError.style.display = 'none'; maskError.textContent=''; };
    const showMaskError = (msg) => { maskError.textContent = msg; maskError.style.display='block'; };
    const pick = () => {
      if (transactionstemplateConfigPage._pickerActive) return;
      transactionstemplateConfigPage._pickerActive = true;
      // Fallback reset in case user cancels the dialog
      if (transactionstemplateConfigPage._pickerTimer) {
        clearTimeout(transactionstemplateConfigPage._pickerTimer);
      }
      transactionstemplateConfigPage._pickerTimer = setTimeout(() => {
        transactionstemplateConfigPage._pickerActive = false;
        transactionstemplateConfigPage._pickerTimer = null;
      }, 5000);
      clearMaskError();
      maskInput.value = '';
      maskInput.click();
    };
    const handleFile = async (file) => {
      // Reset re-entrancy guard on any selection (including immediate cancel where file is falsy)
      if (transactionstemplateConfigPage._pickerTimer) {
        clearTimeout(transactionstemplateConfigPage._pickerTimer);
        transactionstemplateConfigPage._pickerTimer = null;
      }
      transactionstemplateConfigPage._pickerActive = false;
      clearMaskError();
      if (!file || file.type !== 'application/pdf') {
        showMaskError('Please select a valid PDF file.');
        return;
      }
      try {
        const res = await MaskAPI.uploadMask(templateId, file);
        console.log('[Mask] uploaded');
        setMaskButtons(true, res?.filename || file.name);
        // open preview
        const url = URL.createObjectURL(file);
        FileUpload.viewBlobUrl(url);
      } catch (e) {
        showMaskError(e.message || 'Failed to upload mask');
      }
    };

    if (maskArea && maskInput) {
      // Core bindings (guard against double-binding)
      if (!maskArea.__bound) {
        maskArea.__bound = true;
        maskArea.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); pick(); });
        maskArea.addEventListener('dragover', (e) => { e.preventDefault(); maskArea.classList.add('dragover'); });
        maskArea.addEventListener('dragleave', () => maskArea.classList.remove('dragover'));
        maskArea.addEventListener('drop', (e) => { e.preventDefault(); maskArea.classList.remove('dragover'); const f = e.dataTransfer?.files?.[0]; if (f) handleFile(f); });
      }
      // Prevent bubble from programmatic input click back into maskArea
      if (!maskInput.__bound) {
        maskInput.__bound = true;
        maskInput.addEventListener('click', (e) => { e.stopPropagation(); }, true);
        maskInput.addEventListener('change', (e) => { const f = e.target.files?.[0]; if (f) handleFile(f); else handleFile(null); });
      }
    }

    if (btnDeleteMask && !btnDeleteMask.__bound) { btnDeleteMask.__bound = true; btnDeleteMask.addEventListener('click', async () => {
      try {
        console.log('[TemplateConfig] Delete Mask clicked');
        await MaskAPI.deleteMask(templateId);
        setMaskButtons(false);
        console.log('[Mask] deleted');
      } catch (e) {
        showMaskError(e.message || 'Failed to delete mask');
      }
    }); }

    if (btnViewMask && !btnViewMask.__bound) { btnViewMask.__bound = true; btnViewMask.addEventListener('click', async () => {
      try {
        console.log('[TemplateConfig] View Mask clicked');
        const info = await MaskAPI.getMask(templateId);
        if (!info?.filename) return;
        const url = new URL(`data/masks/${encodeURIComponent(templateId)}/${encodeURIComponent(info.filename)}`, window.location.href).toString();
        if (overlay && overlayFrame) {
          overlayFrame.src = url;
          overlay.classList.remove('hidden');
        }
      } catch {}
    }); }

    if (overlayClose && !overlayClose.__bound) { overlayClose.__bound = true; overlayClose.addEventListener('click', () => { if (overlay) { overlay.classList.add('hidden'); if (overlayFrame) overlayFrame.src = ''; } }); }

    // ----- Mask Editor integration -----
    const resetMaskEditorDom = () => {
      // Remove any existing editor overlay to force fresh canvas on next open
      const overlayEl = document.getElementById('maskEditorOverlay');
      if (overlayEl && overlayEl.parentNode) {
        overlayEl.parentNode.removeChild(overlayEl);
      }
      // Defensive: remove any stray canvases created by editor (if they use a known class)
      document.querySelectorAll('.mask-editor-canvas').forEach(el => el.parentNode && el.parentNode.removeChild(el));
    };

    const ensureEditorInjected = async () => {
      console.log('[TemplateConfig] Injecting editor overlay and libs');
      // Explicitly delete canvases and overlay if they exist
      const del = (id) => { const el = document.getElementById(id); if (el && el.parentNode) el.parentNode.removeChild(el); };
      del('mePdfCanvas'); del('meDrawCanvas');
      const existing = document.getElementById('maskEditorOverlay');
      if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
      // Inject a brand-new overlay (creates brand-new canvases)
      const html = await DOM.loadHTML('components/html/pdf-mask-editor.html');
      const wrap = document.createElement('div'); wrap.innerHTML = html; document.body.appendChild(wrap.firstElementChild);
      // ensure CSS is present (added once via link tag)
      if (!document.querySelector('link[data-mask-editor]')) {
        const link = document.createElement('link'); link.rel = 'stylesheet'; link.href = 'components/css/pdf-mask-editor.css'; link.setAttribute('data-mask-editor','1'); document.head.appendChild(link);
      }
      // ensure pdf-lib and pdf.js are loaded
      if (typeof pdfjsLib === 'undefined') {
        const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js'; document.body.appendChild(s);
        await new Promise(r => s.onload = r);
      }
      if (typeof PDFLib === 'undefined') {
        const s2 = document.createElement('script'); s2.src = 'https://unpkg.com/pdf-lib@1.17.1/dist/pdf-lib.min.js'; document.body.appendChild(s2);
        await new Promise(r => s2.onload = r);
      }
      // Always reload the controller to guarantee a fresh class reference
      const s3 = document.createElement('script'); s3.src = 'components/js/pdf-mask-editor.js?_=' + Date.now(); document.body.appendChild(s3);
      await new Promise(r => s3.onload = r);
      window.MaskEditor = new window.MaskEditor.constructor();
    };

    const openEditorWithBytes = async (bytes, fileName) => {
      await ensureEditorInjected();
      await window.MaskEditor.open({ templateId, sourceBytes: bytes, fileName });
    };

    // Create Mask -> load template PDF and open editor
    if (btnCreateMask && !btnCreateMask.__bound) { btnCreateMask.__bound = true; btnCreateMask.addEventListener('click', async () => {
      try {
        console.log('[TemplateConfig] Create Mask clicked');
        // fetch template pdf bytes by looking up template entry document_name
        const list = await TemplatesAPI.getTemplates();
        const tpl = (list||[]).find(t => t.id === templateId);
        const docName = tpl?.document_name;
        if (!docName) { alert('No template document found'); return; }
        const url = new URL(`data/templates/${encodeURIComponent(docName)}`, window.location.href);
        const res = await fetch(url, { cache: 'no-store' });
        if (!res.ok) { alert('Failed to load template document'); return; }
        const buf = await res.arrayBuffer();
        // editor generates name with _MASK.pdf
        await openEditorWithBytes(buf, null);
      } catch (e) {
        console.warn('[TemplateConfig] create mask failed', e);
      }
    }); }

    // Edit Mask -> load existing mask bytes and open editor (keep same name)
    if (btnEditMask && !btnEditMask.__bound) { btnEditMask.__bound = true; btnEditMask.addEventListener('click', async () => {
      try {
        console.log('[TemplateConfig] Edit Mask clicked');
        const info = await MaskAPI.getMask(templateId);
        if (!info?.filename) { alert('No mask available'); return; }
        const url = new URL(`data/masks/${encodeURIComponent(templateId)}/${encodeURIComponent(info.filename)}`, window.location.href);
        const res = await fetch(url, { cache: 'no-store' }); if (!res.ok) { alert('Failed to load mask'); return; }
        const buf = await res.arrayBuffer();
        await openEditorWithBytes(buf, info.filename);
      } catch (e) { console.warn('[TemplateConfig] edit mask failed', e); }
    }); }

    // Listen for editor close/save events (if the editor dispatches them) to fully clean up the DOM and canvas
    const handleEditorCleanup = async () => { resetMaskEditorDom(); await loadExistingMask(); };
    document.addEventListener('mask-editor:closed', handleEditorCleanup);
    document.addEventListener('mask-editor:saved', handleEditorCleanup);
    const add = document.getElementById('btnAddField');
    if (add) add.addEventListener('click', () => transactionstemplateConfigPage._openModal(templateId));
    console.log('[TemplateConfig] Init complete');
  },

  _reloadFields: async (templateId) => {
    const host = document.getElementById('dataFields');
    if (!host) return;
    try {
      const data = await SchemaAPI.getSchema(templateId);
      const fields = Array.isArray(data.schema) ? data.schema : [];
      const cards = [];
      for (const f of fields) {
        const card = document.createElement('div');
        card.className = 'tc-field-card';
        const extras = [];
        if (Array.isArray(f.options) && f.options.length) {
          const chips = f.options.map(o => `<span class="tc-pill option">${DOM.escapeHTML(String(o))}</span>`).join('');
          extras.push(`<div class="tc-field-extra">${chips}</div>`);
        }
        if (Array.isArray(f.columns) && f.columns.length) {
          const chips = f.columns.map(c => `<span class="tc-pill column">${DOM.escapeHTML(String(c))}</span>`).join('');
          extras.push(`<div class="tc-field-extra">${chips}</div>`);
        }
        card.innerHTML = `
              <div class="tc-field-left">
                <h3 class="tc-field-name">${DOM.escapeHTML(f.field_name || '')}</h3>
                <p class="tc-field-desc">${DOM.escapeHTML(f.description || '')}</p>
                <p class="tc-field-type">Type: ${DOM.escapeHTML(f.data_type || '')}</p>
                ${extras.join('')}
              </div>
              <div class="tc-field-actions">
                <button class="btn btn-secondary pill btn-edit" type="button">Edit</button>
                <button class="btn btn-outline pill btn-delete" type="button">Delete</button>
              </div>`;

        cards.push(card);
      }
      const frag = document.createDocumentFragment();
      cards.forEach(c => frag.appendChild(c));
      host.innerHTML = '';
      host.appendChild(frag);
      transactionstemplateConfigPage._wireFieldCardEvents(templateId, host);
    } catch (e) {
      console.warn('[TemplateConfig] reload fields failed', e);
      host.innerHTML = '';
    }
  },

  _wireFieldCardEvents: (templateId, container) => {
    const cards = container.querySelectorAll('.tc-field-card');
    cards.forEach(card => {
      const name = card.querySelector('.tc-field-name')?.textContent?.trim() || '';
      const description = card.querySelector('.tc-field-desc')?.textContent?.trim() || '';
      const typeText = card.querySelector('.tc-field-type')?.textContent?.trim() || '';
      const data_type = typeText.replace(/^Type:\s*/i, '');
      const options = Array.from(card.querySelectorAll('.tc-pill.option')).map(n => n.textContent.trim());
      const columns = Array.from(card.querySelectorAll('.tc-pill.column')).map(n => n.textContent.trim());
      const field = { field_name: name, description, data_type, options, columns };

      const editBtn = card.querySelector('.btn-edit');
      const delBtn = card.querySelector('.btn-delete');
      if (editBtn && !editBtn.__bound) {
        editBtn.__bound = true;
        editBtn.addEventListener('click', () => transactionstemplateConfigPage._openModal(templateId, field));
      }
      if (delBtn && !delBtn.__bound) {
        delBtn.__bound = true;
        delBtn.addEventListener('click', async () => {
          if (delBtn.disabled) return;
          const ok = confirm(`Delete field "${name}"?`);
          if (!ok) return;
          try {
            delBtn.disabled = true;
            await SchemaAPI.deleteField(templateId, name);
          } finally {
            await transactionstemplateConfigPage._reloadFields(templateId);
          }
        });
      }
    });
  },

  _generateSchema: async (templateId) => {
    if (transactionstemplateConfigPage._generationInProgress) return;
    transactionstemplateConfigPage._generationInProgress = true;
    try {
      NavigationComponent.setDisabled?.(true);
      const genBtn = document.getElementById('btnGenerateSchema');
      const addBtn = document.getElementById('btnAddField');
      const btnCreateMask = document.getElementById('btnCreateMask');
      const btnEditMask = document.getElementById('btnEditMask');
      const btnDeleteMask = document.getElementById('btnDeleteMask');
      if (genBtn) genBtn.disabled = true;
      if (addBtn) addBtn.disabled = true;
      if (btnCreateMask) btnCreateMask.disabled = true;
      if (btnEditMask) btnEditMask.disabled = true;
      if (btnDeleteMask) btnDeleteMask.disabled = true;

      const host = document.getElementById('dataFields');
      if (host) host.innerHTML = '';

      // Clear existing schema fields
      try {
        const existing = await SchemaAPI.getSchema(templateId);
        const current = Array.isArray(existing?.schema) ? existing.schema : [];
        for (const ent of current) {
          try { await SchemaAPI.deleteField(templateId, ent.field_name); } catch (_) {}
        }
      } catch (e) { console.warn('[TemplateConfig] Could not clear existing schema', e); }

      const numFields = 10 + Math.floor(Math.random() * 6); // 10..15
      const fields = transactionstemplateConfigPage._createRandomFields(numFields);
      for (const f of fields) {
        try { await SchemaAPI.addField(templateId, f); } catch (e) { console.warn('[TemplateConfig] addField failed', f, e); }
      }

      await transactionstemplateConfigPage._reloadFields(templateId);
      console.log('[TemplateConfig] Schema generation complete');
    } finally {
      transactionstemplateConfigPage._generationInProgress = false;
      NavigationComponent.setDisabled?.(false);
      const genBtn = document.getElementById('btnGenerateSchema');
      const addBtn = document.getElementById('btnAddField');
      const btnCreateMask = document.getElementById('btnCreateMask');
      const btnEditMask = document.getElementById('btnEditMask');
      const btnDeleteMask = document.getElementById('btnDeleteMask');
      if (genBtn) genBtn.disabled = false;
      if (addBtn) addBtn.disabled = false;
      if (btnCreateMask) btnCreateMask.disabled = false;
      if (btnEditMask) btnEditMask.disabled = false;
      if (btnDeleteMask) btnDeleteMask.disabled = false;
    }
  },

  _createRandomFields: (count) => {
    const types = ['short string', 'long string', 'number', 'date', 'currency', 'checkbox', 'option-box', 'table'];
    const sampleNames = ['Company Name', 'Report ID', 'Prepared By', 'Period', 'Total Amount', 'Approved', 'Region', 'Department', 'Category', 'Due Date', 'Status', 'Vendor', 'Notes', 'Reviewer', 'Currency'];
    const sampleOptions = ['Yes', 'No', 'N/A', 'High', 'Medium', 'Low', 'A', 'B', 'C'];
    const sampleColumns = ['Item', 'Qty', 'Unit Price', 'Total'];

    const used = new Set();
    const nextName = () => {
      let base = sampleNames[Math.floor(Math.random() * sampleNames.length)];
      let name = base;
      let i = 2;
      while (used.has(name)) { name = `${base} ${i++}`; }
      used.add(name);
      return name;
    };

    const fields = [];
    for (let i = 0; i < count; i++) {
      const data_type = types[Math.floor(Math.random() * types.length)];
      const field_name = nextName();
      const description = `Auto-generated field for ${field_name}`;
      const base = { field_name, data_type, description, context: '' };
      if (data_type === 'checkbox' || data_type === 'option-box') {
        const n = 2 + Math.floor(Math.random() * 3);
        base.options = Array.from({ length: n }, () => sampleOptions[Math.floor(Math.random() * sampleOptions.length)]);
      }
      if (data_type === 'table') {
        const n = 2 + Math.floor(Math.random() * 3);
        base.columns = Array.from({ length: n }, (_, idx) => sampleColumns[idx % sampleColumns.length]);
      }
      fields.push(base);
    }
    return fields;
  },

  _openModal: async (templateId, existing) => {
    // inject modal if needed
    let modal = document.getElementById('tcModal');
    if (!modal) {
      const host = document.body;
      const html = await DOM.loadHTML('components/html/template-config-modal.html');
      const wrap = document.createElement('div');
      wrap.innerHTML = html;
      host.appendChild(wrap.firstElementChild);
      modal = document.getElementById('tcModal');
    }

    const close = () => modal.classList.remove('show');
    const typeEl = document.getElementById('tcFieldType');
    const nameEl = document.getElementById('tcFieldName');
    const descEl = document.getElementById('tcFieldDesc');
    const ctxEl = document.getElementById('tcFieldContext');
    const titleEl = document.getElementById('tcModalTitle');
    const submitEl = document.getElementById('tcSubmit');
    const closeEl = document.getElementById('tcModalClose');
    const cancelEl = document.getElementById('tcCancel');
    const optWrap = document.getElementById('tcOptionsWrap');
    const colWrap = document.getElementById('tcColumnsWrap');
    const optList = document.getElementById('tcOptionsList');
    const colList = document.getElementById('tcColumnsList');
    const optInput = document.getElementById('tcOptionInput');
    const colInput = document.getElementById('tcColumnInput');
    const addOpt = document.getElementById('tcAddOption');
    const addCol = document.getElementById('tcAddColumn');

    const state = {
      mode: existing ? 'edit' : 'add',
      original: existing || null,
      options: existing?.options ? [...existing.options] : [],
      columns: existing?.columns ? [...existing.columns] : []
    };

    titleEl.textContent = state.mode === 'edit' ? 'Edit Field' : 'Add Field';
    nameEl.value = existing?.field_name || '';
    descEl.value = existing?.description || '';
    ctxEl.value = existing?.context || '';
    typeEl.value = existing?.data_type || 'short string';

    const renderChips = () => {
      optList.innerHTML = state.options.map(o => `<span class="tc-pill option">${DOM.escapeHTML(o)}</span>`).join('');
      colList.innerHTML = state.columns.map(c => `<span class="tc-pill column">${DOM.escapeHTML(c)}</span>`).join('');
    };
    renderChips();

    const syncVisibility = () => {
      const type = typeEl.value;
      optWrap.style.display = (type === 'checkbox' || type === 'option-box') ? 'block' : 'none';
      colWrap.style.display = (type === 'table') ? 'block' : 'none';
      validate();
    };
    const validate = () => {
      const type = typeEl.value;
      const requiredOk = nameEl.value.trim() && descEl.value.trim() && type;
      let extraOk = true;
      if (type === 'checkbox' || type === 'option-box') extraOk = state.options.length > 0;
      if (type === 'table') extraOk = state.columns.length > 0;
      let changed = true;
      if (state.mode === 'edit' && state.original) {
        const current = {
          field_name: nameEl.value.trim(),
          data_type: type,
          description: descEl.value.trim(),
          context: ctxEl.value.trim(),
          options: state.options,
          columns: state.columns
        };
        const orig = {
          field_name: state.original.field_name || '',
          data_type: state.original.data_type || '',
          description: state.original.description || '',
          context: state.original.context || '',
          options: state.original.options || [],
          columns: state.original.columns || []
        };
        changed = JSON.stringify(current) !== JSON.stringify(orig);
      }
      submitEl.disabled = !(requiredOk && extraOk && changed);
    };

    typeEl.onchange = syncVisibility;
    nameEl.oninput = validate;
    descEl.oninput = validate;
    ctxEl.oninput = validate;

    addOpt.onclick = () => {
      const v = (optInput.value || '').trim();
      if (!v) return;
      state.options.push(v);
      optInput.value = '';
      renderChips();
      validate();
    };
    addCol.onclick = () => {
      const v = (colInput.value || '').trim();
      if (!v) return;
      state.columns.push(v);
      colInput.value = '';
      renderChips();
      validate();
    };

    const submit = async () => {
      const payload = {
        field_name: nameEl.value.trim(),
        data_type: typeEl.value,
        description: descEl.value.trim(),
        context: (ctxEl.value || '').trim(),
      };
      if (payload.data_type === 'checkbox' || payload.data_type === 'option-box') {
        payload.options = state.options;
      } else if (payload.data_type === 'table') {
        payload.columns = state.columns;
      }

      if (state.mode === 'add') {
        await SchemaAPI.addField(templateId, payload);
      } else {
        // remove keys that don't apply to the type for updates too
        if (payload.data_type === 'table') delete payload.options;
        if (payload.data_type !== 'table') delete payload.columns;
        await SchemaAPI.updateField(templateId, state.original.field_name, payload);
      }

      // refresh list after mutation
      await transactionstemplateConfigPage._reloadFields(templateId);
      close();
    };

    submitEl.onclick = submit;
    cancelEl.onclick = close;
    closeEl.onclick = close;

    modal.classList.add('show');
    syncVisibility();
  }
};

window.transactionstemplateConfigPage = transactionstemplateConfigPage;


