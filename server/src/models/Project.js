import mongoose from "mongoose";

// One slide in a project = a reference to a layout + the real values
// that fill that layout's slots. Same layoutId can repeat any number
// of times (e.g. the "Content" layout used for slides 2-4).
const ProjectSlideSchema = new mongoose.Schema(
  {
    layoutId: { type: String, required: true },
    slotValues: { type: mongoose.Schema.Types.Mixed, default: {} }, // { [slotId]: value }
  },
  { _id: false }
);

const ProjectSchema = new mongoose.Schema(
  {
    templateId: { type: mongoose.Schema.Types.ObjectId, ref: "Template", required: true },
    name: { type: String, required: true },
    slides: { type: [ProjectSlideSchema], default: [] },
  },
  { timestamps: true }
);

export default mongoose.model("Project", ProjectSchema);
