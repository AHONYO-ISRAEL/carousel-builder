import React from "react";
import Modal from "./Modal.jsx";

export default function ConfirmDialog({ title, message, confirmLabel = "Delete", danger = true, onConfirm, onCancel }) {
  return (
    <Modal
      title={title}
      onClose={onCancel}
      width={380}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onCancel}>Cancel</button>
          <button className={`btn ${danger ? "btn-danger" : "btn-primary"}`} onClick={onConfirm}>
            {confirmLabel}
          </button>
        </>
      }
    >
      <p style={{ color: "var(--text-muted)", fontSize: 14, lineHeight: 1.6 }}>{message}</p>
    </Modal>
  );
}
