# Carousel Builder

Self-serve social carousel generator: design reusable slide templates once,
then spin up as many filled-in creations from them as you like. Export as
PNG ZIP or PDF. No gen-AI — you write the content, the app handles the
repetitive design work.

## Architecture

```
templates (Mongo)
  └─ slideLayouts[]        reusable, named pages (e.g. "Hook", "Content", "CTA")
       └─ slots[]           text/image placeholders — position, style, default content

projects (Mongo)            a "creation" built from one template
  └─ slides[]               ordered sequence of { layoutId, slotValues }
                             same layoutId can repeat any number of times
```

- **Shelf** (client/src/components/Shelf.jsx) — the home screen. Two
  sections: **Templates** (design surfaces) and **Creations** (filled-in
  carousels), each a card grid with live thumbnail previews, rename/delete,
  and empty states.
- **TemplateEditor** — the design surface. Left sidebar manages a
  template's pages (add / rename / delete / switch); a Fabric.js canvas in
  the middle for dragging, resizing, and styling text and image slots; a
  properties panel on the right for font, size, color, alignment, and
  default content (default text baked into the slot, default image
  uploaded per image slot).
- **ProjectBuilder** — sequences a project's slides from the template's
  pages (add / reorder via drag / remove), a fill-in form per slide (text
  fields + image upload, falling back to the template's defaults when
  left blank), a live preview panel, and ZIP/PDF export. Autosaves as you
  type.
- **fabricHelpers.js** (client/src/lib) — the shared "brain". The editor
  and the render/export path build Fabric objects from the same Slot
  schema, so there's exactly one definition of what a slot is.
- **LayoutPreview.jsx** — a lightweight, framework-free renderer (plain
  positioned `<div>`s, no Fabric) used for shelf card thumbnails, the
  slide list, and the live preview panel — cheap enough to render dozens
  at once.
- **StorageAdapter** (server/src/storage) — `local` (disk, default) or
  `cloudinary` (needs your free-tier credentials). Swap by changing
  `STORAGE_DRIVER` in `.env` — nothing else in the app needs to change.

## Setup

```bash
# server
cd server
cp .env.example .env   # fill in MONGO_URI at minimum
npm install
npm run dev             # http://localhost:4000

# client
cd client
npm install
npm run dev              # http://localhost:5173
```

MongoDB: easiest is a free Atlas cluster, or `docker run -p 27017:27017 mongo`.

## What's implemented

Everything described above is real and wired end-to-end: template CRUD
(create, rename, delete), multi-page layout editor with save/rename/delete
per page, slot styling (font, size, color, alignment, default text/image),
project creation from a template, slide sequencing with drag-to-reorder,
per-slide content fill-in with template-default fallback, live preview,
local file upload (Cloudinary adapter included, needs your credentials to
run), and ZIP/PDF export.

## Ideas for a next pass

- Duplicate template / duplicate project
- Multi-select + align/distribute tools in the canvas editor
- Shared brand kit (colors/fonts) reused across templates
- Auto-generated thumbnail snapshots stored on save (the shelf currently
  derives previews live from slot metadata, which is accurate but means
  very large templates redraw on every shelf visit)
# carousel-builder
