from __future__ import annotations

from pathlib import Path
from typing import Any, List, Dict

from fastapi import FastAPI, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from fastapi import UploadFile, File
import json
import os
import re


ROOT = Path(__file__).resolve().parent
DATA_DIR = ROOT / "data"
DATA_DIR.mkdir(exist_ok=True)
TEMPLATES_PATH = DATA_DIR / "templates.json"


def _read_templates() -> List[Dict[str, Any]]:
    try:
        if not TEMPLATES_PATH.exists():
            return []
        raw = TEMPLATES_PATH.read_text("utf-8")
        data = json.loads(raw)
        return data if isinstance(data, list) else []
    except Exception as exc:
        raise exc


def _write_templates(items: List[Dict[str, Any]]) -> None:
    TEMPLATES_PATH.write_text(json.dumps(items, indent=2), encoding="utf-8")


class TemplateIn(BaseModel):
    name: str
    id: str
    document_name: str
    document_subheading: str | None = ""
    mask_available: bool | None = False


app = FastAPI(title="Web UI Template API", version="1.0")
_SAFE_NAME_RE = re.compile(r"[^A-Za-z0-9._-]+")

def _sanitize_filename(name: str) -> str:
    # Keep basename only, strip directories
    safe = os.path.basename(name or "")
    # Normalize whitespace and remove dangerous chars
    safe = _SAFE_NAME_RE.sub("_", safe).strip("._")
    return safe or "file"

PDF_MAX_BYTES = 100 * 1024 * 1024  # 100 MB

async def _validate_and_read_pdf(upload: UploadFile) -> bytes:
    if not upload:
        raise HTTPException(status_code=400, detail="No file uploaded")
    # Read content
    data = await upload.read()
    if not data:
        raise HTTPException(status_code=400, detail="Empty file")
    if len(data) > PDF_MAX_BYTES:
        raise HTTPException(status_code=413, detail="File too large")
    # Minimal magic check for PDF: %PDF at start
    if not (len(data) >= 4 and data[:4] == b"%PDF"):
        raise HTTPException(status_code=400, detail="Invalid PDF file")
    return data


# Same-origin usage by default; keep CORS flexible for local dev if needed
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/templates")
def get_templates() -> List[Dict[str, Any]]:
    try:
        items = _read_templates()
        schemas_dir = DATA_DIR / "schemas"
        for item in items:
            tid = item.get("id")
            has_entries = False
            if tid:
                p = schemas_dir / f"{tid}.json"
                if p.exists():
                    try:
                        doc = json.loads(p.read_text("utf-8"))
                        schema = doc.get("schema", [])
                        has_entries = isinstance(schema, list) and len(schema) > 0
                    except Exception:
                        has_entries = False
            # Mask is available only if schema has entries
            item["mask_available"] = bool(has_entries)
        return items
    except Exception as exc:
        raise HTTPException(status_code=500, detail="Failed to read templates") from exc


@app.post("/api/templates", status_code=201)
def add_template(payload: TemplateIn) -> Dict[str, Any]:
    try:
        # Read current list and validate BEFORE writing
        items = _read_templates()
        if any(t.get("id") == payload.id for t in items):
            raise HTTPException(status_code=409, detail="Template with this ID already exists")
        if any(t.get("document_name") == payload.document_name for t in items):
            raise HTTPException(status_code=409, detail="Template with this document_name already exists")
        entry: Dict[str, Any] = {
            "name": payload.name,
            "id": payload.id,
            "document_name": payload.document_name,
            "document_subheading": payload.document_subheading or "",
            # mask availability is driven by presence of a schema file on read
            "mask_available": False,
        }
        # Append and write after successful validation
        items.append(entry)
        _write_templates(items)
        # Ensure a schema file exists for this template (empty schema by default)
        schema_path = DATA_DIR / "schemas" / f"{payload.id}.json"
        schema_path.parent.mkdir(parents=True, exist_ok=True)
        if not schema_path.exists():
            schema_doc = {
                "name": payload.name,
                "id": payload.id,
                "document_name": payload.document_name,
                "document_subheading": payload.document_subheading or "",
                "schema": []
            }
            schema_path.write_text(json.dumps(schema_doc, indent=2), encoding="utf-8")
        return entry
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail="Failed to add template") from exc


@app.delete("/api/templates/{template_id}", status_code=204)
def delete_template(template_id: str) -> Response:
    try:
        items = _read_templates()
        # Capture document name for potential deletion
        doc_name = None
        for t in items:
            if t.get("id") == template_id:
                doc_name = t.get("document_name")
                break
        next_items = [t for t in items if t.get("id") != template_id]
        if len(next_items) == len(items):
            raise HTTPException(status_code=404, detail="Not found")
        _write_templates(next_items)
        # Also delete corresponding schema file if exists
        try:
            schema_path = DATA_DIR / "schemas" / f"{template_id}.json"
            if schema_path.exists():
                os.remove(schema_path)
        except Exception:
            pass
        # Delete the template PDF if no other template references it
        try:
            if doc_name:
                still_used = any(t.get("document_name") == doc_name for t in next_items)
                if not still_used:
                    pdf_path = DATA_DIR / "templates" / doc_name
                    if pdf_path.exists():
                        os.remove(pdf_path)
        except Exception:
            pass
        return Response(status_code=204)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail="Failed to delete template") from exc


@app.put("/api/templates/{template_id}")
def update_template(template_id: str, updates: Dict[str, Any]) -> Dict[str, Any]:
    try:
        items = _read_templates()
        for idx, item in enumerate(items):
            if item.get("id") == template_id:
                updated = {**item, **(updates or {})}
                items[idx] = updated
                _write_templates(items)
                return updated
        raise HTTPException(status_code=404, detail="Not found")
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail="Failed to update template") from exc


@app.post("/api/templates/{template_id}/document", status_code=201)
async def upload_template_document(template_id: str, file: UploadFile = File(...)) -> Dict[str, Any]:
    try:
        # Save uploaded file under data/templates/<safe_filename>
        contents = await _validate_and_read_pdf(file)
        safe_name = _sanitize_filename(file.filename)
        if not safe_name.lower().endswith(".pdf"):
            safe_name = f"{safe_name}.pdf"
        target = DATA_DIR / "templates" / safe_name
        target.parent.mkdir(parents=True, exist_ok=True)
        # Prevent duplicate document_name across different templates
        items = _read_templates()
        for t in items:
            # If another template (id != template_id) already references this filename, block it
            if t.get("id") != template_id and t.get("document_name") == safe_name:
                raise HTTPException(status_code=409, detail="A template with this document_name already exists")

        target.write_bytes(contents)

        # Update template's document_name if needed
        old_doc_name = None
        for idx, item in enumerate(items):
            if item.get("id") == template_id:
                # Track old name to clean up if unused after update
                old_doc_name = item.get("document_name")
                item["document_name"] = safe_name
                items[idx] = item
                _write_templates(items)
                break

        # Ensure schema file exists for this template
        schema_path = DATA_DIR / "schemas" / f"{template_id}.json"
        schema_path.parent.mkdir(parents=True, exist_ok=True)
        if not schema_path.exists():
            # Create with empty schema entries
            base = next((t for t in items if t.get("id") == template_id), {"name": "", "document_subheading": ""})
            schema_doc = {
                "name": base.get("name", ""),
                "id": template_id,
                "document_name": safe_name,
                "document_subheading": base.get("document_subheading", ""),
                "schema": []
            }
            schema_path.write_text(json.dumps(schema_doc, indent=2), encoding="utf-8")

        # If the template existed and changed its document name, remove the old file if no other template references it
        try:
            if old_doc_name and old_doc_name != file.filename:
                still_used = any(t.get("document_name") == old_doc_name for t in items)
                if not still_used:
                    old_path = DATA_DIR / "templates" / old_doc_name
                    if old_path.exists():
                        os.remove(old_path)
        except Exception:
            # Non-fatal cleanup failure
            pass

        return {"filename": safe_name}
    except Exception as exc:
        raise HTTPException(status_code=500, detail="Failed to upload document") from exc


@app.post("/api/masks/{template_id}", status_code=201)
async def upload_mask(template_id: str, file: UploadFile = File(...)) -> Dict[str, Any]:
    try:
        contents = await _validate_and_read_pdf(file)
        safe_name = _sanitize_filename(file.filename)
        if not safe_name.lower().endswith(".pdf"):
            safe_name = f"{safe_name}.pdf"
        target = DATA_DIR / "masks" / template_id / safe_name
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(contents)
        return {"filename": safe_name}
    except Exception as exc:
        raise HTTPException(status_code=500, detail="Failed to upload mask") from exc


@app.get("/api/masks/{template_id}")
def get_mask(template_id: str) -> Dict[str, Any]:
    try:
        folder = DATA_DIR / "masks" / template_id
        if not folder.exists():
            return {"filename": None}
        files = [p for p in folder.iterdir() if p.is_file()]
        if not files:
            return {"filename": None}
        # Return the first file's name
        return {"filename": files[0].name}
    except Exception as exc:
        raise HTTPException(status_code=500, detail="Failed to read mask") from exc


@app.delete("/api/masks/{template_id}", status_code=204)
def delete_mask(template_id: str) -> Response:
    try:
        folder = DATA_DIR / "masks" / template_id
        if not folder.exists():
            return Response(status_code=204)
        for p in folder.iterdir():
            if p.is_file():
                try:
                    os.remove(p)
                except Exception:
                    pass
        return Response(status_code=204)
    except Exception as exc:
        raise HTTPException(status_code=500, detail="Failed to delete mask") from exc


# ----- Schema Endpoints -----

class FieldIn(BaseModel):
    field_name: str
    data_type: str
    description: str
    context: str | None = ""
    value: str | None = ""
    options: list[str] | None = None
    columns: list[str] | None = None


def _schema_path(template_id: str) -> Path:
    return DATA_DIR / "schemas" / f"{template_id}.json"


@app.get("/api/schemas/{template_id}")
def get_schema(template_id: str) -> dict:
    p = _schema_path(template_id)
    if not p.exists():
        return {"name": "", "id": template_id, "document_name": "", "document_subheading": "", "schema": []}
    try:
        return json.loads(p.read_text("utf-8"))
    except Exception as exc:
        raise HTTPException(status_code=500, detail="Failed to read schema") from exc


@app.post("/api/schemas/{template_id}")
def add_field(template_id: str, field: FieldIn) -> dict:
    if not field.field_name or not field.data_type or not field.description:
        raise HTTPException(status_code=400, detail="Missing required fields")
    if field.data_type in {"checkbox", "option-box"} and not field.options:
        raise HTTPException(status_code=400, detail="At least one option is required")
    if field.data_type == "table" and not field.columns:
        raise HTTPException(status_code=400, detail="At least one column is required")

    p = _schema_path(template_id)
    p.parent.mkdir(parents=True, exist_ok=True)
    try:
        doc = get_schema(template_id)
        schema = doc.get("schema", [])
        # prevent duplicates by field_name
        if any(ent.get("field_name") == field.field_name for ent in schema):
            raise HTTPException(status_code=409, detail="Field with this name already exists")
        schema.append(field.dict())
        doc["schema"] = schema
        p.write_text(json.dumps(doc, indent=2), encoding="utf-8")
        return field.dict()
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail="Failed to add field") from exc


@app.put("/api/schemas/{template_id}/{field_name}")
def update_field(template_id: str, field_name: str, updates: dict) -> dict:
    p = _schema_path(template_id)
    if not p.exists():
        raise HTTPException(status_code=404, detail="Schema not found")
    try:
        doc = json.loads(p.read_text("utf-8"))
        schema = doc.get("schema", [])
        for idx, ent in enumerate(schema):
            if ent.get("field_name") == field_name:
                updated = {**ent, **(updates or {})}
                schema[idx] = updated
                doc["schema"] = schema
                p.write_text(json.dumps(doc, indent=2), encoding="utf-8")
                return updated
        raise HTTPException(status_code=404, detail="Field not found")
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail="Failed to update field") from exc


@app.delete("/api/schemas/{template_id}/{field_name}", status_code=204)
def delete_field(template_id: str, field_name: str) -> Response:
    p = _schema_path(template_id)
    if not p.exists():
        raise HTTPException(status_code=404, detail="Schema not found")
    try:
        doc = json.loads(p.read_text("utf-8"))
        schema = doc.get("schema", [])
        next_schema = [ent for ent in schema if ent.get("field_name") != field_name]
        if len(next_schema) == len(schema):
            raise HTTPException(status_code=404, detail="Field not found")
        doc["schema"] = next_schema
        p.write_text(json.dumps(doc, indent=2), encoding="utf-8")
        return Response(status_code=204)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail="Failed to delete field") from exc


# Serve static files (frontend) from project root (catch-all)
app.mount("/", StaticFiles(directory=str(ROOT), html=True), name="static")


# To run locally:
#   uvicorn server:app --host 0.0.0.0 --port 3000 --reload

