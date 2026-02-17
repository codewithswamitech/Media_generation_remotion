"use client";

import {
  DEFAULT_TEXT_PROPERTIES,
  type TextAnimation,
  type TextOverlayProperties,
} from "@/data/schema";
import { Label } from "./ui/label";
import { Slider } from "./ui/slider";
import { Textarea } from "./ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { Input } from "./ui/input";
import { Button } from "./ui/button";
import {
  AlignCenterIcon,
  AlignLeftIcon,
  AlignRightIcon,
} from "lucide-react";

const FONT_OPTIONS = [
  { value: "Inter, sans-serif", label: "Inter" },
  { value: "Arial, sans-serif", label: "Arial" },
  { value: "Georgia, serif", label: "Georgia" },
  { value: "Times New Roman, serif", label: "Times New Roman" },
  { value: "Courier New, monospace", label: "Courier New" },
  { value: "Montserrat, sans-serif", label: "Montserrat" },
];

const ANIMATION_OPTIONS: { value: TextAnimation["type"]; label: string }[] = [
  { value: "none", label: "None" },
  { value: "fade-in", label: "Fade In" },
  { value: "fade-out", label: "Fade Out" },
  { value: "fade-in-out", label: "Fade In & Out" },
  { value: "slide-up", label: "Slide Up" },
  { value: "slide-down", label: "Slide Down" },
  { value: "typewriter", label: "Typewriter" },
];

type TextOverlayEditorProps = {
  properties: TextOverlayProperties;
  onChange: (properties: TextOverlayProperties) => void;
};

export function TextOverlayEditor({
  properties,
  onChange,
}: TextOverlayEditorProps) {
  const update = (partial: Partial<TextOverlayProperties>) => {
    onChange({ ...properties, ...partial });
  };

  return (
    <div className="flex flex-col gap-3 overflow-y-auto max-h-[400px] pr-1">
      {/* Text Content */}
      <div className="flex flex-col gap-1">
        <Label className="text-xs text-muted-foreground">Text</Label>
        <Textarea
          value={properties.text}
          onChange={(e) => update({ text: e.target.value })}
          placeholder="Enter your text..."
          rows={2}
          className="resize-none text-sm"
        />
      </div>

      {/* Position */}
      <div className="flex gap-2">
        <div className="flex flex-col gap-1 flex-1">
          <Label className="text-xs text-muted-foreground">
            X: {properties.x}%
          </Label>
          <Slider
            min={0}
            max={100}
            step={1}
            value={[properties.x]}
            onValueChange={([val]) => update({ x: val })}
          />
        </div>
        <div className="flex flex-col gap-1 flex-1">
          <Label className="text-xs text-muted-foreground">
            Y: {properties.y}%
          </Label>
          <Slider
            min={0}
            max={100}
            step={1}
            value={[properties.y]}
            onValueChange={([val]) => update({ y: val })}
          />
        </div>
      </div>

      {/* Font Family */}
      <div className="flex flex-col gap-1">
        <Label className="text-xs text-muted-foreground">Font</Label>
        <Select
          value={properties.fontFamily}
          onValueChange={(val) => update({ fontFamily: val })}
        >
          <SelectTrigger className="text-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {FONT_OPTIONS.map((font) => (
              <SelectItem key={font.value} value={font.value}>
                <span style={{ fontFamily: font.value }}>{font.label}</span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Font Size */}
      <div className="flex flex-col gap-1">
        <Label className="text-xs text-muted-foreground">
          Size: {properties.fontSize}px
        </Label>
        <Slider
          min={20}
          max={200}
          step={2}
          value={[properties.fontSize]}
          onValueChange={([val]) => update({ fontSize: val })}
        />
      </div>

      {/* Color + Weight Row */}
      <div className="flex gap-2">
        <div className="flex flex-col gap-1 flex-1">
          <Label className="text-xs text-muted-foreground">Color</Label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={properties.color}
              onChange={(e) => update({ color: e.target.value })}
              className="w-8 h-8 rounded cursor-pointer border border-border bg-transparent"
            />
            <Input
              value={properties.color}
              onChange={(e) => update({ color: e.target.value })}
              className="text-xs h-8 font-mono"
              placeholder="#ffffff"
            />
          </div>
        </div>
        <div className="flex flex-col gap-1">
          <Label className="text-xs text-muted-foreground">Weight</Label>
          <Select
            value={properties.fontWeight}
            onValueChange={(val) => update({ fontWeight: val })}
          >
            <SelectTrigger className="text-sm w-24">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="300">Light</SelectItem>
              <SelectItem value="normal">Normal</SelectItem>
              <SelectItem value="bold">Bold</SelectItem>
              <SelectItem value="900">Black</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Text Align */}
      <div className="flex flex-col gap-1">
        <Label className="text-xs text-muted-foreground">Alignment</Label>
        <div className="flex gap-1">
          {(["left", "center", "right"] as const).map((align) => (
            <Button
              key={align}
              variant={properties.textAlign === align ? "secondary" : "ghost"}
              size="sm"
              onClick={() => update({ textAlign: align })}
              className="h-8 w-8 p-0"
            >
              {align === "left" && <AlignLeftIcon className="w-4 h-4" />}
              {align === "center" && <AlignCenterIcon className="w-4 h-4" />}
              {align === "right" && <AlignRightIcon className="w-4 h-4" />}
            </Button>
          ))}
        </div>
      </div>

      {/* Text Transform */}
      <div className="flex flex-col gap-1">
        <Label className="text-xs text-muted-foreground">Transform</Label>
        <Select
          value={properties.textTransform}
          onValueChange={(val: "none" | "uppercase" | "lowercase") =>
            update({ textTransform: val })
          }
        >
          <SelectTrigger className="text-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">None</SelectItem>
            <SelectItem value="uppercase">UPPERCASE</SelectItem>
            <SelectItem value="lowercase">lowercase</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Background Color */}
      <div className="flex flex-col gap-1">
        <Label className="text-xs text-muted-foreground">Background</Label>
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={!!properties.backgroundColor}
            onChange={(e) =>
              update({
                backgroundColor: e.target.checked
                  ? "rgba(0,0,0,0.6)"
                  : undefined,
              })
            }
            className="rounded"
          />
          {properties.backgroundColor && (
            <>
              <input
                type="color"
                value={
                  properties.backgroundColor.startsWith("rgba")
                    ? "#000000"
                    : properties.backgroundColor
                }
                onChange={(e) => update({ backgroundColor: e.target.value })}
                className="w-8 h-8 rounded cursor-pointer border border-border bg-transparent"
              />
              <Slider
                min={0}
                max={30}
                step={1}
                value={[properties.backgroundPadding ?? 10]}
                onValueChange={([val]) => update({ backgroundPadding: val })}
                className="flex-1"
              />
              <span className="text-xs text-muted-foreground whitespace-nowrap">
                pad {properties.backgroundPadding ?? 10}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Animation */}
      <div className="flex flex-col gap-1">
        <Label className="text-xs text-muted-foreground">Animation</Label>
        <Select
          value={properties.animation.type}
          onValueChange={(val: TextAnimation["type"]) =>
            update({ animation: { ...properties.animation, type: val } })
          }
        >
          <SelectTrigger className="text-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ANIMATION_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {properties.animation.type !== "none" && (
        <div className="flex flex-col gap-1">
          <Label className="text-xs text-muted-foreground">
            Duration: {properties.animation.duration}ms
          </Label>
          <Slider
            min={100}
            max={3000}
            step={100}
            value={[properties.animation.duration]}
            onValueChange={([val]) =>
              update({ animation: { ...properties.animation, duration: val } })
            }
          />
        </div>
      )}
    </div>
  );
}
