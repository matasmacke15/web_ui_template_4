// Transactions / Templates (API-driven)
const transactionstemplatesPage = {
  render: async () => {
    console.log('[Templates] Render start');
    const html = await DOM.loadHTML('pages/transactions/templates.html');
    console.log('[Templates] Render complete');
    return html;
  },

  _initialized: false,
  _cache: null,
  _renderToken: 0,

  init: async () => {
    console.log('[Templates] Init start');
    const modalHost = DOM.select('#templateModalHost');
    if (modalHost) modalHost.innerHTML = await DOM.loadHTML('components/html/template-modal.html');

    // Re-select modal elements each init (content reloaded above)
    const modalEl = DOM.select('#templateModal');
    const closeBtn = DOM.select('#templateModalClose');
    const submitBtn = DOM.select('#templateModalSubmit');
    const fieldName = DOM.select('#tplName');
    const fieldId = DOM.select('#tplId');
    const fieldDoc = DOM.select('#tplDocName');
    const fieldSub = DOM.select('#tplSubheading');

    let templates = transactionstemplatesPage._cache || [];
    let uploadedFileName = null;

    const loadTemplates = async (force = false) => {
      console.log('[Templates] Load list', { force });
      if (!force && transactionstemplatesPage._cache) {
        console.log('[Templates] Using cached list; size:', transactionstemplatesPage._cache.length);
        templates = transactionstemplatesPage._cache;
        await transactionstemplatesPage._hydrateBlobsOnce?.(templates);
        await renderGrid();
        return;
      }
      try {
        const data = await TemplatesAPI.getTemplates();
        transactionstemplatesPage._cache = Array.isArray(data) ? data : [];
        templates = transactionstemplatesPage._cache;
        await transactionstemplatesPage._hydrateBlobsOnce?.(templates);
      } catch (e) {
        console.error('API load error:', e);
        transactionstemplatesPage._cache = [];
        templates = [];
      }
      await renderGrid();
    };

    const hideModal = () => {
      console.log('[Templates] Hiding modal');
      modalEl?.classList.remove('show');
      FileUpload.clearSelected();
      uploadedFileName = null;
    };

    // Always (re)bind modal handlers (modal DOM is freshly injected above)
    closeBtn?.addEventListener('click', hideModal);
    submitBtn?.addEventListener('click', async () => {
      const name = fieldName?.value.trim();
      const id = fieldId?.value.trim();
      const document_name = uploadedFileName || (fieldDoc?.value?.trim() || 'Document.pdf');
      const document_subheading = (fieldSub?.value.trim() || '');
      if (!name || !id) {
        alert('Please provide at least Name and ID');
        return;
      }
      try {
        // First upload the document if present so it is saved on disk
        try {
          const pending = FileUpload.selectedFile;
          if (pending) {
            console.log('[Templates] Uploading document to server');
            await TemplatesAPI.uploadDocument(id, pending);
            // Ensure document_name aligns with uploaded file
            if (pending.name) document_name = pending.name;
          }
        } catch (uerr) {
          console.warn('[Templates] Document upload failed', uerr);
        }
        console.log('[Templates] Submitting new template', { id, name, document_name });
        const created = await TemplatesAPI.addTemplate({ name, id, document_name, document_subheading, mask_available: false });
        console.log('[Templates] Attaching pending blob to id', id);
        TemplateBlobs.attachToId(id);
        transactionstemplatesPage._cache = [...(transactionstemplatesPage._cache || []), created];
        templates = transactionstemplatesPage._cache;
        hideModal();
        await renderGrid();
      } catch (e) {
        alert(e.message || 'Failed to add template');
      }
    });

    // Always (re)mount the upload component on each visit
    const uploadMount = DOM.select('#templatesUpload');
    if (uploadMount) await FileUpload.mount(uploadMount, {
      scope: 'templates',
      onSelect: async (file) => {
        const incomingName = file?.name || 'Document.pdf';
        console.log('[Templates] File selected', { name: incomingName });
        try {
          const current = transactionstemplatesPage._cache || await TemplatesAPI.getTemplates();
          const exists = current.some(t => t.document_name === incomingName);
          console.log('[Templates] Duplicate check', { exists });
          if (exists) {
            alert('A template with this document name already exists. Please delete it first or choose a different file.');
            FileUpload.clearSelected();
            return;
          }
        } catch (e) {
          console.warn('[Templates] Duplicate pre-check failed; proceeding', e);
        }
        uploadedFileName = incomingName;
        TemplateBlobs.setPending(file);
        if (fieldDoc) {
          fieldDoc.value = uploadedFileName;
          fieldDoc.disabled = true;
        }
        const listEl = uploadMount.querySelector('#fileList');
        if (listEl) listEl.style.display = 'none';
        console.log('[Templates] Opening modal for new template');
        modalEl?.classList.add('show');
      }
    });

    // One-time blob hydration helper attached to page object to avoid redeclares
    transactionstemplatesPage._hydrateBlobsOnce = async (list) => {
      if (!Array.isArray(list) || !list.length) return;
      if (transactionstemplatesPage._hydrated) return;
      transactionstemplatesPage._hydrated = true;
      const tasks = list.map(async (tpl) => {
        if (!tpl || !tpl.document_name || !tpl.id) return;
        const url = new URL(`data/templates/${encodeURIComponent(tpl.document_name)}`, window.location.href);
        try {
          console.log('[Templates] Fetching PDF for', tpl.id, tpl.document_name);
          const res = await fetch(url, { cache: 'no-store' });
          if (!res.ok) { console.warn('[Templates] PDF not found for', tpl.document_name); return; }
          const blob = await res.blob();
          TemplateBlobs.setPending(blob);
          TemplateBlobs.attachToId(tpl.id);
          console.log('[Templates] PDF hydrated for', tpl.id);
        } catch (e) {
          console.warn('[Templates] Error hydrating', tpl.document_name, e);
        }
      });
      await Promise.allSettled(tasks);
    };

    const renderGrid = async () => {
      const token = ++transactionstemplatesPage._renderToken;
      const grid = DOM.select('#templatesGrid');
      if (!grid) return;
      grid.innerHTML = '';
      const cardTmpl = await DOM.loadHTML('components/html/template-card.html');
      const emptyTmpl = await DOM.loadHTML('components/html/empty-templates.html');
      if (token !== transactionstemplatesPage._renderToken) return; // stale
      if (!templates.length) {
        grid.innerHTML = emptyTmpl;
        return;
      }
      const frag = document.createDocumentFragment();
      for (const tpl of templates) {
        const maskClass = tpl.mask_available ? 'mask-yes' : 'mask-no';
        const maskLabel = tpl.mask_available ? 'mask' : 'no mask';
        let filled = '';
        try {
          filled = cardTmpl
            .replace(/\{\{ID\}\}/g, tpl.id)
            .replace(/\{\{NAME\}\}/g, tpl.name)
            .replace(/\{\{SUBHEADING\}\}/g, tpl.document_subheading || '')
            .replace(/\{\{DOCUMENT_NAME\}\}/g, tpl.document_name)
            .replace(/\{\{MASK_CLASS\}\}/g, maskClass)
            .replace(/\{\{MASK_LABEL\}\}/g, maskLabel);
        } catch {}
        if (!filled) continue;
        const wrap = document.createElement('div');
        wrap.innerHTML = filled;
        const card = wrap.firstElementChild;
        if (!card) continue;

        const btnView = card.querySelector('.btn-view');
        const btnConfig = card.querySelector('.btn-config');
        const btnDelete = card.querySelector('.btn-delete');

        // Disable view if no blob available
        const hasUrl = !!TemplateBlobs.getUrl(tpl.id);
        if (btnView && !hasUrl) {
          btnView.disabled = true;
        }

        btnView?.addEventListener('click', () => {
          const url = TemplateBlobs.getUrl(tpl.id);
          console.log('[Templates] View clicked', { id: tpl.id, hasBlob: !!url });
          if (url) FileUpload.viewBlobUrl(url);
          else {
            console.warn('[Templates] No blob available for view');
          }
        });
        btnConfig?.addEventListener('click', () => {
          Router.navigate(`/transactions/templates/configure/${encodeURIComponent(tpl.id)}`);
        });
        btnDelete?.addEventListener('click', async () => {
          const ok = confirm(`Delete template "${tpl.name}"?`);
          if (!ok) return;
          try {
            console.log('[Templates] Deleting template', tpl.id);
            await TemplatesAPI.deleteTemplate(tpl.id);
            console.log('[Templates] Clearing blob for', tpl.id);
            TemplateBlobs.clear(tpl.id);
            transactionstemplatesPage._cache = (transactionstemplatesPage._cache || []).filter(t => t.id !== tpl.id);
            templates = transactionstemplatesPage._cache;
            await renderGrid();
          } catch (e) {
            alert(e.message || 'Failed to delete');
          }
        });

        frag.appendChild(card);
      }
      if (token !== transactionstemplatesPage._renderToken) return; // stale
      grid.innerHTML = '';
      grid.appendChild(frag);
      console.log('[Templates] Grid rendered with', templates.length, 'items');
    };

    await loadTemplates(false);
    console.log('[Templates] Init complete');
  }
};

window.transactionstemplatesPage = transactionstemplatesPage; 