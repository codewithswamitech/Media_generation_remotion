"use client";

import type { TextOverlayProperties } from "@/data/schema";
import { useCallback, useRef, useState, type MouseEvent } from "react";

type TextOverlayCanvasProps = {
  properties: TextOverlayProperties;
  onChange: (properties: TextOverlayProperties) => void;
};

export function TextOverlayCanvas({
  properties,
  onChange,
}: TextOverlayCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);

  const handleMouseDown = useCallback(
    (e: MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(true);
      dragStartRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        origX: properties.x,
        origY: properties.y,
      };

      const handleMouseMove = (moveEvent: globalThis.MouseEvent) => {
        if (!containerRef.current || !dragStartRef.current) return;
        const rect = containerRef.current.getBoundingClientRect();
        const deltaXPercent =
          ((moveEvent.clientX - dragStartRef.current.startX) / rect.width) * 100;
        const deltaYPercent =
          ((moveEvent.clientY - dragStartRef.current.startY) / rect.height) * 100;

        const newX = Math.max(0, Math.min(100, dragStartRef.current.origX + deltaXPercent));
        const newY = Math.max(0, Math.min(100, dragStartRef.current.origY + deltaYPercent));

        onChange({ ...properties, x: Math.round(newX), y: Math.round(newY) });
      };

      const handleMouseUp = () => {
        setIsDragging(false);
        dragStartRef.current = null;
        document.removeEventListener("mousemove", handleMouseMove);
        document.removeEventListener("mouseup", handleMouseUp);
      };

      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
    },
    [properties, onChange],
  );

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 z-30 pointer-events-none"
    >
      {/* Draggable text position indicator */}
      <div
        className="pointer-events-auto absolute cursor-move"
        style={{
          left: `${properties.x - properties.width / 2}%`,
          top: `${properties.y}%`,
          width: `${properties.width}%`,
          transform: "translateY(-50%)",
        }}
        onMouseDown={handleMouseDown}
      >
        <div
          className={`border-2 border-dashed rounded px-2 py-1 transition-colors ${
            isDragging
              ? "border-blue-400 bg-blue-400/10"
              : "border-blue-400/50 hover:border-blue-400 hover:bg-blue-400/5"
          }`}
        >
          <span
            style={{
              fontFamily: properties.fontFamily,
              fontSize: `${Math.min(properties.fontSize * 0.3, 20)}px`,
              fontWeight: properties.fontWeight,
              color: properties.color,
              textAlign: properties.textAlign,
              display: "block",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {properties.text || "Text"}
          </span>
        </div>
        <div className="text-[10px] text-blue-400 mt-0.5 text-center opacity-70">
          drag to position
        </div>
      </div>
    </div>
  );
}
