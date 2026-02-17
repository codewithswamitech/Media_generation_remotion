import type { AspectRatio } from "@/data/schema";
import { fal } from "./fal";
import { extractJson } from "./utils";

export type SceneShot = {
  sceneIndex: number;
  description: string;
  duration: number;
  textOverlay?: string;
  textStyle?: "classic" | "neon" | "cinematic";
  cameraMovement?: string;
  characters?: string[];
};

export type CharacterPlan = {
  name: string;
  description: string;
};

export type ScenePlanResult = {
  title: string;
  description: string;
  scenes: SceneShot[];
  musicPrompt: string;
  voiceoverScript?: string;
  styleDirective: string;
  characterDescriptions?: CharacterPlan[];
};

const SYSTEM_PROMPT = `
You are a professional video production director. Given a creative brief, you must break it down into
a structured video production plan with 3-5 scenes that tell a cohesive visual story.

For each scene, provide:
- A detailed visual description optimized for AI image generation (include subject, composition, lighting, colors, mood)
- Duration in seconds (between 3-8 seconds each)
- Optional short text overlay (1-6 words, impactful and relevant)
- Optional camera movement hint (e.g., "slow zoom in", "pan left", "static")
- A list of character names that appear in this scene (if any)

Also provide:
- A music prompt describing the background music mood, tempo, genre, and instruments
- An optional voiceover script (2-3 short sentences that narrate the video)
- A style directive describing the overall visual style, color palette, lighting, and mood that should be consistent across ALL scenes
- A list of character descriptions for any characters/people that appear across scenes. For each character, provide a name and detailed physical appearance description (hair, clothing, build, distinguishing features)

## Critical rules:
1. Scene durations MUST sum to the target duration specified.
2. Visual descriptions should be highly detailed and self-contained (each scene must stand alone as an image prompt).
3. The style directive must be specific enough to maintain visual consistency.
4. Character descriptions must be detailed enough that the same character can be consistently generated across different scenes.
5. Every scene description MUST include the full character appearance details for any characters present (do not rely on references to other scenes).
6. Return ONLY valid JSON, no extra text, no markdown code fences.

## Output format:
{
  "title": "Short Title",
  "description": "Brief project description",
  "characterDescriptions": [
    {
      "name": "Character Name",
      "description": "Detailed physical appearance: age, hair color/style, skin tone, build, clothing, distinguishing features"
    }
  ],
  "scenes": [
    {
      "sceneIndex": 0,
      "description": "Detailed visual description including full character appearance details...",
      "duration": 5,
      "textOverlay": "Optional Text",
      "cameraMovement": "slow zoom in",
      "characters": ["Character Name"]
    }
  ],
  "musicPrompt": "Ambient electronic music with soft synth pads, slow tempo, dreamy mood",
  "voiceoverScript": "Optional narration text for the video.",
  "styleDirective": "Cinematic photography style, warm golden hour lighting, shallow depth of field, rich warm color palette with amber and gold tones"
}
`;

export type ScenePlanOptions = {
  aspectRatio: AspectRatio;
  targetDuration?: number;
};

export async function generateScenePlan(
  prompt: string,
  options: ScenePlanOptions,
): Promise<ScenePlanResult> {
  const { aspectRatio, targetDuration = 20 } = options;
  const clampedDuration = Math.min(30, Math.max(5, targetDuration));

  const { data } = await fal.subscribe("fal-ai/any-llm", {
    input: {
      system_prompt: SYSTEM_PROMPT,
      prompt: `
Create a video production plan for the following brief:

"${prompt}"

Requirements:
- Aspect ratio: ${aspectRatio}
- Target total duration: ${clampedDuration} seconds
- Number of scenes: ${clampedDuration <= 10 ? "2-3" : "3-5"}

Return only valid JSON.
      `.trim(),
      model: "meta-llama/llama-3.1-70b-instruct",
    },
  });

  const result = extractJson<ScenePlanResult>(data.output);

  // Validate and fix scene durations to match target
  if (!result.scenes || result.scenes.length === 0) {
    throw new Error("Scene plan returned no scenes");
  }

  const totalDuration = result.scenes.reduce((sum, s) => sum + s.duration, 0);
  if (Math.abs(totalDuration - clampedDuration) > 2) {
    // Proportionally adjust durations
    const ratio = clampedDuration / totalDuration;
    for (const scene of result.scenes) {
      scene.duration = Math.max(3, Math.round(scene.duration * ratio));
    }
  }

  // Ensure sceneIndex is sequential
  result.scenes.forEach((scene, i) => {
    scene.sceneIndex = i;
  });

  return result;
}
