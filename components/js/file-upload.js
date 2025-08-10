const FileUpload = {
  selectedFile: null,
  isLocked: false,
  overlay: null,
  overlayFrame: null,
  onSelect: null,
  persistenceKey: 'extractionState',
  _filesByScope: new Map(),
  _scope: 'global',
  // Max file size (bytes) safeguard; generous to avoid blocking typical PDFs
  _maxFileSizeBytes: 100 * 1024 * 1024, // 100MB
  persistState: () => {
    try {
      const state = { hasFile: !!FileUpload.selectedFile, fileName: FileUpload.selectedFile?.name || null };
      localStorage.setItem(FileUpload.persistenceKey, JSON.stringify(state));
      console.log('[FileUpload] State persisted', state);
    } catch (e) { console.warn('[FileUpload] Persist failed', e); }
  },
  loadState: () => {
    try {
      const raw = localStorage.getItem(FileUpload.persistenceKey);
      if (!raw) return null;
      const state = JSON.parse(raw);
      console.log('[FileUpload] Loaded persisted state', state);
      return state;
    } catch (e) { console.warn('[FileUpload] Load persist failed', e); return null; }
  },

  mount: async (container, options = {}) => {
    console.log('[FileUpload] Mounting upload component');
    FileUpload._scope = options.scope || 'global';
    const markup = await DOM.loadHTML('components/html/file-upload.html');
    DOM.setContent(container, markup);

    FileUpload.onSelect = typeof options.onSelect === 'function' ? options.onSelect : null;
    console.log('[FileUpload] onSelect set?', !!FileUpload.onSelect);

    const uploadArea = container.querySelector('#uploadArea');
    const fileInput = container.querySelector('#fileInput');
    const fileError = container.querySelector('#fileError');
    const fileList = container.querySelector('#fileList');
    const fileItems = container.querySelector('#fileItems');
    const overlay = container.querySelector('#viewerOverlay');
    const overlayFrame = container.querySelector('#overlayFrame');
    const overlayClose = container.querySelector('#overlayClose');
    const extractBtn = document.getElementById('extractBtn');
    const deleteBtn = document.getElementById('deleteBtn');

    FileUpload.overlay = overlay;
    FileUpload.overlayFrame = overlayFrame;

    const setError = (msg) => { fileError.textContent = msg; fileError.style.display = 'block'; console.warn('[FileUpload] Error:', msg); };
    const clearError = () => { fileError.style.display = 'none'; };

    const openOverlay = (url) => {
      console.log('[FileUpload] Opening overlay viewer', { url });
      overlayFrame.src = url;
      overlay.classList.remove('hidden');
    };

    overlayClose?.addEventListener('click', () => {
      console.log('[FileUpload] Closing overlay viewer');
      overlay.classList.add('hidden');
      overlayFrame.src = '';
    });

    // Reset any previous selection and unlock UI on mount to avoid cross-page bleed
    FileUpload.isLocked = false;
    if (uploadArea) uploadArea.classList.remove('disabled');
    FileUpload.clearSelected();
    if (extractBtn) extractBtn.disabled = true;
    if (deleteBtn) deleteBtn.disabled = true;

    const renderFileItem = (file) => {
      fileItems.innerHTML = '';
      const item = document.createElement('div');
      item.className = 'file-item';
      item.innerHTML = `
        <div class="file-info">
          <div class="file-icon">📄</div>
          <div class="file-details">
            <h4>${file.name}</h4>
            <p>${(file.size/1024/1024).toFixed(2)} MB</p>
          </div>
        </div>
        <button class="view-btn" type="button">View</button>
      `;
      fileItems.appendChild(item);

      const viewBtn = item.querySelector('.view-btn');
      viewBtn.addEventListener('click', () => {
        const url = URL.createObjectURL(file);
        console.log('[FileUpload] Preview click');
        openOverlay(url);
      });
      if (deleteBtn) deleteBtn.disabled = false;
    };

    const handleFile = (file) => {
      console.log('[FileUpload] Handling file', file ? { name: file.name, type: file.type, size: file.size } : null);
      clearError();
      if (!file) {
        setError('Please select a file.');
        extractBtn && (extractBtn.disabled = true);
        return;
      }
      const hasPdfExt = /\.pdf$/i.test(file.name || '');
      const isPdfType = typeof file.type === 'string' && /pdf/i.test(file.type);
      if (!hasPdfExt && !isPdfType) {
        setError('Please select a valid PDF file (.pdf).');
        extractBtn && (extractBtn.disabled = true);
        return;
      }
      if (typeof file.size === 'number' && file.size > FileUpload._maxFileSizeBytes) {
        const mb = (FileUpload._maxFileSizeBytes / (1024*1024)).toFixed(0);
        setError(`File is too large. Maximum size is ${mb} MB.`);
        extractBtn && (extractBtn.disabled = true);
        return;
      }
      fileList.style.display = 'block';
      renderFileItem(file);
      // Store selection scoped by page so templates and extraction are isolated
      FileUpload.selectedFile = file;
      FileUpload._filesByScope.set(FileUpload._scope, file);
      extractBtn && (extractBtn.disabled = false);
      if (deleteBtn) deleteBtn.disabled = false;
      // If we're on the extraction page, perform validation toggle check here (no external wiring needed)
      if (FileUpload._scope === 'extraction') {
        try {
          const t = document.getElementById('validateToggle');
          if (t && window.ValidationUtils) {
            ValidationUtils.probeTestJsonForFileName(file.name)
              .then(({ exists }) => {
                t.disabled = !exists;
                console.log('[FileUpload] Validation toggle', exists ? 'enabled' : 'disabled');
              })
              .catch(() => { t.disabled = true; });
          }
        } catch (e) { console.warn('[FileUpload] Validation probe failed', e); }
      }
      if (FileUpload.onSelect) {
        try {
          console.log('[FileUpload] Invoking onSelect callback');
          const maybePromise = FileUpload.onSelect(file);
          if (maybePromise && typeof maybePromise.then === 'function') {
            maybePromise.catch(err => console.warn('[FileUpload] onSelect rejected', err));
          }
        } catch (err) {
          console.warn('[FileUpload] onSelect threw', err);
        }
      }
      // Broadcast selection event for pages that prefer events over callbacks
      try { document.dispatchEvent(new CustomEvent('fileupload:selected', { detail: { scope: FileUpload._scope, file } })); } catch {}
      // Reset the input value so selecting the same file again re-triggers change
      if (fileInput) fileInput.value = '';
      /* state not persisted */
    };

    const blocked = (e) => { if (FileUpload.isLocked) { e.preventDefault(); e.stopPropagation(); } };

    uploadArea.addEventListener('click', (e) => {
      blocked(e);
      if (!FileUpload.isLocked) {
        console.log('[FileUpload] Picker opening; resetting input value to allow same-file reselect');
        fileInput.value = '';
        fileInput.click();
      }
    });
    uploadArea.addEventListener('dragover', (e) => { e.preventDefault(); if (!FileUpload.isLocked) uploadArea.classList.add('dragover'); });
    uploadArea.addEventListener('dragleave', () => { if (!FileUpload.isLocked) uploadArea.classList.remove('dragover'); });
    uploadArea.addEventListener('drop', (e) => {
      e.preventDefault(); if (FileUpload.isLocked) return; uploadArea.classList.remove('dragover');
      const f = e.dataTransfer?.files?.[0];
      console.log('[FileUpload] File dropped');
      handleFile(f);
      if (fileInput) fileInput.value = '';
    });
    fileInput.addEventListener('change', (e) => {
      console.log('[FileUpload] Input change triggered');
      if (!FileUpload.isLocked) handleFile(e.target.files[0]);
    });

    // Wire delete button
    if (deleteBtn) {
      deleteBtn.addEventListener('click', () => {
        if (FileUpload.isLocked) return;
        console.log('[FileUpload] Delete clicked - resetting UI and state');
        FileUpload.clearSelected();
        try { document.dispatchEvent(new CustomEvent('fileupload:cleared', { detail: { scope: FileUpload._scope } })); } catch {}
        deleteBtn.disabled = true;
        extractBtn && (extractBtn.disabled = true);
        // State not persisted; nothing to clear
      });
    }
  },

  clearSelected: () => {
    console.log('[FileUpload] Clearing selected file');
    FileUpload.selectedFile = null;
    if (FileUpload._scope) {
      FileUpload._filesByScope.delete(FileUpload._scope);
    }
    const fileList = document.getElementById('fileList');
    const fileItems = document.getElementById('fileItems');
    const input = document.getElementById('fileInput');
    const extractBtn = document.getElementById('extractBtn');
    const deleteBtn = document.getElementById('deleteBtn');
    if (fileList) fileList.style.display = 'none';
    if (fileItems) fileItems.innerHTML = '';
    if (input) input.value = '';
    if (extractBtn) extractBtn.disabled = true;
    if (deleteBtn) deleteBtn.disabled = true;
    /* state not persisted */
  },

  forceReset: () => {
    console.log('[FileUpload] Force resetting state and UI');
    FileUpload.isLocked = false;
    const uploadArea = document.getElementById('uploadArea');
    if (uploadArea) uploadArea.classList.remove('disabled');
    FileUpload.clearSelected();
  },

  lock: (locked) => {
    console.log('[FileUpload] Lock state', { locked });
    FileUpload.isLocked = locked;
    const uploadArea = document.getElementById('uploadArea');
    if (uploadArea) {
      if (locked) uploadArea.classList.add('disabled');
      else uploadArea.classList.remove('disabled');
    }
    const btn = document.getElementById('extractBtn');
    if (btn) btn.disabled = locked || !FileUpload.selectedFile;
    const deleteBtn = document.getElementById('deleteBtn');
    if (deleteBtn) deleteBtn.disabled = locked || !FileUpload.selectedFile;
  },

  viewBlobUrl: (url) => {
    if (FileUpload.overlay && FileUpload.overlayFrame) {
      console.log('[FileUpload] Viewing blob URL');
      FileUpload.overlayFrame.src = url;
      FileUpload.overlay.classList.remove('hidden');
    }
  }
};

window.FileUpload = FileUpload; 