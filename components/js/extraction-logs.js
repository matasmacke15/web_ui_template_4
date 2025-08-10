const ExtractionLogs = {
  mount: (container) => {
    const processLog = container.querySelector('#processLog');
    const logItems = container.querySelector('#logItems');
    const resultsSection = container.querySelector('#resultsSection');
    const resultsGrid = container.querySelector('#resultsGrid');
    const extractedSection = container.querySelector('#extractedFiles');
    const extractedItems = container.querySelector('#extractedItems');

    let aborted = false;

    const wait = (ms) => new Promise((resolve) => {
      const start = Date.now();
      const tick = () => {
        if (aborted) return resolve();
        const elapsed = Date.now() - start;
        if (elapsed >= ms) return resolve();
        setTimeout(tick, 75);
      };
      setTimeout(tick, 75);
    });

    const progressiveResults = [
      { title: 'Financial Summary', content: 'Extracted key financial metrics including revenue growth, profit margins, and cash flow analysis.' },
      { title: 'Risk Assessment', content: 'Identified potential risk factors and market volatility indicators across the document.' },
      { title: 'Investment Opportunities', content: 'Highlighted promising opportunities with analysis and recommendations.' }
    ];
    let resultsIndex = 0;

    const appendResultCard = () => {
      if (aborted) return;
      if (!resultsGrid || resultsIndex >= progressiveResults.length) return;
      const r = progressiveResults[resultsIndex++];
      const card = document.createElement('div');
      card.className = 'result-card glass';
      card.innerHTML = `<h4 class="result-title">${r.title}</h4><p class="result-content">${r.content}</p>`;
      resultsGrid.appendChild(card);
    };

    const resetUI = () => {
      if (processLog) processLog.style.display = 'none';
      if (logItems) logItems.innerHTML = '';
      if (resultsSection) resultsSection.classList.remove('show');
      if (resultsGrid) resultsGrid.innerHTML = '';
      if (extractedSection) extractedSection.style.display = 'none';
      if (extractedItems) extractedItems.innerHTML = '';
    };

    return {
      start: async () => {
        console.log('[ExtractionLogs] Starting log sequence');
        aborted = false;
        NavigationComponent.setDisabled?.(true);
        if (processLog) processLog.style.display = 'block';
        if (logItems) logItems.innerHTML = '';
        if (extractedSection) { extractedSection.style.display = 'none'; if (extractedItems) extractedItems.innerHTML = ''; }
        if (resultsSection) { resultsSection.classList.remove('show'); if (resultsGrid) resultsGrid.innerHTML = ''; resultsIndex = 0; }

        const steps = [
          { message: 'Initializing extraction engine', details: 'Loading AI models and algorithms' },
          { message: 'Analyzing file structure', details: 'Processing file metadata and content' },
          { message: 'Extracting financial data', details: 'Identifying key data points and patterns' },
          { message: 'Validating extracted information', details: 'Cross-referencing and quality checks' },
          { message: 'Finalizing results', details: 'Preparing output files and summaries' }
        ];

        for (let index = 0; index < steps.length; index++) {
          if (aborted) { console.log('[ExtractionLogs] Aborted before step render'); break; }
          const step = steps[index];
          console.log('[ExtractionLogs] Step start', index + 1, step.message);
          const el = document.createElement('div');
          el.className = 'log-item glass';
          el.innerHTML = `
            <div class="log-checkbox"><div class="loading-spinner"></div></div>
            <div class="log-content">
              <div class="log-message">${step.message}</div>
              <div class="log-details">${step.details}</div>
            </div>`;
          logItems.appendChild(el);
          await wait(50);
          if (aborted) { console.log('[ExtractionLogs] Aborted after step render'); break; }
          el.classList.add('show');
          window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });

          await wait(5000);
          if (aborted) { console.log('[ExtractionLogs] Aborted during wait'); break; }

          const checkbox = el.querySelector('.log-checkbox');
          checkbox.classList.add('completed');
          checkbox.innerHTML = '';
          console.log('[ExtractionLogs] Step complete', index + 1);

          if ((index === 1 || index === 3)) {
            if (resultsSection) resultsSection.classList.add('show');
            appendResultCard();
            window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
            console.log('[ExtractionLogs] Added partial result after step', index + 1);
          }

          if (index === 2 && extractedSection && extractedItems) {
            extractedSection.style.display = 'block';
            const item = document.createElement('div');
            item.className = 'file-item';
            item.innerHTML = `
              <div class="file-info">
                <div class="file-icon">📄</div>
                <div class="file-details">
                  <h4>Extracted.pdf</h4>
                  <p>Generated from uploaded document</p>
                </div>
              </div>
              <button class="view-btn" type="button">View</button>
            `;
            extractedItems.appendChild(item);
            const viewBtn = item.querySelector('.view-btn');
            viewBtn.addEventListener('click', () => {
              const blob = new Blob([new Uint8Array([0x25,0x50,0x44,0x46,0x2D])], { type: 'application/pdf' });
              const url = URL.createObjectURL(blob);
              FileUpload.viewBlobUrl(url);
            });
            window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
          }
        }

        if (!aborted && resultsIndex < progressiveResults.length) {
          if (resultsSection) resultsSection.classList.add('show');
          while (!aborted && resultsIndex < progressiveResults.length) appendResultCard();
        }
        if (!aborted) {
          window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
          if (resultsSection) {
            const finalCard = document.createElement('div');
            finalCard.className = 'result-card glass';
            finalCard.innerHTML = `<h4 class="result-title">Final Summary</h4><p class="result-content">Extraction completed successfully.</p>`;
            resultsGrid.appendChild(finalCard);
            resultsSection.classList.add('show');
            console.log('[ExtractionLogs] Final results appended');
          }
        } else {
          console.log('[ExtractionLogs] Sequence cancelled');
        }
        NavigationComponent.setDisabled?.(false);
      },
      cancel: () => {
        aborted = true;
        resetUI();
        NavigationComponent.setDisabled?.(false);
      }
    };
  },

  renderResults: (grid) => {
    // Kept for compatibility if called elsewhere; not used in progressive mode
    const results = [
      { title: 'Financial Summary', content: 'Extracted key financial metrics including revenue growth, profit margins, and cash flow analysis from 3 documents.' },
      { title: 'Risk Assessment', content: 'Identified potential risk factors and market volatility indicators across all uploaded files.' },
      { title: 'Investment Opportunities', content: 'Highlighted promising investment opportunities with detailed analysis and recommendations.' }
    ];
    grid.innerHTML = '';
    results.forEach((r) => {
      const card = document.createElement('div');
      card.className = 'result-card glass';
      card.innerHTML = `<h4 class="result-title">${r.title}</h4><p class="result-content">${r.content}</p>`;
      grid.appendChild(card);
    });
  }
};

window.ExtractionLogs = ExtractionLogs; 