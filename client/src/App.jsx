import React, { useCallback, useState } from "react";
import Shelf from "./components/Shelf.jsx";
import TemplateEditor from "./components/TemplateEditor.jsx";
import ProjectBuilder from "./components/ProjectBuilder.jsx";
import Toast from "./components/Toast.jsx";

export default function App() {
  const [view, setView] = useState({ name: "shelf" });
  const [toast, setToast] = useState(null);

  const notify = useCallback((message, type = "success") => {
    setToast({ message, type, key: Date.now() });
  }, []);

  return (
    <>
      {view.name === "shelf" && (
        <Shelf
          onOpenTemplate={(id) => setView({ name: "template", id })}
          onOpenProject={(id) => setView({ name: "project", id })}
          notify={notify}
        />
      )}

      {view.name === "template" && (
        <TemplateEditor
          key={view.id}
          templateId={view.id}
          onBack={() => setView({ name: "shelf" })}
          notify={notify}
        />
      )}

      {view.name === "project" && (
        <ProjectBuilder
          key={view.id}
          projectId={view.id}
          onBack={() => setView({ name: "shelf" })}
          notify={notify}
        />
      )}

      <Toast toast={toast} onDone={() => setToast(null)} />
    </>
  );
}
