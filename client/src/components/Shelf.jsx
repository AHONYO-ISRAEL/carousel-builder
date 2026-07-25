import React, { useEffect, useMemo, useState } from "react";
import { LayoutTemplate, Sparkles, Plus, MoreVertical, Pencil, Trash2, FolderOpen, Copy } from "lucide-react";
import { api } from "../lib/api.js";
import LayoutPreview from "./LayoutPreview.jsx";
import Modal from "./Modal.jsx";
import ConfirmDialog from "./ConfirmDialog.jsx";

const SIZE_PRESETS = [
  { key: "portrait", label: "Portrait post", w: 1080, h: 1350 },
  { key: "square", label: "Square post", w: 1080, h: 1080 },
  { key: "story", label: "Story / Reel", w: 1080, h: 1920 },
  { key: "landscape", label: "Landscape", w: 1200, h: 628 },
];

export default function Shelf({ onOpenTemplate, onOpenProject, notify }) {
  const [tab, setTab] = useState("templates");
  const [templates, setTemplates] = useState(null);
  const [projects, setProjects] = useState(null);
  const [modal, setModal] = useState(null); // "new-template" | "new-project" | { rename: template }
  const [confirm, setConfirm] = useState(null); // { kind, item }
  const [menuOpenFor, setMenuOpenFor] = useState(null);

  function refreshTemplates() {
    api.listTemplates().then(setTemplates).catch(() => notify("Couldn't load templates", "error"));
  }
  function refreshProjects() {
    api.listProjects().then(setProjects).catch(() => notify("Couldn't load creations", "error"));
  }

  useEffect(() => {
    refreshTemplates();
    refreshProjects();
  }, []);

  const templateName = (id) => templates?.find((t) => t._id === id)?.name || "Untitled template";

  async function handleDelete() {
    if (!confirm) return;
    try {
      if (confirm.kind === "template") {
        await api.deleteTemplate(confirm.item._id);
        setTemplates((list) => list.filter((t) => t._id !== confirm.item._id));
        notify("Template deleted");
      } else {
        await api.deleteProject(confirm.item._id);
        setProjects((list) => list.filter((p) => p._id !== confirm.item._id));
        notify("Creation deleted");
      }
    } catch {
      notify("Delete failed", "error");
    } finally {
      setConfirm(null);
    }
  }

  return (
    <div style={{ maxWidth: 1180, margin: "0 auto", padding: "40px 24px 80px" }}>
      <header style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 32, gap: 16, flexWrap: "wrap" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={logoStyle}>🎠</div>
            <h1 style={{ fontFamily: "var(--font-display)", fontSize: 32 }}>Carousel Builder</h1>
          </div>
          <p style={{ color: "var(--text-muted)", marginTop: 8, fontSize: 15 }}>
            Design a template once, spin up carousels forever.
          </p>
        </div>
      </header>

      <div style={{ display: "flex", gap: 4, marginBottom: 24, background: "var(--surface-muted)", padding: 4, borderRadius: "var(--radius-full)", width: "fit-content" }}>
        <TabButton active={tab === "templates"} onClick={() => setTab("templates")} icon={<LayoutTemplate size={15} />} label="Templates" count={templates?.length} />
        <TabButton active={tab === "creations"} onClick={() => setTab("creations")} icon={<Sparkles size={15} />} label="Creations" count={projects?.length} />
      </div>

      {tab === "templates" ? (
        <Grid
          loading={templates === null}
          isEmpty={templates?.length === 0}
          emptyIcon={<LayoutTemplate size={28} />}
          emptyTitle="No templates yet"
          emptyBody="A template is a reusable set of slide designs — build one, then generate as many creations from it as you like."
          onCreate={() => setModal("new-template")}
          createLabel="New template"
        >
          {templates?.map((t) => (
            <TemplateCard
              key={t._id}
              template={t}
              onOpen={() => onOpenTemplate(t._id)}
              menuOpen={menuOpenFor === t._id}
              onToggleMenu={() => setMenuOpenFor(menuOpenFor === t._id ? null : t._id)}
              onRename={() => { setModal({ rename: t }); setMenuOpenFor(null); }}
              onDelete={() => { setConfirm({ kind: "template", item: t }); setMenuOpenFor(null); }}
            />
          ))}
          {templates?.length > 0 && <CreateCard onClick={() => setModal("new-template")} label="New template" />}
        </Grid>
      ) : (
        <Grid
          loading={projects === null}
          isEmpty={projects?.length === 0}
          emptyIcon={<Sparkles size={28} />}
          emptyTitle="No creations yet"
          emptyBody="Pick a template and fill it with your own text and images to generate your first carousel."
          onCreate={() => setModal("new-project")}
          createLabel="New creation"
          disabled={!templates?.length}
          disabledHint="Create a template first"
        >
          {projects?.map((p) => (
            <ProjectCard
              key={p._id}
              project={p}
              templateName={p.templateId?.name || templateName(p.templateId)}
              onOpen={() => onOpenProject(p._id)}
              menuOpen={menuOpenFor === p._id}
              onToggleMenu={() => setMenuOpenFor(menuOpenFor === p._id ? null : p._id)}
              onDelete={() => { setConfirm({ kind: "project", item: p }); setMenuOpenFor(null); }}
            />
          ))}
          {projects?.length > 0 && templates?.length > 0 && <CreateCard onClick={() => setModal("new-project")} label="New creation" />}
        </Grid>
      )}

      {modal === "new-template" && (
        <NewTemplateModal
          onClose={() => setModal(null)}
          onCreated={(t) => { setTemplates((list) => [t, ...(list || [])]); setModal(null); onOpenTemplate(t._id); }}
          notify={notify}
        />
      )}

      {modal === "new-project" && (
        <NewProjectModal
          templates={templates || []}
          onClose={() => setModal(null)}
          onCreated={(p) => { setProjects((list) => [p, ...(list || [])]); setModal(null); onOpenProject(p._id); }}
          notify={notify}
        />
      )}

      {modal?.rename && (
        <RenameModal
          template={modal.rename}
          onClose={() => setModal(null)}
          onRenamed={(t) => {
            setTemplates((list) => list.map((x) => (x._id === t._id ? t : x)));
            setModal(null);
          }}
          notify={notify}
        />
      )}

      {confirm && (
        <ConfirmDialog
          title={confirm.kind === "template" ? "Delete template?" : "Delete creation?"}
          message={
            confirm.kind === "template"
              ? `"${confirm.item.name}" and all of its slide layouts will be permanently deleted. Creations built from it will keep working but can no longer be re-edited from this template.`
              : `"${confirm.item.name}" will be permanently deleted.`
          }
          onCancel={() => setConfirm(null)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
}

function TabButton({ active, onClick, icon, label, count }) {
  return (
    <button
      onClick={onClick}
      className="btn-sm"
      style={{
        display: "flex", alignItems: "center", gap: 6,
        padding: "8px 16px", borderRadius: "var(--radius-full)", border: "none", cursor: "pointer",
        background: active ? "var(--bg-elevated)" : "transparent",
        color: active ? "var(--text)" : "var(--text-muted)",
        boxShadow: active ? "var(--shadow-sm)" : "none",
        fontWeight: 600, fontSize: 13.5,
      }}
    >
      {icon} {label} {typeof count === "number" && <span style={{ opacity: 0.55 }}>· {count}</span>}
    </button>
  );
}

function Grid({ loading, isEmpty, emptyIcon, emptyTitle, emptyBody, onCreate, createLabel, disabled, disabledHint, children }) {
  if (loading) {
    return (
      <div style={gridStyle}>
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="skeleton" style={{ height: 240, borderRadius: "var(--radius-md)" }} />
        ))}
      </div>
    );
  }
  if (isEmpty) {
    return (
      <div className="card fade-in" style={{ padding: "64px 32px", textAlign: "center", color: "var(--text-muted)" }}>
        <div style={{ width: 56, height: 56, borderRadius: "50%", background: "var(--accent-soft)", color: "var(--accent)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
          {emptyIcon}
        </div>
        <h3 style={{ color: "var(--text)", marginBottom: 8 }}>{emptyTitle}</h3>
        <p style={{ maxWidth: 420, margin: "0 auto 20px", fontSize: 14, lineHeight: 1.6 }}>{emptyBody}</p>
        <button className="btn btn-primary" onClick={onCreate} disabled={disabled} title={disabled ? disabledHint : ""}>
          <Plus size={16} /> {createLabel}
        </button>
      </div>
    );
  }
  return <div style={gridStyle} className="fade-in">{children}</div>;
}

function TemplateCard({ template, onOpen, menuOpen, onToggleMenu, onRename, onDelete }) {
  const pageCount = template.slideLayouts?.length || 0;
  const preview = template.slideLayouts?.[0];
  return (
    <div className="card" style={cardStyle}>
      <div onClick={onOpen} style={{ cursor: "pointer" }}>
        <div style={previewWrapStyle}>
          {preview ? (
            <LayoutPreview canvasSize={template.canvasSize} background={preview.background} slots={preview.slots} width={272} />
          ) : (
            <EmptyPreview />
          )}
        </div>
      </div>
      <div style={cardBodyStyle}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: 14.5, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{template.name}</div>
          <div style={{ fontSize: 12.5, color: "var(--text-muted)", marginTop: 2 }}>
            {pageCount} page{pageCount === 1 ? "" : "s"} · {template.canvasSize.w}×{template.canvasSize.h}
          </div>
        </div>
        <CardMenu open={menuOpen} onToggle={onToggleMenu}>
          <MenuItem icon={<Pencil size={14} />} label="Rename" onClick={onRename} />
          <MenuItem icon={<Trash2 size={14} />} label="Delete" danger onClick={onDelete} />
        </CardMenu>
      </div>
    </div>
  );
}

function ProjectCard({ project, templateName, onOpen, menuOpen, onToggleMenu, onDelete }) {
  const slideCount = project.slides?.length || 0;
  return (
    <div className="card" style={cardStyle}>
      <div onClick={onOpen} style={{ cursor: "pointer" }}>
        <div style={{ ...previewWrapStyle, display: "flex", alignItems: "center", justifyContent: "center", gap: 4, padding: 12 }}>
          {slideCount === 0 ? (
            <EmptyPreview icon={<Sparkles size={22} />} />
          ) : (
            Array.from({ length: Math.min(slideCount, 3) }).map((_, i) => (
              <div key={i} style={{ flex: 1, aspectRatio: "4/5", background: "var(--surface-muted)", borderRadius: 6, border: "1px solid var(--border)" }} />
            ))
          )}
        </div>
      </div>
      <div style={cardBodyStyle}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: 14.5, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{project.name}</div>
          <div style={{ fontSize: 12.5, color: "var(--text-muted)", marginTop: 2, display: "flex", alignItems: "center", gap: 4 }}>
            <FolderOpen size={12} /> {templateName} · {slideCount} slide{slideCount === 1 ? "" : "s"}
          </div>
        </div>
        <CardMenu open={menuOpen} onToggle={onToggleMenu}>
          <MenuItem icon={<Trash2 size={14} />} label="Delete" danger onClick={onDelete} />
        </CardMenu>
      </div>
    </div>
  );
}

function EmptyPreview({ icon }) {
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-faint)" }}>
      {icon || <LayoutTemplate size={26} />}
    </div>
  );
}

function CreateCard({ onClick, label }) {
  return (
    <button onClick={onClick} className="fade-in" style={{ ...cardStyle, border: "1.5px dashed var(--border-strong)", background: "transparent", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8, color: "var(--text-muted)", minHeight: 240 }}>
      <div style={{ width: 40, height: 40, borderRadius: "50%", background: "var(--surface-muted)", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Plus size={18} />
      </div>
      <span style={{ fontSize: 13.5, fontWeight: 600 }}>{label}</span>
    </button>
  );
}

function CardMenu({ open, onToggle, children }) {
  return (
    <div style={{ position: "relative" }}>
      <button className="btn-icon" onClick={(e) => { e.stopPropagation(); onToggle(); }}>
        <MoreVertical size={16} />
      </button>
      {open && (
        <>
          <div style={{ position: "fixed", inset: 0, zIndex: 9 }} onClick={(e) => { e.stopPropagation(); onToggle(); }} />
          <div className="card fade-in" style={{ position: "absolute", right: 0, top: "110%", minWidth: 150, padding: 6, zIndex: 10, boxShadow: "var(--shadow-md)" }} onClick={(e) => e.stopPropagation()}>
            {children}
          </div>
        </>
      )}
    </div>
  );
}

function MenuItem({ icon, label, onClick, danger }) {
  return (
    <button
      onClick={onClick}
      style={{
        display: "flex", alignItems: "center", gap: 8, width: "100%", padding: "8px 10px",
        border: "none", background: "transparent", borderRadius: "var(--radius-sm)", cursor: "pointer",
        fontSize: 13.5, fontWeight: 500, color: danger ? "var(--red)" : "var(--text)",
      }}
      onMouseEnter={(e) => (e.currentTarget.style.background = "var(--surface-muted)")}
      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
    >
      {icon} {label}
    </button>
  );
}

function NewTemplateModal({ onClose, onCreated, notify }) {
  const [name, setName] = useState("");
  const [preset, setPreset] = useState("portrait");
  const [custom, setCustom] = useState({ w: 1080, h: 1350 });
  const [busy, setBusy] = useState(false);

  const size = preset === "custom" ? custom : SIZE_PRESETS.find((p) => p.key === preset);

  async function submit() {
    if (!name.trim()) return;
    setBusy(true);
    try {
      const template = await api.createTemplate({ name: name.trim(), canvasSize: { w: size.w, h: size.h } });
      onCreated(template);
    } catch {
      notify("Couldn't create template", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title="New template" subtitle="Define the pages once — fill them with content as many times as you like." onClose={onClose} footer={
      <>
        <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" onClick={submit} disabled={!name.trim() || busy}>{busy ? "Creating…" : "Create template"}</button>
      </>
    }>
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div className="field">
          <label>Template name</label>
          <input className="input" autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Product Launch Carousel" onKeyDown={(e) => e.key === "Enter" && submit()} />
        </div>
        <div className="field">
          <label>Canvas size</label>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            {SIZE_PRESETS.map((p) => (
              <SizeOption key={p.key} active={preset === p.key} onClick={() => setPreset(p.key)} label={p.label} dims={`${p.w}×${p.h}`} />
            ))}
            <SizeOption active={preset === "custom"} onClick={() => setPreset("custom")} label="Custom" dims="set your own" />
          </div>
          {preset === "custom" && (
            <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
              <input className="input" type="number" min={200} value={custom.w} onChange={(e) => setCustom((c) => ({ ...c, w: Number(e.target.value) }))} placeholder="Width" />
              <input className="input" type="number" min={200} value={custom.h} onChange={(e) => setCustom((c) => ({ ...c, h: Number(e.target.value) }))} placeholder="Height" />
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}

function SizeOption({ active, onClick, label, dims }) {
  return (
    <button
      onClick={onClick}
      style={{
        textAlign: "left", padding: "10px 12px", borderRadius: "var(--radius-sm)", cursor: "pointer",
        border: `1.5px solid ${active ? "var(--accent)" : "var(--border)"}`,
        background: active ? "var(--accent-soft)" : "var(--surface)",
      }}
    >
      <div style={{ fontSize: 13, fontWeight: 600, color: active ? "var(--accent-hover)" : "var(--text)" }}>{label}</div>
      <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>{dims}</div>
    </button>
  );
}

function RenameModal({ template, onClose, onRenamed, notify }) {
  const [name, setName] = useState(template.name);
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!name.trim()) return;
    setBusy(true);
    try {
      const updated = await api.renameTemplate(template._id, name.trim());
      onRenamed({ ...template, ...updated });
    } catch {
      notify("Couldn't rename", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title="Rename template" onClose={onClose} width={360} footer={
      <>
        <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" onClick={submit} disabled={!name.trim() || busy}>Save</button>
      </>
    }>
      <input className="input" autoFocus value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submit()} />
    </Modal>
  );
}

function NewProjectModal({ templates, onClose, onCreated, notify }) {
  const [name, setName] = useState("");
  const [templateId, setTemplateId] = useState(templates[0]?._id || "");
  const [busy, setBusy] = useState(false);
  const selected = useMemo(() => templates.find((t) => t._id === templateId), [templates, templateId]);

  async function submit() {
    if (!name.trim() || !templateId) return;
    setBusy(true);
    try {
      const project = await api.createProject({ name: name.trim(), templateId, slides: [] });
      onCreated(project);
    } catch {
      notify("Couldn't create creation", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title="New creation" subtitle="Pick a template to build your carousel from." onClose={onClose} footer={
      <>
        <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" onClick={submit} disabled={!name.trim() || !templateId || busy}>{busy ? "Creating…" : "Create"}</button>
      </>
    }>
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div className="field">
          <label>Creation name</label>
          <input className="input" autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. April Product Drop" onKeyDown={(e) => e.key === "Enter" && submit()} />
        </div>
        <div className="field">
          <label>Template</label>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, maxHeight: 220, overflowY: "auto" }}>
            {templates.map((t) => (
              <button
                key={t._id}
                onClick={() => setTemplateId(t._id)}
                style={{
                  display: "flex", alignItems: "center", gap: 10, padding: 8, borderRadius: "var(--radius-sm)", cursor: "pointer", textAlign: "left",
                  border: `1.5px solid ${templateId === t._id ? "var(--accent)" : "var(--border)"}`,
                  background: templateId === t._id ? "var(--accent-soft)" : "var(--surface)",
                }}
              >
                <LayoutPreview canvasSize={t.canvasSize} background={t.slideLayouts?.[0]?.background} slots={t.slideLayouts?.[0]?.slots || []} width={40} />
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{t.name}</div>
                  <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>{t.slideLayouts?.length || 0} pages</div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  );
}

const gridStyle = { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 20 };
const cardStyle = { overflow: "hidden", display: "flex", flexDirection: "column" };
const previewWrapStyle = { aspectRatio: "4/5", background: "var(--surface-muted)", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" };
const cardBodyStyle = { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, padding: "12px 14px" };
const logoStyle = { width: 40, height: 40, borderRadius: "var(--radius-md)", background: "var(--accent-soft)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 };
