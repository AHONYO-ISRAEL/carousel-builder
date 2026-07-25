import { Canvas, IText, Rect, FabricImage } from "fabric";

/**
 * WHY this file exists as a separate module:
 * Both the TemplateEditor (interactive) and the future RenderEngine
 * (headless export) need to build the *same* kind of Fabric objects
 * from the *same* Slot schema. If that logic lived inside a React
 * component, you'd end up copy-pasting it into the export path and
 * the two would drift apart over time. Keeping it here means both
 * consumers call the same functions and can never disagree about
 * what a "slot" looks like on canvas.
 */

// Fabric objects don't have a "slotId" concept natively, so we stash
// our own metadata on the object. Fabric preserves custom properties
// through toJSON()/loadFromJSON() as long as you list them explicitly
// (see CUSTOM_PROPS below) — that's how a reloaded canvas still knows
// which object maps to which slot.
export const CUSTOM_PROPS = ["slotId", "slotType", "defaultImageUrl"];

export function createTextSlot({ id, x, y, w, h, style = {}, placeholder = "" }) {
  return new IText(placeholder || "Text", {
    left: x,
    top: y,
    width: w,
    fontSize: style.fontSize || 32,
    fontFamily: style.fontFamily || "Arial",
    fill: style.fill || "#111111",
    textAlign: style.textAlign || "left",
    slotId: id,
    slotType: "text",
  });
}

export function createImageSlotPlaceholder({ id, x, y, w, h, defaultImageUrl = "" }) {
  // Before a real image is uploaded, a slot is just a bordered
  // rectangle — gives the template author something to position
  // and resize without needing a real asset yet. A defaultImageUrl
  // can still be attached (shown as a swatch in the properties panel,
  // and used as the fallback image at render time) without turning
  // the on-canvas object into an actual image — keeps drag/resize simple.
  return new Rect({
    left: x,
    top: y,
    width: w,
    height: h,
    fill: "#eef0f6",
    stroke: "#c7cbe0",
    strokeDashArray: [6, 4],
    rx: 8,
    ry: 8,
    slotId: id,
    slotType: "image",
    defaultImageUrl,
  });
}

/**
 * Reads the slot metadata (id/type/position/style) back out of a live
 * canvas. This is what the editor calls on "Save Layout" — it turns
 * whatever the user dragged around into the Slot[] shape the backend
 * (and later the render engine) expects.
 */
export function extractSlotsFromCanvas(canvas) {
  return canvas
    .getObjects()
    .filter((obj) => obj.slotId)
    .map((obj) => ({
      id: obj.slotId,
      type: obj.slotType,
      x: obj.left,
      y: obj.top,
      w: obj.width * (obj.scaleX || 1),
      h: (obj.height || 0) * (obj.scaleY || 1),
      style:
        obj.slotType === "text"
          ? {
              fontSize: obj.fontSize,
              fontFamily: obj.fontFamily,
              fill: obj.fill,
              textAlign: obj.textAlign,
              fontWeight: obj.fontWeight,
            }
          : {},
      placeholder: obj.slotType === "text" ? obj.text : "",
      defaultImageUrl: obj.slotType === "image" ? obj.defaultImageUrl || "" : "",
    }));
}

/**
 * RENDER MODE: given a layout's saved canvasJSON and a map of real
 * content ({ [slotId]: value }), produce a filled, non-interactive
 * canvas ready to export. This is intentionally the *only* place
 * placeholder -> real content substitution happens, so the editor
 * never needs to know about real content at all.
 */
export async function buildFilledCanvas({ canvasJSON, canvasSize, slotValues }) {
  const el = document.createElement("canvas");
  el.width = canvasSize.w;
  el.height = canvasSize.h;
  const canvas = new Canvas(el, { selection: false });

  await canvas.loadFromJSON(canvasJSON);

  for (const obj of canvas.getObjects()) {
    if (!obj.slotId) continue;
    const value = slotValues[obj.slotId];
    obj.selectable = false;
    obj.evented = false;

    if (obj.slotType === "text") {
      // an explicit (possibly empty) string always wins; otherwise the
      // layout's own placeholder text (already baked into canvasJSON)
      // stands in as the default
      if (typeof value === "string") obj.set("text", value);
    }

    const imageUrl = obj.slotType === "image" ? value || obj.defaultImageUrl : null;
    if (imageUrl) {
      const img = await FabricImage.fromURL(imageUrl, { crossOrigin: "anonymous" });
      img.set({
        left: obj.left,
        top: obj.top,
        scaleX: obj.width / img.width,
        scaleY: obj.height / img.height,
        slotId: obj.slotId,
        slotType: "image",
      });
      canvas.remove(obj);
      canvas.add(img);
    }
  }

  canvas.renderAll();
  return canvas;
}

/**
 * Applies properties-panel edits to the currently selected canvas
 * object and re-renders. Centralized here so TemplateEditor stays a
 * thin UI layer over the same object model buildFilledCanvas uses.
 */
export function applySlotStyle(canvas, obj, changes) {
  if (!obj) return;
  obj.set(changes);
  canvas.requestRenderAll();
}

export function exportCanvasAsPngDataUrl(canvas, multiplier = 2) {
  // multiplier bumps export resolution above the on-screen canvas size —
  // e.g. a 1080x1350 canvas exported at multiplier 2 gives a crisp
  // 2160x2700 PNG without the editor needing to render at that size.
  return canvas.toDataURL({ format: "png", multiplier });
}
