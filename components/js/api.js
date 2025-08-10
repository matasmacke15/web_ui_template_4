(function(){
  const base = `${window.location.origin}/api/templates`;

  async function getTemplates(){
    console.log('[API] GET', base);
    const res = await fetch(base, { cache: 'no-store' });
    if (!res.ok) {
      console.error('[API] GET failed', res.status);
      throw new Error('Failed to fetch templates');
    }
    const data = await res.json();
    console.log('[API] GET ok, count:', Array.isArray(data)? data.length : 'n/a');
    return data;
  }

  async function addTemplate(payload){
    console.log('[API] POST', base, payload);
    const res = await fetch(base, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const body = res.headers.get('content-type')?.includes('application/json') ? await res.json() : null;
    if (!res.ok) {
      console.error('[API] POST failed', res.status, body);
      const message = (body && (body.detail || body.error)) || `Failed to add template (${res.status})`;
      throw new Error(message);
    }
    console.log('[API] POST ok', body);
    return body;
  }

  async function deleteTemplate(id){
    const url = `${base}/${encodeURIComponent(id)}`;
    console.log('[API] DELETE', url);
    const res = await fetch(url, { method: 'DELETE' });
    if (!res.ok && res.status !== 204) {
      console.error('[API] DELETE failed', res.status);
      throw new Error('Failed to delete template');
    }
    console.log('[API] DELETE ok');
  }

  async function updateTemplate(id, updates){
    const url = `${base}/${encodeURIComponent(id)}`;
    console.log('[API] PUT', url, updates);
    const res = await fetch(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates)
    });
    const isJson = res.headers.get('content-type')?.includes('application/json');
    const body = isJson ? await res.json() : null;
    if (!res.ok) {
      console.error('[API] PUT failed', res.status, body);
      const message = (body && (body.detail || body.error)) || `Failed to update template (${res.status})`;
      throw new Error(message);
    }
    console.log('[API] PUT ok', body);
    return body;
  }

  async function uploadDocument(id, file){
    const url = `${base}/${encodeURIComponent(id)}/document`;
    console.log('[API] POST (upload)', url, { name: file?.name, size: file?.size });
    const form = new FormData();
    form.append('file', file);
    const res = await fetch(url, { method: 'POST', body: form });
    const body = res.headers.get('content-type')?.includes('application/json') ? await res.json() : null;
    if (!res.ok) {
      console.error('[API] UPLOAD failed', res.status, body);
      const message = (body && (body.detail || body.error)) || `Failed to upload document (${res.status})`;
      throw new Error(message);
    }
    console.log('[API] UPLOAD ok', body);
    return body;
  }

  window.TemplatesAPI = { getTemplates, addTemplate, deleteTemplate, updateTemplate, uploadDocument };

  // Schema API
  const schemaBase = `${window.location.origin}/api/schemas`;

  async function getSchema(templateId){
    const url = `${schemaBase}/${encodeURIComponent(templateId)}`;
    console.log('[API] GET', url);
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error(`Failed to fetch schema (${res.status})`);
    return await res.json();
  }

  async function addField(templateId, field){
    const url = `${schemaBase}/${encodeURIComponent(templateId)}`;
    console.log('[API] POST', url, field);
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(field) });
    const isJson = res.headers.get('content-type')?.includes('application/json');
    const body = isJson ? await res.json() : null;
    if (!res.ok) throw new Error((body && (body.detail || body.error)) || `Failed to add field (${res.status})`);
    return body;
  }

  async function updateField(templateId, fieldName, updates){
    const url = `${schemaBase}/${encodeURIComponent(templateId)}/${encodeURIComponent(fieldName)}`;
    console.log('[API] PUT', url, updates);
    const res = await fetch(url, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(updates) });
    const isJson = res.headers.get('content-type')?.includes('application/json');
    const body = isJson ? await res.json() : null;
    if (!res.ok) throw new Error((body && (body.detail || body.error)) || `Failed to update field (${res.status})`);
    return body;
  }

  async function deleteField(templateId, fieldName){
    const url = `${schemaBase}/${encodeURIComponent(templateId)}/${encodeURIComponent(fieldName)}`;
    console.log('[API] DELETE', url);
    const res = await fetch(url, { method: 'DELETE' });
    if (!res.ok && res.status !== 204) throw new Error(`Failed to delete field (${res.status})`);
  }

  window.SchemaAPI = { getSchema, addField, updateField, deleteField };

  // Mask API
  const maskBase = `${window.location.origin}/api/masks`;
  async function getMask(templateId){
    const url = `${maskBase}/${encodeURIComponent(templateId)}`;
    console.log('[API] GET', url);
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error(`Failed to fetch mask (${res.status})`);
    return await res.json();
  }
  async function uploadMask(templateId, file){
    const url = `${maskBase}/${encodeURIComponent(templateId)}`;
    console.log('[API] POST (mask)', url);
    const form = new FormData(); form.append('file', file);
    const res = await fetch(url, { method: 'POST', body: form });
    const body = res.headers.get('content-type')?.includes('application/json') ? await res.json() : null;
    if (!res.ok) throw new Error((body && (body.detail || body.error)) || `Failed to upload mask (${res.status})`);
    return body;
  }
  async function deleteMask(templateId){
    const url = `${maskBase}/${encodeURIComponent(templateId)}`;
    console.log('[API] DELETE (mask)', url);
    const res = await fetch(url, { method: 'DELETE' });
    if (!res.ok && res.status !== 204) throw new Error(`Failed to delete mask (${res.status})`);
  }

  window.MaskAPI = { getMask, uploadMask, deleteMask };
})(); 