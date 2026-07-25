import { Router } from "express";
import Template from "../models/Template.js";

const router = Router();

router.get("/", async (_req, res) => {
  // exclude the heavy canvasJSON blob per layout — the shelf only needs
  // enough to render a lightweight card preview, not the full fabric state
  const templates = await Template.find().select(
    "name canvasSize createdAt updatedAt slideLayouts.layoutId slideLayouts.name slideLayouts.background slideLayouts.slots"
  );
  res.json(templates);
});

router.patch("/:id", async (req, res) => {
  const update = {};
  if (typeof req.body.name === "string") update.name = req.body.name;
  const template = await Template.findByIdAndUpdate(req.params.id, update, { new: true });
  if (!template) return res.status(404).json({ error: "Template not found" });
  res.json(template);
});

router.get("/:id", async (req, res) => {
  const template = await Template.findById(req.params.id);
  if (!template) return res.status(404).json({ error: "Template not found" });
  res.json(template);
});

router.post("/", async (req, res) => {
  const template = await Template.create({
    name: req.body.name,
    canvasSize: req.body.canvasSize,
    slideLayouts: [],
  });
  res.status(201).json(template);
});

// Add or replace a single slide layout within a template.
// This is what the editor calls on save, keyed by layoutId.
router.put("/:id/layouts/:layoutId", async (req, res) => {
  const template = await Template.findById(req.params.id);
  if (!template) return res.status(404).json({ error: "Template not found" });

  const { layoutId } = req.params;
  const incoming = { ...req.body, layoutId };
  const idx = template.slideLayouts.findIndex((l) => l.layoutId === layoutId);

  if (idx >= 0) template.slideLayouts[idx] = incoming;
  else template.slideLayouts.push(incoming);

  await template.save();
  res.json(template);
});

router.delete("/:id/layouts/:layoutId", async (req, res) => {
  const template = await Template.findById(req.params.id);
  if (!template) return res.status(404).json({ error: "Template not found" });
  template.slideLayouts = template.slideLayouts.filter((l) => l.layoutId !== req.params.layoutId);
  await template.save();
  res.json(template);
});

router.delete("/:id", async (req, res) => {
  await Template.findByIdAndDelete(req.params.id);
  res.status(204).end();
});

export default router;
