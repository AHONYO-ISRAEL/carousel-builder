const BASE = "/api";

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed: ${res.status}`);
  }
  return res.status === 204 ? null : res.json();
}

export const api = {
  listTemplates: () => request("/templates"),
  getTemplate: (id) => request(`/templates/${id}`),
  createTemplate: (data) => request("/templates", { method: "POST", body: JSON.stringify(data) }),
  renameTemplate: (id, name) => request(`/templates/${id}`, { method: "PATCH", body: JSON.stringify({ name }) }),
  deleteTemplate: (id) => request(`/templates/${id}`, { method: "DELETE" }),
  saveLayout: (templateId, layoutId, layout) =>
    request(`/templates/${templateId}/layouts/${layoutId}`, {
      method: "PUT",
      body: JSON.stringify(layout),
    }),
  deleteLayout: (templateId, layoutId) =>
    request(`/templates/${templateId}/layouts/${layoutId}`, { method: "DELETE" }),

  listProjects: (templateId) =>
    request(templateId ? `/projects?templateId=${templateId}` : "/projects"),
  getProject: (id) => request(`/projects/${id}`),
  createProject: (data) => request("/projects", { method: "POST", body: JSON.stringify(data) }),
  saveProject: (id, data) => request(`/projects/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteProject: (id) => request(`/projects/${id}`, { method: "DELETE" }),

  async uploadFile(file) {
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch(`${BASE}/upload`, { method: "POST", body: formData });
    if (!res.ok) throw new Error("Upload failed");
    return res.json(); // { url, key }
  },
};
