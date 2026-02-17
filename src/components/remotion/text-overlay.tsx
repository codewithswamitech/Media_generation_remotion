import type { TextOverlayProperties } from "@/data/schema";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";

type AnimatedTextOverlayProps = {
  properties: TextOverlayProperties;
  durationInFrames: number;
};

function getEasingFn(
  easing: TextOverlayProperties["animation"]["easing"],
): (t: number) => number {
  switch (easing) {
    case "ease-in":
      return (t) => t * t;
    case "ease-out":
      return (t) => 1 - (1 - t) * (1 - t);
    case "ease-in-out":
      return (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
    default:
      return (t) => t;
  }
}

export const AnimatedTextOverlay: React.FC<AnimatedTextOverlayProps> = ({
  properties,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const {
    text,
    x,
    y,
    width,
    fontFamily,
    fontSize,
    fontWeight,
    color,
    textAlign,
    letterSpacing,
    textTransform,
    backgroundColor,
    backgroundPadding = 10,
    borderRadius = 0,
    textShadow,
    animation,
  } = properties;

  const animDurationFrames = Math.max(
    1,
    Math.floor((animation.duration / 1000) * fps),
  );
  const easingFn = getEasingFn(animation.easing);

  // Calculate animation values
  let opacity = 1;
  let translateY = 0;
  let displayText = text;

  switch (animation.type) {
    case "fade-in": {
      opacity = interpolate(frame, [0, animDurationFrames], [0, 1], {
        extrapolateRight: "clamp",
        easing: easingFn,
      });
      break;
    }
    case "fade-out": {
      const fadeStart = durationInFrames - animDurationFrames;
      opacity = interpolate(
        frame,
        [fadeStart, durationInFrames],
        [1, 0],
        { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easingFn },
      );
      break;
    }
    case "fade-in-out": {
      const fadeInEnd = animDurationFrames;
      const fadeOutStart = durationInFrames - animDurationFrames;
      const fadeIn = interpolate(frame, [0, fadeInEnd], [0, 1], {
        extrapolateRight: "clamp",
        easing: easingFn,
      });
      const fadeOut = interpolate(
        frame,
        [fadeOutStart, durationInFrames],
        [1, 0],
        { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easingFn },
      );
      opacity = Math.min(fadeIn, fadeOut);
      break;
    }
    case "slide-up": {
      translateY = interpolate(frame, [0, animDurationFrames], [60, 0], {
        extrapolateRight: "clamp",
        easing: easingFn,
      });
      opacity = interpolate(frame, [0, animDurationFrames], [0, 1], {
        extrapolateRight: "clamp",
        easing: easingFn,
      });
      break;
    }
    case "slide-down": {
      translateY = interpolate(frame, [0, animDurationFrames], [-60, 0], {
        extrapolateRight: "clamp",
        easing: easingFn,
      });
      opacity = interpolate(frame, [0, animDurationFrames], [0, 1], {
        extrapolateRight: "clamp",
        easing: easingFn,
      });
      break;
    }
    case "typewriter": {
      const charCount = Math.floor(
        interpolate(frame, [0, animDurationFrames], [0, text.length], {
          extrapolateRight: "clamp",
          easing: easingFn,
        }),
      );
      displayText = text.substring(0, charCount);
      break;
    }
    default:
      break;
  }

  const containerStyle: React.CSSProperties = {
    position: "absolute",
    left: `${x - width / 2}%`,
    top: `${y}%`,
    width: `${width}%`,
    transform: `translateY(-50%) translateY(${translateY}px)`,
    opacity,
    display: "flex",
    justifyContent:
      textAlign === "left"
        ? "flex-start"
        : textAlign === "right"
          ? "flex-end"
          : "center",
    pointerEvents: "none",
  };

  const textStyle: React.CSSProperties = {
    fontFamily,
    fontSize: `${fontSize}px`,
    fontWeight,
    color,
    textAlign,
    letterSpacing: letterSpacing || "normal",
    textTransform: textTransform || "none",
    textShadow: textShadow || "none",
    lineHeight: 1.2,
    whiteSpace: "pre-wrap",
    wordBreak: "break-word",
    ...(backgroundColor
      ? {
          backgroundColor,
          padding: `${backgroundPadding}px ${backgroundPadding * 2}px`,
          borderRadius: `${borderRadius}px`,
        }
      : {}),
  };

  return (
    <div style={containerStyle}>
      <span style={textStyle}>{displayText}</span>
    </div>
  );
};
