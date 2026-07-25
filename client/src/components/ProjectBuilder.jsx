import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Plus, Trash2, Download, FileImage, FileText, Sparkles, Upload, RotateCcw, GripVertical, Loader2,
} from "lucide-react";
import { api } from "../lib/api.js";
import { buildFilledCanvas, exportCanvasAsPngDataUrl } from "../lib/fabricHelpers.js";
import { exportAsZip, exportAsPdf } from "../lib/exportManager.js";
import TopBar from "./TopBar.jsx";
import Modal from "./Modal.jsx";
import ConfirmDialog from "./ConfirmDialog.jsx";
import LayoutPreview from "./LayoutPreview.jsx";

export default function ProjectBuilder({ projectId, onBack, notify }) {
  const [project, setProject] = useState(null);
  const [template, setTemplate] = useState(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(null); // index
  const [status, setStatus] = useState(null);
  const [exportFormat, setExportFormat] = useState(null); // "zip" | "pdf" while exporting
  const dragIndex = useRef(null);
  const skipNextSave = useRef(true);

  useEffect(() => {
    api.getProject(projectId).then(async (p) => {
      setProject(p);
      const t = await api.getTemplate(typeof p.templateId === "object" ? p.templateId._id : p.templateId);
      setTemplate(t);
      skipNextSave.current = true;
    });
  }, [projectId]);

  const layoutsById = useMemo(
    () => Object.fromEntries((template?.slideLayouts || []).map((l) => [l.layoutId, l])),
    [template]
  );

  // debounced autosave whenever slides/name change
  useEffect(() => {
    if (!project) return;
    if (skipNextSave.current) { skipNextSave.current = false; return; }
    setStatus("saving");
    const t = setTimeout(async () => {
      try {
        await api.saveProject(project._id, { name: project.name, slides: project.slides });
        setStatus("saved");
      } catch {
        setStatus("error");
      }
    }, 600);
    return () => clearTimeout(t);
  }, [project?.slides, project?.name]);

  function updateSlides(mutator) {
    setProject((p) => ({ ...p, slides: mutator([...p.slides]) }));
  }

  function addSlide(layoutId) {
    updateSlides((slides) => {
      slides.push({ layoutId, slotValues: {} });
      setActiveIndex(slides.length - 1);
      return slides;
    });
    setPickerOpen(false);
  }

  function removeSlide(index) {
    updateSlides((slides) => {
      slides.splice(index, 1);
      return slides;
    });
    setActiveIndex((i) => Math.max(0, Math.min(i, project.slides.length - 2)));
    setConfirmRemove(null);
  }

  function reorder(from, to) {
    if (from === to) return;
    updateSlides((slides) => {
      const [moved] = slides.splice(from, 1);
      slides.splice(to, 0, moved);
      return slides;
    });
    setActiveIndex(to);
  }

  function setSlotValue(slideIndex, slotId, value) {
    updateSlides((slides) => {
      slides[slideIndex] = { ...slides[slideIndex], slotValues: { ...slides[slideIndex].slotValues, [slotId]: value } };
      return slides;
    });
  }

  function clearSlotValue(slideIndex, slotId) {
    updateSlides((slides) => {
      const next = { ...slides[slideIndex].slotValues };
      delete next[slotId];
      slides[slideIndex] = { ...slides[slideIndex], slotValues: next };
      return slides;
    });
  }

  async function renameProject(name) {
    setProject((p) => ({ ...p, name }));
  }

  async function handleExport(format) {
    setExportFormat(format);
    try {
      const pngs = [];
      for (const slide of project.slides) {
        const layout = layoutsById[slide.layoutId];
        if (!layout) continue;
        const canvas = await buildFilledCanvas({
          canvasJSON: layout.canvasJSON,
          canvasSize: template.canvasSize,
          slotValues: slide.slotValues,
        });
        pngs.push(exportCanvasAsPngDataUrl(canvas));
      }
      if (format === "zip") await exportAsZip(pngs, project.name.replace(/\s+/g, "-").toLowerCase());
      if (format === "pdf") exportAsPdf(pngs, template.canvasSize, `${project.name}.pdf`);
      notify("Export ready — check your downloads");
    } catch (err) {
      notify(`Export failed: ${err.message}`, "error");
    } finally {
      setExportFormat(null);
    }
  }

  if (!project || !template) {
    return <div style={{ padding: 40, color: "var(--text-muted)" }}>Loading creation…</div>;
  }

  const slide = project.slides[activeIndex];
  const activeLayout = slide ? layoutsById[slide.layoutId] : null;

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh" }}>
      <TopBar
        icon={<Sparkles size={18} color="var(--accent)" />}
        title={project.name}
        onTitleChange={renameProject}
        onBack={onBack}
        status={status}
      >
        <span className="pill" style={{ background: "var(--surface-muted)", color: "var(--text-muted)" }}>
          from {template.name}
        </span>
        <button className="btn btn-secondary btn-sm" onClick={() => handleExport("pdf")} disabled={!project.slides.length || !!exportFormat}>
          {exportFormat === "pdf" ? <Loader2 size={14} className="spin" /> : <FileText size={14} />} PDF
        </button>
        <button className="btn btn-primary btn-sm" onClick={() => handleExport("zip")} disabled={!project.slides.length || !!exportFormat}>
          {exportFormat === "zip" ? <Loader2 size={14} className="spin" /> : <Download size={14} />} Export ZIP
        </button>
      </TopBar>

      <div style={{ display: "flex", flex: 1, minHeight: 0 }}>
        {/* slide list */}
        <div style={{ width: 220, borderRight: "1px solid var(--border)", background: "var(--bg-elevated)", display: "flex", flexDirection: "column", padding: 16, gap: 10, overflowY: "auto" }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-faint)", textTransform: "uppercase", letterSpacing: 0.04 }}>
            Slides · {project.slides.length}
          </div>
          {project.slides.map((s, i) => {
            const layout = layoutsById[s.layoutId];
            return (
              <div
                key={i}
                draggable
                onDragStart={() => (dragIndex.current = i)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => { reorder(dragIndex.current, i); dragIndex.current = null; }}
                onClick={() => setActiveIndex(i)}
                style={{
                  display: "flex", alignItems: "center", gap: 8, padding: 8, borderRadius: "var(--radius-sm)", cursor: "pointer",
                  background: i === activeIndex ? "var(--accent-soft)" : "transparent",
                  border: `1px solid ${i === activeIndex ? "var(--accent)" : "var(--border)"}`,
                }}
              >
                <GripVertical size={13} color="var(--text-faint)" style={{ cursor: "grab" }} />
                {layout ? (
                  <LayoutPreview canvasSize={template.canvasSize} background={layout.background} slots={layout.slots} slotValues={s.slotValues} width={40} />
                ) : (
                  <div style={{ width: 40, height: 50, background: "var(--surface-muted)", borderRadius: 4 }} />
                )}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {i + 1}. {layout?.name || "Unknown page"}
                  </div>
                </div>
                <button className="btn-icon" style={{ padding: 4 }} onClick={(e) => { e.stopPropagation(); setConfirmRemove(i); }}>
                  <Trash2 size={12} />
                </button>
              </div>
            );
          })}
          <button className="btn btn-secondary btn-sm" onClick={() => setPickerOpen(true)} style={{ marginTop: 4 }}>
            <Plus size={14} /> Add slide
          </button>
        </div>

        {/* fill form */}
        <div style={{ flex: 1, overflowY: "auto", padding: 24 }}>
          {!slide ? (
            <div style={{ margin: "40px auto", textAlign: "center", color: "var(--text-muted)", maxWidth: 360 }}>
              <p style={{ marginBottom: 14 }}>This creation has no slides yet. Add your first one from the template's pages.</p>
              <button className="btn btn-primary" onClick={() => setPickerOpen(true)}><Plus size={16} /> Add first slide</button>
            </div>
          ) : (
            <div style={{ maxWidth: 480 }}>
              <h3 style={{ marginBottom: 4 }}>Slide {activeIndex + 1} · {activeLayout?.name}</h3>
              <p style={{ color: "var(--text-muted)", fontSize: 13, marginBottom: 20 }}>Fill in this slide's content, or leave fields blank to use the template's defaults.</p>
              <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                {activeLayout?.slots.map((slot) =>
                  slot.type === "text" ? (
                    <div className="field" key={slot.id}>
                      <label>{slot.id}</label>
                      <textarea
                        className="textarea"
                        placeholder={slot.placeholder}
                        value={slide.slotValues[slot.id] ?? ""}
                        onChange={(e) => setSlotValue(activeIndex, slot.id, e.target.value)}
                      />
                    </div>
                  ) : (
                    <ImageSlotField
                      key={slot.id}
                      slot={slot}
                      value={slide.slotValues[slot.id]}
                      onUpload={(url) => setSlotValue(activeIndex, slot.id, url)}
                      onReset={() => clearSlotValue(activeIndex, slot.id)}
                      notify={notify}
                    />
                  )
                )}
                {activeLayout?.slots.length === 0 && (
                  <p style={{ color: "var(--text-faint)", fontSize: 13 }}>This page has no editable slots — it will render exactly as designed.</p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* live preview */}
        <div style={{ width: 320, borderLeft: "1px solid var(--border)", background: "var(--bg-elevated)", padding: 20, display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-faint)", textTransform: "uppercase", letterSpacing: 0.04, alignSelf: "flex-start" }}>Live preview</div>
          {activeLayout ? (
            <div style={{ boxShadow: "var(--shadow-md)", borderRadius: 6, overflow: "hidden" }}>
              <LayoutPreview canvasSize={template.canvasSize} background={activeLayout.background} slots={activeLayout.slots} slotValues={slide.slotValues} width={260} />
            </div>
          ) : (
            <div style={{ color: "var(--text-faint)", fontSize: 13 }}>Nothing to preview yet</div>
          )}
        </div>
      </div>

      {pickerOpen && (
        <LayoutPickerModal
          template={template}
          onClose={() => setPickerOpen(false)}
          onPick={addSlide}
        />
      )}

      {confirmRemove !== null && (
        <ConfirmDialog
          title="Remove slide?"
          message="This slide's filled-in content will be lost."
          onCancel={() => setConfirmRemove(null)}
          onConfirm={() => removeSlide(confirmRemove)}
        />
      )}
    </div>
  );
}

function ImageSlotField({ slot, value, onUpload, onReset, notify }) {
  const [uploading, setUploading] = useState(false);
  const displayUrl = value || slot.defaultImageUrl;

  async function handleFile(file) {
    setUploading(true);
    try {
      const { url } = await api.uploadFile(file);
      onUpload(url);
    } catch {
      notify("Upload failed", "error");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="field">
      <label>{slot.id}</label>
      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
        <div style={{ width: 64, height: 64, borderRadius: "var(--radius-sm)", overflow: "hidden", background: "var(--surface-muted)", border: "1px solid var(--border)", flexShrink: 0 }}>
          {displayUrl && <img src={displayUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <label className="btn btn-secondary btn-sm" style={{ cursor: "pointer" }}>
            <Upload size={13} /> {uploading ? "Uploading…" : value ? "Replace image" : "Upload image"}
            <input type="file" accept="image/*" style={{ display: "none" }} onChange={(e) => e.target.files[0] && handleFile(e.target.files[0])} />
          </label>
          {value && (
            <button className="btn btn-ghost btn-sm" onClick={onReset}>
              <RotateCcw size={13} /> Use template default
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function LayoutPickerModal({ template, onClose, onPick }) {
  return (
    <Modal title="Add slide" subtitle="Choose which page of the template to add." onClose={onClose} width={480}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, maxHeight: 420, overflowY: "auto" }}>
        {template.slideLayouts.map((layout) => (
          <button
            key={layout.layoutId}
            onClick={() => onPick(layout.layoutId)}
            className="card"
            style={{ padding: 10, display: "flex", flexDirection: "column", gap: 8, alignItems: "center", cursor: "pointer", background: "var(--surface)" }}
          >
            <LayoutPreview canvasSize={template.canvasSize} background={layout.background} slots={layout.slots} width={140} />
            <span style={{ fontSize: 13, fontWeight: 600 }}>{layout.name}</span>
          </button>
        ))}
        {template.slideLayouts.length === 0 && (
          <p style={{ color: "var(--text-muted)", fontSize: 13, gridColumn: "1 / -1" }}>
            This template doesn't have any pages yet — add pages in the template editor first.
          </p>
        )}
      </div>
    </Modal>
  );
}
