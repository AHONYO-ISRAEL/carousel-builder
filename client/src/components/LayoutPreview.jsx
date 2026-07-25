import React from "react";
import { ImageIcon } from "lucide-react";

/**
 * Renders a slot-based layout as scaled absolutely-positioned divs.
 * Deliberately NOT fabric — this only needs to be an accurate-enough
 * stand-in for grid cards and slide lists, and staying framework-free
 * here means the shelf can render hundreds of these without ever
 * booting a canvas.
 */
export default function LayoutPreview({ canvasSize = { w: 1080, h: 1350 }, background, slots = [], slotValues = null, width = 160 }) {
  const scale = width / canvasSize.w;
  const height = canvasSize.h * scale;
  const bg = background?.color || "#ffffff";

  return (
    <div
      style={{
        position: "relative",
        width,
        height,
        background: bg,
        overflow: "hidden",
        flexShrink: 0,
      }}
    >
      {slots.map((slot) => {
        const style = {
          position: "absolute",
          left: slot.x * scale,
          top: slot.y * scale,
          width: slot.w * scale,
          height: slot.h * scale,
        };
        if (slot.type === "text") {
          const text = slotValues ? slotValues[slot.id] ?? slot.placeholder : slot.placeholder;
          return (
            <div
              key={slot.id}
              style={{
                ...style,
                fontSize: Math.max(4, (slot.style?.fontSize || 32) * scale),
                fontFamily: slot.style?.fontFamily || "inherit",
                fontWeight: slot.style?.fontWeight || 400,
                color: slot.style?.fill || "#111",
                textAlign: slot.style?.textAlign || "left",
                lineHeight: 1.15,
                overflow: "hidden",
                whiteSpace: "pre-wrap",
              }}
            >
              {text}
            </div>
          );
        }
        const imageUrl = (slotValues ? slotValues[slot.id] : null) || slot.defaultImageUrl;
        return (
          <div
            key={slot.id}
            style={{
              ...style,
              background: imageUrl ? `center/cover no-repeat url(${imageUrl})` : "#eef0f6",
              border: imageUrl ? "none" : "1px dashed #c7cbe0",
              borderRadius: 2,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {!imageUrl && <ImageIcon size={Math.max(8, 16 * scale * 4)} color="#b4b1cf" />}
          </div>
        );
      })}
    </div>
  );
}
