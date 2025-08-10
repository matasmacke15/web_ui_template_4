// Transactions / Data Extraction
const transactionsdataextractionPage = {
  render: async () => DOM.loadHTML('pages/transactions/data-extraction.html'),

  _bound: false,
  _logsInstance: null,
  requiresValidation: false,

  init: async () => {
    console.log('[Extraction] Initializing Data Extraction page');
    // Ensure we show and log initial toggle state
    const toggle = document.getElementById('validateToggle');
    console.log('[Extraction] Toggle element found?', !!toggle);
    if (toggle) {
      toggle.checked = false;
      toggle.disabled = true;
      console.log('[Extraction] Validate toggle initialized (disabled)');
    } else {
      console.warn('[Extraction] Validate toggle element not found at init');
    }

    // Local helper (scoped to this page only) to enable/disable the Validate toggle
    const updateToggle = async () => {
      try {
        const t = document.getElementById('validateToggle');
        if (!t) return;
        const file = FileUpload.selectedFile;
        if (!file) { t.checked = false; t.disabled = true; console.log('[Extraction] Validate toggle disabled (no file)'); return; }
        const probe = await ValidationUtils.probeTestJsonForFileName(file.name);
        t.disabled = !probe.exists;
        console.log('[Extraction] Validate toggle', probe.exists ? 'enabled' : 'disabled');
      } catch (e) {
        console.warn('[Extraction] Validate toggle check failed', e);
        const t = document.getElementById('validateToggle');
        if (t) { t.checked = false; t.disabled = true; }
      }
    };
    const mountPoint = DOM.select('#uploadComponent');
    const deleteBtnOnLoad = document.getElementById('deleteBtn');
    const extractBtnOnLoad = document.getElementById('extractBtn');
    if (deleteBtnOnLoad) deleteBtnOnLoad.disabled = true;
    if (extractBtnOnLoad) extractBtnOnLoad.disabled = true;

    if (mountPoint) {
      console.log('[Extraction] Mounting FileUpload');
      await FileUpload.mount(mountPoint, {
        scope: 'extraction',
        onSelect: async () => {
          console.log('[Extraction] onSelect triggered');
          const deleteBtn = document.getElementById('deleteBtn');
          const extractBtn = document.getElementById('extractBtn');
          if (deleteBtn) deleteBtn.disabled = !FileUpload.selectedFile;
          if (extractBtn) extractBtn.disabled = !FileUpload.selectedFile;
          await updateToggle();
          // Also re-check after a tick in case DOM reflow changes
          setTimeout(() => { updateToggle(); }, 0);
        }
      });
      // Always clear and unlock any previous state when landing on the page
      FileUpload.forceReset?.();
      if (deleteBtnOnLoad) deleteBtnOnLoad.disabled = true;
      if (extractBtnOnLoad) extractBtnOnLoad.disabled = true;
      // Run an initial check to log current validation availability (no file state)
      await updateToggle();
    }

    const root = DOM.select('#extraction') || document;
    // Create or reuse a single logs instance
    if (!transactionsdataextractionPage._logsInstance) {
      transactionsdataextractionPage._logsInstance = ExtractionLogs.mount(root);
    }
    const logs = transactionsdataextractionPage._logsInstance;

    const btn = DOM.select('#extractBtn');
    const deleteBtn = DOM.select('#deleteBtn');
    const validateToggle = DOM.select('#validateToggle');
    if (validateToggle && !validateToggle.__bound) {
      validateToggle.__bound = true;
      validateToggle.addEventListener('change', (e) => {
        transactionsdataextractionPage.requiresValidation = !!e.target.checked;
        console.log('[Extraction] requiresValidation set to', transactionsdataextractionPage.requiresValidation);
      });
    }
    if (!transactionsdataextractionPage._bound) {
      // Fallback: also listen for broadcast events from FileUpload
      document.addEventListener('fileupload:selected', async (e) => {
        if (e?.detail?.scope === 'extraction') {
          console.log('[Extraction] fileupload:selected event received');
          await updateToggle();
        }
      });
document.addEventListener('fileupload:cleared', () => {
        const t = document.getElementById('validateToggle');
        if (t) { t.checked = false; t.disabled = true; }
        transactionsdataextractionPage.requiresValidation = false;
        console.log('[Extraction] fileupload:cleared event received; toggle disabled');
      });

      if (btn) {
        btn.addEventListener('click', async () => {
          console.log('[Extraction] Begin Extraction clicked');
          if (!FileUpload.selectedFile) {
            console.warn('[Extraction] No file selected');
            alert('Please upload a PDF file first');
            return;
          }
          console.log('[Extraction] requiresValidation?', transactionsdataextractionPage.requiresValidation);
          console.log('[Extraction] Locking upload and button');
          FileUpload.lock(true);
          btn.disabled = true;
          if (deleteBtn) deleteBtn.disabled = true;
          btn.textContent = 'Processing...';
          // Disable navigation during extraction
          NavigationComponent.setDisabled?.(true);
          try {
            await logs.start();
          } finally {
            console.log('[Extraction] Extraction complete, unlocking controls');
            FileUpload.lock(false);
            btn.disabled = !FileUpload.selectedFile;
            btn.textContent = 'Begin Extraction';
            if (deleteBtn) deleteBtn.disabled = !FileUpload.selectedFile;
            // Re-enable navigation after extraction
            NavigationComponent.setDisabled?.(false);
          }
        });
      }
      transactionsdataextractionPage._bound = true;

      // On route change, cancel any running logs and reset upload
      window.addEventListener('hashchange', () => {
        if (transactionsdataextractionPage._logsInstance) {
          console.log('[Extraction] Route changed; cancelling logs and clearing upload');
          transactionsdataextractionPage._logsInstance.cancel?.();
        }
        // Re-enable navigation in case it was disabled mid-process
        NavigationComponent.setDisabled?.(false);
        // Clear selected file so user can re-upload same file on return
        FileUpload.clearSelected();
        const btn = document.getElementById('extractBtn');
        const deleteBtn = document.getElementById('deleteBtn');
        if (btn) btn.disabled = true;
        if (deleteBtn) deleteBtn.disabled = true;
        const validateToggle = document.getElementById('validateToggle');
        if (validateToggle) { validateToggle.checked = false; validateToggle.disabled = true; }
      });

      // When the delete button is clicked (reset state), also disable/clear validation toggle
      if (deleteBtn && !deleteBtn.__toggleBound) {
        deleteBtn.__toggleBound = true;
        deleteBtn.addEventListener('click', () => {
          const toggle = document.getElementById('validateToggle');
          if (toggle) { toggle.checked = false; toggle.disabled = true; }
          transactionsdataextractionPage.requiresValidation = false;
          console.log('[Extraction] Deleted upload; validate toggle disabled and requiresValidation reset');
        });
      }
    }


  }
};

window.transactionsdataextractionPage = transactionsdataextractionPage; 

// Helper: enable/disable validation toggle based on presence of matching test JSON
transactionsdataextractionPage._updateValidationToggle = async () => {
  try {
    const toggle = document.getElementById('validateToggle');
    if (!toggle) return;
    const file = FileUpload.selectedFile;
    if (!file) { toggle.checked = false; toggle.disabled = true; console.log('[Extraction] Validate toggle disabled (no file)'); return; }
    // Build expected JSON name: replace .pdf with .json (case-insensitive)
    const expected = file.name.replace(/\.pdf$/i, '.json');
    const url = `${window.location.origin}/data/test/${encodeURIComponent(expected)}`;
    console.log('[Extraction] Checking validation data', { expected, url });
    // Use GET to be compatible with static servers that don't implement HEAD correctly
    const res = await fetch(url, { method: 'GET', cache: 'no-store' }).catch(() => ({ ok: false }));
    const exists = res.ok;
    toggle.disabled = !exists;
    if (exists) {
      console.log('[Extraction] Matching test JSON found for uploaded file', { expected });
    } else {
      console.log('[Extraction] No matching test JSON found for uploaded file', { expected });
    }
    console.log('[Extraction] Validate toggle', exists ? 'enabled' : 'disabled');
  } catch (e) {
    console.warn('[Extraction] Validate toggle check failed', e);
    const toggle = document.getElementById('validateToggle');
    if (toggle) { toggle.checked = false; toggle.disabled = true; }
  }
};