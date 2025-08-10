// Validation utilities shared across pages/components
// Provides a probe for the presence of a test JSON corresponding to a PDF filename

const ValidationUtils = {
  // Given a PDF filename, check if a matching JSON exists under data/test/
  // Returns: { exists: boolean, expected: string, url: string }
  probeTestJsonForFileName: async (fileName) => {
    try {
      const expected = String(fileName || '').replace(/\.pdf$/i, '.json');
      const url = new URL(`data/test/${encodeURIComponent(expected)}`, window.location.href).toString();
      console.log('[Validation] Probing for test JSON', { expected, url });
      const res = await fetch(url, { method: 'GET', cache: 'no-store' });
      const exists = !!res.ok;
      console.log('[Validation]', exists ? 'Found test JSON' : 'No test JSON found', { expected });
      return { exists, expected, url };
    } catch (e) {
      console.warn('[Validation] Probe failed', e);
      const expected = String(fileName || '').replace(/\.pdf$/i, '.json');
      const url = new URL(`data/test/${encodeURIComponent(expected)}`, window.location.href).toString();
      return { exists: false, expected, url };
    }
  }
};

window.ValidationUtils = ValidationUtils;


