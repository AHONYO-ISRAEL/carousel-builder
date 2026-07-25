import { Router } from "express";
import Project from "../models/Project.js";

const router = Router();

router.get("/", async (req, res) => {
  const filter = req.query.templateId ? { templateId: req.query.templateId } : {};
  const projects = await Project.find(filter)
    .select("name templateId createdAt updatedAt slides")
    .populate("templateId", "name canvasSize");
  res.json(projects);
});

router.get("/:id", async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) return res.status(404).json({ error: "Project not found" });
  res.json(project);
});

router.post("/", async (req, res) => {
  const project = await Project.create({
    templateId: req.body.templateId,
    name: req.body.name,
    slides: req.body.slides || [],
  });
  res.status(201).json(project);
});

router.put("/:id", async (req, res) => {
  const project = await Project.findByIdAndUpdate(
    req.params.id,
    { name: req.body.name, slides: req.body.slides },
    { new: true }
  );
  if (!project) return res.status(404).json({ error: "Project not found" });
  res.json(project);
});

router.delete("/:id", async (req, res) => {
  await Project.findByIdAndDelete(req.params.id);
  res.status(204).end();
});

export default router;
