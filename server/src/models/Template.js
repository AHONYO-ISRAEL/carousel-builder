import mongoose from "mongoose";

// A "Slot" is a placeholder region on a layout that gets filled with
// real content when a project is built from the template.
const SlotSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },        // stable key, e.g. "headline"
    type: { type: String, enum: ["text", "image"], required: true },
    x: { type: Number, required: true },
    y: { type: Number, required: true },
    w: { type: Number, required: true },
    h: { type: Number, required: true },
    style: { type: mongoose.Schema.Types.Mixed, default: {} },
    placeholder: { type: String, default: "" },
    // default image shown until a project supplies a real one via slotValues
    defaultImageUrl: { type: String, default: "" },
  },
  { _id: false }
);

// A "SlideLayout" is one reusable design (e.g. "Hook", "Content", "CTA").
// Templates hold a library of these; projects sequence + repeat them.
const SlideLayoutSchema = new mongoose.Schema(
  {
    layoutId: { type: String, required: true },
    name: { type: String, required: true },
    background: { type: mongoose.Schema.Types.Mixed, default: {} },
    slots: { type: [SlotSchema], default: [] },
    // full fabric.js canvas JSON, kept alongside the slot metadata above
    // so the editor can reload exact object state (fonts, z-order, etc.)
    canvasJSON: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { _id: false }
);

const TemplateSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    canvasSize: {
      w: { type: Number, default: 1080 },
      h: { type: Number, default: 1350 }, // IG portrait default
    },
    slideLayouts: { type: [SlideLayoutSchema], default: [] },
  },
  { timestamps: true }
);

export default mongoose.model("Template", TemplateSchema);
