import React, { useEffect, useMemo, useRef, useState } from "react";
import { Canvas } from "fabric";
import {
  createTextSlot,
  createImageSlotPlaceholder,
  extractSlotsFromCanvas,
  applySlotStyle,
  CUSTOM_PROPS,
} from "../lib/fabricHelpers.js";
import { api } from "../lib/api.js";
import TopBar from "./TopBar.jsx";
import Modal from "./Modal.jsx";
import ConfirmDialog from "./ConfirmDialog.jsx";
import {
  Type, ImagePlus, Plus, Trash2, AlignLeft, AlignCenter, AlignRight,
  Bold, Upload, LayoutTemplate, GripVertical, PencilLine,
} from "lucide-react";

const MAX_DISPLAY_WIDTH = 480;
const FONT_OPTIONS = ["Inter", "Fraunces", "Georgia", "Arial", "Poppins", "Courier New"];

export default function TemplateEditor({ templateId, onBack, notify }) {
  const [template, setTemplate] = useState(null);
  const [activeLayoutId, setActiveLayoutId] = useState(null);
  const [status, setStatus] = useState(null);
  const [selVersion, setSelVersion] = useState(0);
  const [newPageOpen, setNewPageOpen] = useState(false);
  const [renamingPage, setRenamingPage] = useState(null);
  const [confirmDeletePage, setConfirmDeletePage] = useState(null);

  const canvasElRef = useRef(null);
  const fabricRef = useRef(null);
  const slotCounter = useRef(0);

  useEffect(() => {
    api.getTemplate(templateId).then((t) => {
      setTemplate(t);
      if (t.slideLayouts.length) setActiveLayoutId(t.slideLayouts[0].layoutId);
    });
  }, [templateId]);

  const activeLayout = useMemo(
    () => template?.slideLayouts.find((l) => l.layoutId === activeLayoutId) || null,
    [template, activeLayoutId]
  );

  // (re)build the fabric canvas whenever the active page changes
  useEffect(() => {
    if (!template || !activeLayout) return;
    const scale = Math.min(1, MAX_DISPLAY_WIDTH / template.canvasSize.w);

    const canvas = new Canvas(canvasElRef.current, {
      width: template.canvasSize.w * scale,
      height: template.canvasSize.h * scale,
      backgroundColor: activeLayout.background?.color || "#ffffff",
      preserveObjectStacking: true,
    });
    canvas.setZoom(scale);
    fabricRef.current = canvas;

    if (activeLayout.canvasJSON) {
      canvas.loadFromJSON(activeLayout.canvasJSON).then(() => {
        canvas.backgroundColor = activeLayout.background?.color || "#ffffff";
        canvas.renderAll();
      });
    }

    const bump = () => setSelVersion((v) => v + 1);
    canvas.on("selection:created", bump);
    canvas.on("selection:updated", bump);
    canvas.on("selection:cleared", bump);
    canvas.on("object:modified", bump);
    canvas.on("text:changed", bump);

    function onKeyDown(e) {
      if ((e.key === "Delete" || e.key === "Backspace") && document.activeElement === document.body) {
        const obj = canvas.getActiveObject();
        if (obj && obj.slotId) {
          canvas.remove(obj);
          canvas.discardActiveObject();
          bump();
        }
      }
    }
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      canvas.dispose();
    };
  }, [activeLayoutId, template?._id]);

  const selectedObject = fabricRef.current?.getActiveObject() || null;

  function addTextSlot() {
    const id = `text-${Date.now().toString(36)}-${++slotCounter.current}`;
    const size = template.canvasSize;
    const obj = createTextSlot({ id, x: size.w * 0.1, y: size.h * 0.08, w: size.w * 0.8, h: 60, placeholder: "Headline text" });
    fabricRef.current.add(obj);
    fabricRef.current.setActiveObject(obj);
    fabricRef.current.renderAll();
    setSelVersion((v) => v + 1);
  }

  function addImageSlot() {
    const id = `image-${Date.now().toString(36)}-${++slotCounter.current}`;
    const size = template.canvasSize;
    const obj = createImageSlotPlaceholder({ id, x: size.w * 0.1, y: size.h * 0.22, w: size.w * 0.8, h: size.h * 0.4 });
    fabricRef.current.add(obj);
    fabricRef.current.setActiveObject(obj);
    fabricRef.current.renderAll();
    setSelVersion((v) => v + 1);
  }

  function deleteSelected() {
    const obj = fabricRef.current.getActiveObject();
    if (!obj) return;
    fabricRef.current.remove(obj);
    fabricRef.current.discardActiveObject();
    fabricRef.current.renderAll();
    setSelVersion((v) => v + 1);
  }

  function setBackgroundColor(color) {
    const canvas = fabricRef.current;
    canvas.backgroundColor = color;
    canvas.renderAll();
    setSelVersion((v) => v + 1);
  }

  async function saveActiveLayout(overrides = {}) {
    const canvas = fabricRef.current;
    const slots = extractSlotsFromCanvas(canvas);
    const canvasJSON = canvas.toJSON(CUSTOM_PROPS);
    const payload = {
      name: activeLayout.name,
      background: { color: canvas.backgroundColor },
      slots,
      canvasJSON,
      ...overrides,
    };
    setStatus("saving");
    try {
      const updated = await api.saveLayout(templateId, activeLayoutId, payload);
      setTemplate(updated);
      setStatus("saved");
    } catch (err) {
      setStatus("error");
      notify(`Couldn't save page: ${err.message}`, "error");
    }
  }

  async function createPage(name) {
    const layoutId = `page-${Date.now().toString(36)}`;
    setStatus("saving");
    try {
      const updated = await api.saveLayout(templateId, layoutId, {
        name,
        background: { color: "#ffffff" },
        slots: [],
        canvasJSON: null,
      });
      setTemplate(updated);
      setActiveLayoutId(layoutId);
      setStatus("saved");
      setNewPageOpen(false);
    } catch (err) {
      notify(`Couldn't create page: ${err.message}`, "error");
    }
  }

  async function renamePage(layoutId, name) {
    const layout = template.slideLayouts.find((l) => l.layoutId === layoutId);
    try {
      const updated = await api.saveLayout(templateId, layoutId, { ...layout, name });
      setTemplate(updated);
    } catch (err) {
      notify(`Couldn't rename page: ${err.message}`, "error");
    } finally {
      setRenamingPage(null);
    }
  }

  async function deletePage(layoutId) {
    try {
      const updated = await api.deleteLayout(templateId, layoutId);
      setTemplate(updated);
      if (activeLayoutId === layoutId) {
        setActiveLayoutId(updated.slideLayouts[0]?.layoutId || null);
      }
      notify("Page deleted");
    } catch (err) {
      notify(`Couldn't delete page: ${err.message}`, "error");
    } finally {
      setConfirmDeletePage(null);
    }
  }

  if (!template) {
    return <div style={{ padding: 40, color: "var(--text-muted)" }}>Loading template…</div>;
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh" }}>
      <TopBar
        icon={<LayoutTemplate size={18} color="var(--accent)" />}
        title={template.name}
        onTitleChange={async (name) => {
          try {
            const updated = await api.renameTemplate(template._id, name);
            setTemplate((t) => ({ ...t, ...updated }));
          } catch {
            notify("Couldn't rename template", "error");
          }
        }}
        onBack={onBack}
        status={status}
      >
        <span className="pill" style={{ background: "var(--surface-muted)", color: "var(--text-muted)" }}>
          {template.canvasSize.w}×{template.canvasSize.h}
        </span>
        <button className="btn btn-primary btn-sm" onClick={() => saveActiveLayout()} disabled={!activeLayout}>
          Save page
        </button>
      </TopBar>

      <div style={{ display: "flex", flex: 1, minHeight: 0 }}>
        {/* pages sidebar */}
        <div style={{ width: 220, borderRight: "1px solid var(--border)", background: "var(--bg-elevated)", display: "flex", flexDirection: "column", padding: 16, gap: 10, overflowY: "auto" }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 0.04, color: "var(--text-faint)", textTransform: "uppercase" }}>Pages</div>
          {template.slideLayouts.map((layout) => (
            <PageRow
              key={layout.layoutId}
              layout={layout}
              active={layout.layoutId === activeLayoutId}
              renaming={renamingPage === layout.layoutId}
              onSelect={() => setActiveLayoutId(layout.layoutId)}
              onStartRename={() => setRenamingPage(layout.layoutId)}
              onCommitRename={(name) => renamePage(layout.layoutId, name)}
              onDelete={() => setConfirmDeletePage(layout)}
            />
          ))}
          <button className="btn btn-secondary btn-sm" onClick={() => setNewPageOpen(true)} style={{ marginTop: 4 }}>
            <Plus size={14} /> Add page
          </button>
        </div>

        {/* canvas area */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "auto", background: "var(--bg)" }}>
          {activeLayout ? (
            <>
              <div style={{ display: "flex", gap: 8, padding: 16, flexWrap: "wrap" }}>
                <button className="btn btn-secondary btn-sm" onClick={addTextSlot}><Type size={14} /> Add text</button>
                <button className="btn btn-secondary btn-sm" onClick={addImageSlot}><ImagePlus size={14} /> Add image slot</button>
                <label className="btn btn-secondary btn-sm" style={{ cursor: "pointer" }}>
                  Background
                  <input
                    type="color"
                    style={{ width: 0, height: 0, opacity: 0, position: "absolute" }}
                    value={rgbToHex(fabricRef.current?.backgroundColor) || "#ffffff"}
                    onChange={(e) => setBackgroundColor(e.target.value)}
                  />
                </label>
              </div>
              <div style={{ flex: 1, display: "flex", alignItems: "flex-start", justifyContent: "center", padding: "0 16px 32px" }}>
                <div style={{ boxShadow: "var(--shadow-lg)", borderRadius: 4, overflow: "hidden", lineHeight: 0 }}>
                  <canvas ref={canvasElRef} />
                </div>
              </div>
            </>
          ) : (
            <div style={{ margin: "auto", textAlign: "center", color: "var(--text-muted)", padding: 40 }}>
              <p style={{ marginBottom: 12 }}>This template has no pages yet.</p>
              <button className="btn btn-primary" onClick={() => setNewPageOpen(true)}><Plus size={16} /> Add first page</button>
            </div>
          )}
        </div>

        {/* properties panel */}
        <div style={{ width: 260, borderLeft: "1px solid var(--border)", background: "var(--bg-elevated)", padding: 16, overflowY: "auto" }}>
          <PropertiesPanel
            key={selVersion}
            canvas={fabricRef.current}
            object={selectedObject}
            onChange={() => setSelVersion((v) => v + 1)}
            onDelete={deleteSelected}
            notify={notify}
          />
        </div>
      </div>

      {newPageOpen && (
        <NewPageModal onClose={() => setNewPageOpen(false)} onCreate={createPage} existingCount={template.slideLayouts.length} />
      )}

      {confirmDeletePage && (
        <ConfirmDialog
          title="Delete page?"
          message={`"${confirmDeletePage.name}" will be removed from this template.`}
          onCancel={() => setConfirmDeletePage(null)}
          onConfirm={() => deletePage(confirmDeletePage.layoutId)}
        />
      )}
    </div>
  );
}

function PageRow({ layout, active, renaming, onSelect, onStartRename, onCommitRename, onDelete }) {
  const [draft, setDraft] = useState(layout.name);
  useEffect(() => setDraft(layout.name), [layout.name]);

  return (
    <div
      onClick={!renaming ? onSelect : undefined}
      style={{
        display: "flex", alignItems: "center", gap: 8, padding: "9px 10px", borderRadius: "var(--radius-sm)", cursor: "pointer",
        background: active ? "var(--accent-soft)" : "transparent",
        border: `1px solid ${active ? "var(--accent)" : "transparent"}`,
      }}
    >
      <GripVertical size={13} color="var(--text-faint)" />
      {renaming ? (
        <input
          autoFocus
          className="input"
          style={{ padding: "4px 6px", fontSize: 13 }}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onClick={(e) => e.stopPropagation()}
          onBlur={() => onCommitRename(draft.trim() || layout.name)}
          onKeyDown={(e) => e.key === "Enter" && onCommitRename(draft.trim() || layout.name)}
        />
      ) : (
        <span style={{ flex: 1, fontSize: 13.5, fontWeight: active ? 700 : 500, color: active ? "var(--accent-hover)" : "var(--text)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {layout.name}
        </span>
      )}
      {!renaming && (
        <>
          <button className="btn-icon" style={{ padding: 4 }} onClick={(e) => { e.stopPropagation(); onStartRename(); }}>
            <PencilLine size={12} />
          </button>
          <button className="btn-icon" style={{ padding: 4 }} onClick={(e) => { e.stopPropagation(); onDelete(); }}>
            <Trash2 size={12} />
          </button>
        </>
      )}
    </div>
  );
}

function NewPageModal({ onClose, onCreate, existingCount }) {
  const [name, setName] = useState(`Page ${existingCount + 1}`);
  return (
    <Modal title="Add page" subtitle="Give this layout a name — e.g. Hook, Content, CTA." onClose={onClose} width={360} footer={
      <>
        <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" onClick={() => name.trim() && onCreate(name.trim())} disabled={!name.trim()}>Create</button>
      </>
    }>
      <input className="input" autoFocus value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && name.trim() && onCreate(name.trim())} />
    </Modal>
  );
}

function PropertiesPanel({ canvas, object, onChange, onDelete, notify }) {
  const [uploading, setUploading] = useState(false);

  if (!object) {
    return (
      <div style={{ color: "var(--text-muted)", fontSize: 13.5, lineHeight: 1.6, marginTop: 8 }}>
        Select a text or image slot on the canvas to edit its style, or add a new one from the toolbar above.
      </div>
    );
  }

  const isText = object.slotType === "text";
  const isImage = object.slotType === "image";

  function set(changes) {
    applySlotStyle(canvas, object, changes);
    onChange();
  }

  async function uploadDefaultImage(file) {
    setUploading(true);
    try {
      const { url } = await api.uploadFile(file);
      set({ defaultImageUrl: url });
    } catch {
      notify("Upload failed", "error");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span className="pill">{isText ? <Type size={12} /> : <ImagePlus size={12} />} {isText ? "Text slot" : "Image slot"}</span>
        <button className="btn-icon" onClick={onDelete}><Trash2 size={14} /></button>
      </div>

      {isText && (
        <>
          <div className="field">
            <label>Default text</label>
            <textarea className="textarea" value={object.text} onChange={(e) => set({ text: e.target.value })} />
          </div>
          <div className="field">
            <label>Font</label>
            <select className="select" value={object.fontFamily} onChange={(e) => set({ fontFamily: e.target.value })}>
              {FONT_OPTIONS.map((f) => <option key={f} value={f}>{f}</option>)}
            </select>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <div className="field" style={{ flex: 1 }}>
              <label>Size</label>
              <input className="input" type="number" min={8} value={Math.round(object.fontSize)} onChange={(e) => set({ fontSize: Number(e.target.value) })} />
            </div>
            <div className="field" style={{ flex: 1 }}>
              <label>Color</label>
              <input className="input" type="color" style={{ padding: 3, height: 38 }} value={toHex(object.fill)} onChange={(e) => set({ fill: e.target.value })} />
            </div>
          </div>
          <div className="field">
            <label>Style</label>
            <div style={{ display: "flex", gap: 6 }}>
              <ToggleBtn active={object.textAlign === "left"} onClick={() => set({ textAlign: "left" })}><AlignLeft size={14} /></ToggleBtn>
              <ToggleBtn active={object.textAlign === "center"} onClick={() => set({ textAlign: "center" })}><AlignCenter size={14} /></ToggleBtn>
              <ToggleBtn active={object.textAlign === "right"} onClick={() => set({ textAlign: "right" })}><AlignRight size={14} /></ToggleBtn>
              <ToggleBtn active={object.fontWeight === 700 || object.fontWeight === "bold"} onClick={() => set({ fontWeight: (object.fontWeight === 700 || object.fontWeight === "bold") ? 400 : 700 })}><Bold size={14} /></ToggleBtn>
            </div>
          </div>
        </>
      )}

      {isImage && (
        <>
          <div className="field">
            <label>Default image</label>
            {object.defaultImageUrl ? (
              <div style={{ position: "relative" }}>
                <img src={object.defaultImageUrl} alt="" style={{ width: "100%", borderRadius: "var(--radius-sm)", border: "1px solid var(--border)", aspectRatio: `${object.width}/${object.height}`, objectFit: "cover" }} />
              </div>
            ) : (
              <div style={{ padding: 16, textAlign: "center", border: "1.5px dashed var(--border-strong)", borderRadius: "var(--radius-sm)", color: "var(--text-faint)", fontSize: 12.5 }}>
                No default image set
              </div>
            )}
            <label className="btn btn-secondary btn-sm" style={{ cursor: "pointer", marginTop: 8 }}>
              <Upload size={13} /> {uploading ? "Uploading…" : "Upload default image"}
              <input type="file" accept="image/*" style={{ display: "none" }} onChange={(e) => e.target.files[0] && uploadDefaultImage(e.target.files[0])} />
            </label>
          </div>
          <p style={{ fontSize: 12, color: "var(--text-faint)", lineHeight: 1.5 }}>
            Shown until a creation supplies its own image for this slot.
          </p>
        </>
      )}
    </div>
  );
}

function ToggleBtn({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className="btn-icon"
      style={{ border: `1.5px solid ${active ? "var(--accent)" : "var(--border)"}`, background: active ? "var(--accent-soft)" : "var(--surface)", color: active ? "var(--accent-hover)" : "var(--text-muted)" }}
    >
      {children}
    </button>
  );
}

function toHex(color) {
  if (!color) return "#000000";
  if (color.startsWith("#")) return color.length === 4 ? `#${[...color.slice(1)].map((c) => c + c).join("")}` : color;
  const m = color.match(/\d+/g);
  if (!m) return "#000000";
  return "#" + m.slice(0, 3).map((n) => Number(n).toString(16).padStart(2, "0")).join("");
}
function rgbToHex(color) { return toHex(color); }
