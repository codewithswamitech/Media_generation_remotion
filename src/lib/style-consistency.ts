import type { AspectRatio } from "@/data/schema";
import { fal } from "./fal";

export type CharacterDescription = {
  name: string;
  description: string;
  referenceImageUrl?: string;
};

/**
 * Builds a prompt that embeds style directive and character descriptions
 * for visual consistency across scenes.
 */
export function buildConsistentPrompt(
  sceneDescription: string,
  styleDirective: string,
  characters: CharacterDescription[],
  mentionedCharacters: string[],
): string {
  const parts: string[] = [];

  // Style directive first — establishes the visual foundation
  if (styleDirective) {
    parts.push(`Style: ${styleDirective}.`);
  }

  // Character descriptions for mentioned characters
  for (const name of mentionedCharacters) {
    const character = characters.find(
      (c) => c.name.toLowerCase() === name.toLowerCase(),
    );
    if (character) {
      parts.push(
        `Character "${character.name}": ${character.description}.`,
      );
    }
  }

  // Scene-specific description last
  parts.push(sceneDescription);

  return parts.join(" ");
}

/**
 * Generates a style reference image that captures the desired visual look.
 * This image can be used as a visual anchor for subsequent generations.
 */
export async function generateStyleReference(
  styleDirective: string,
  aspectRatio: AspectRatio,
): Promise<string | null> {
  try {
    const { data } = await fal.subscribe("fal-ai/flux-pro/v1.1-ultra", {
      input: {
        prompt: `A style reference board showing: ${styleDirective}. A beautiful establishing shot that captures the overall mood, color palette, and visual style.`,
        aspect_ratio: aspectRatio,
      },
    });

    if (data?.images?.[0]?.url) {
      return data.images[0].url;
    }
    return null;
  } catch (err) {
    console.error("Failed to generate style reference:", err);
    return null;
  }
}

/**
 * Generates a reference portrait for a character to maintain visual consistency.
 */
export async function generateCharacterReference(
  character: CharacterDescription,
  styleDirective: string,
): Promise<string | null> {
  try {
    const { data } = await fal.subscribe("fal-ai/flux/schnell", {
      input: {
        prompt: `${styleDirective}. Portrait of ${character.description}. Clear face, centered composition, consistent lighting.`,
        image_size: "square" as const,
      },
    });

    if (data?.images?.[0]?.url) {
      return data.images[0].url;
    }
    return null;
  } catch (err) {
    console.error(
      `Failed to generate character reference for ${character.name}:`,
      err,
    );
    return null;
  }
}
