(function(){
  const urlById = new Map();
  let pendingUrl = null;

  function setPending(file){
    if (pendingUrl) {
      try { URL.revokeObjectURL(pendingUrl); } catch {}
    }
    // Accept Blob or File; if it's a string URL, store directly
    if (!file) {
      pendingUrl = null;
    } else if (typeof file === 'string') {
      pendingUrl = file;
    } else {
      try { pendingUrl = URL.createObjectURL(file); } catch { pendingUrl = null; }
    }
    console.log('[Blobs] setPending', { hasFile: !!file, pendingUrl });
    return pendingUrl;
  }

  function attachToId(templateId){
    if (!templateId || !pendingUrl) {
      console.log('[Blobs] attachToId skipped', { templateId, hasPending: !!pendingUrl });
      return null;
    }
    urlById.set(templateId, pendingUrl);
    console.log('[Blobs] attachToId ok', { templateId, url: pendingUrl });
    pendingUrl = null;
    return urlById.get(templateId);
  }

  function getUrl(templateId){
    const url = urlById.get(templateId) || null;
    console.log('[Blobs] getUrl', { templateId, hasUrl: !!url });
    return url;
  }

  async function getBytes(templateId){
    const url = urlById.get(templateId) || null;
    if (!url) return null;
    try {
      const res = await fetch(url, { cache: 'no-store' });
      const buf = await res.arrayBuffer();
      return new Uint8Array(buf);
    } catch { return null; }
  }

  function clear(templateId){
    const u = urlById.get(templateId);
    if (u) {
      try { URL.revokeObjectURL(u); } catch {}
      urlById.delete(templateId);
      console.log('[Blobs] clear', { templateId, cleared: true });
    } else {
      console.log('[Blobs] clear skipped', { templateId, hadUrl: false });
    }
  }

  window.TemplateBlobs = { setPending, attachToId, getUrl, getBytes, clear };
})(); 