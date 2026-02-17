import { db } from "@/data/db";
import type { AspectRatio, MediaItem } from "@/data/schema";
import { fal } from "./fal";
import { pollMediaItem } from "./media-poller";
import {
  generateScenePlan,
  type ScenePlanResult,
  type SceneShot,
} from "./scene-planner";
import {
  buildConsistentPrompt,
  generateCharacterReference,
  type CharacterDescription,
} from "./style-consistency";
import { resolveMediaUrl } from "./utils";

export type OrchestrationCallbacks = {
  onStageChange: (stage: string) => void;
  onProgress: (current: number, total: number) => void;
  onError: (error: Error, stage: string) => void;
};

export type OrchestratorConfig = {
  prompt: string;
  aspectRatio: AspectRatio;
  targetDuration?: number;
};

const MAX_CONCURRENT = 3;

async function runWithConcurrency<T>(
  tasks: (() => Promise<T>)[],
  limit: number,
): Promise<PromiseSettledResult<T>[]> {
  const results: PromiseSettledResult<T>[] = new Array(tasks.length);
  let nextIndex = 0;

  async function runNext(): Promise<void> {
    while (nextIndex < tasks.length) {
      const index = nextIndex++;
      try {
        const value = await tasks[index]();
        results[index] = { status: "fulfilled", value };
      } catch (reason) {
        results[index] = { status: "rejected", reason };
      }
    }
  }

  const workers = Array.from({ length: Math.min(limit, tasks.length) }, () =>
    runNext(),
  );
  await Promise.all(workers);
  return results;
}

const aspectRatioMap: Record<
  AspectRatio,
  { image: string; video: string }
> = {
  "16:9": { image: "landscape_16_9", video: "16:9" },
  "9:16": { image: "portrait_16_9", video: "9:16" },
  "1:1": { image: "square_1_1", video: "1:1" },
};

async function submitAndStoreMedia(
  projectId: string,
  endpointId: string,
  mediaType: "image" | "video" | "music" | "voiceover",
  input: Record<string, unknown>,
): Promise<string> {
  const result = await fal.queue.submit(endpointId, { input });
  const mediaId = await db.media.create({
    projectId,
    createdAt: Date.now(),
    mediaType,
    kind: "generated",
    endpointId,
    requestId: result.request_id,
    status: "pending",
    input,
  });
  return mediaId as string;
}

export async function orchestrateVideoGeneration(
  config: OrchestratorConfig,
  callbacks: OrchestrationCallbacks,
  signal?: AbortSignal,
): Promise<string> {
  const { prompt, aspectRatio, targetDuration = 20 } = config;

  function checkAbort() {
    if (signal?.aborted) {
      throw new DOMException("Aborted", "AbortError");
    }
  }

  // ─── Stage 1: Scene Planning ──────────────────────────────────
  callbacks.onStageChange("Planning scenes...");
  callbacks.onProgress(0, 6);
  checkAbort();

  let plan: ScenePlanResult;
  try {
    plan = await generateScenePlan(prompt, { aspectRatio, targetDuration });
  } catch (err) {
    callbacks.onError(err as Error, "planning");
    throw err;
  }

  // ─── Stage 2: Create Project & Tracks ─────────────────────────
  callbacks.onStageChange("Setting up project...");
  callbacks.onProgress(1, 6);
  checkAbort();

  const projectId = (await db.projects.create({
    title: plan.title,
    description: plan.description,
    aspectRatio,
  })) as string;

  // Create all required tracks
  const videoTrackId = (await db.tracks.create({
    label: "Video",
    type: "video",
    locked: false,
    projectId,
  })) as string;

  const textTrackId = plan.scenes.some((s) => s.textOverlay)
    ? ((await db.tracks.create({
        label: "Text",
        type: "text",
        locked: false,
        projectId,
      })) as string)
    : null;

  const musicTrackId = (await db.tracks.create({
    label: "Music",
    type: "music",
    locked: false,
    projectId,
  })) as string;

  const voiceoverTrackId = plan.voiceoverScript
    ? ((await db.tracks.create({
        label: "Voiceover",
        type: "voiceover",
        locked: false,
        projectId,
      })) as string)
    : null;

  // ─── Stage 2.5: Generate Character References ──────────────────
  const characters: CharacterDescription[] = (
    plan.characterDescriptions || []
  ).map((c) => ({
    name: c.name,
    description: c.description,
  }));

  if (characters.length > 0) {
    callbacks.onStageChange("Generating character references...");
    const charTasks = characters.map((char) => async () => {
      checkAbort();
      const url = await generateCharacterReference(char, plan.styleDirective);
      if (url) {
        char.referenceImageUrl = url;
        // Store as media item for the gallery
        await db.media.create({
          projectId,
          kind: "generated",
          createdAt: Date.now(),
          mediaType: "image",
          status: "completed",
          endpointId: "fal-ai/flux/schnell",
          requestId: "char-ref",
          input: { prompt: `Character reference: ${char.name}` },
          output: { images: [{ url }] },
        });
      }
    });
    await runWithConcurrency(charTasks, MAX_CONCURRENT);
  }

  // ─── Stage 3: Generate Images ─────────────────────────────────
  callbacks.onStageChange("Generating images...");
  callbacks.onProgress(2, 6);
  checkAbort();

  const imageMediaIds: (string | null)[] = [];

  const imageTasks = plan.scenes.map((scene: SceneShot) => async () => {
    checkAbort();
    const imagePrompt = buildConsistentPrompt(
      scene.description,
      plan.styleDirective,
      characters,
      scene.characters || [],
    );

    const mediaId = await submitAndStoreMedia(
      projectId,
      "fal-ai/flux/schnell",
      "image",
      {
        prompt: imagePrompt,
        image_size: aspectRatioMap[aspectRatio].image,
      },
    );
    return mediaId;
  });

  const imageResults = await runWithConcurrency(imageTasks, MAX_CONCURRENT);
  for (const result of imageResults) {
    imageMediaIds.push(
      result.status === "fulfilled" ? result.value : null,
    );
  }

  // Poll for image completion
  const completedImages: (MediaItem | null)[] = [];
  for (let i = 0; i < imageMediaIds.length; i++) {
    checkAbort();
    const mediaId = imageMediaIds[i];
    if (!mediaId) {
      completedImages.push(null);
      continue;
    }
    callbacks.onStageChange(
      `Generating images (${i + 1}/${imageMediaIds.length})...`,
    );
    try {
      const media = await pollMediaItem(mediaId, { signal, timeout: 120000 });
      completedImages.push(media);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") throw err;
      callbacks.onError(err as Error, `image-${i}`);
      completedImages.push(null);
    }
  }

  const successfulImages = completedImages.filter(Boolean) as MediaItem[];
  if (successfulImages.length === 0) {
    throw new Error("All image generations failed. Cannot proceed.");
  }

  // ─── Stage 4: Generate Videos (from images) + Audio in parallel ──
  callbacks.onStageChange("Generating videos and audio...");
  callbacks.onProgress(3, 6);
  checkAbort();

  // Submit video generation tasks
  const videoMediaIds: (string | null)[] = [];
  const videoTasks = completedImages.map(
    (image: MediaItem | null, i: number) => async () => {
      checkAbort();
      if (!image) return null;
      const imageUrl = resolveMediaUrl(image);
      if (!imageUrl) return null;

      const scene = plan.scenes[i];
      const videoPrompt = buildConsistentPrompt(
        scene.description,
        plan.styleDirective,
        characters,
        scene.characters || [],
      );

      const mediaId = await submitAndStoreMedia(
        projectId,
        "fal-ai/minimax/video-01-live/image-to-video",
        "video",
        {
          prompt: videoPrompt,
          image_url: imageUrl,
          aspect_ratio: aspectRatioMap[aspectRatio].video,
        },
      );
      return mediaId;
    },
  );

  const videoResults = await runWithConcurrency(videoTasks, MAX_CONCURRENT);
  for (const result of videoResults) {
    videoMediaIds.push(
      result.status === "fulfilled" ? result.value : null,
    );
  }

  // Submit audio generation in parallel
  let musicMediaId: string | null = null;
  let voiceoverMediaId: string | null = null;

  try {
    checkAbort();
    musicMediaId = await submitAndStoreMedia(
      projectId,
      "fal-ai/stable-audio",
      "music",
      {
        prompt: plan.musicPrompt,
        seconds_total: targetDuration,
      },
    );
  } catch (err) {
    callbacks.onError(err as Error, "music-submit");
  }

  if (plan.voiceoverScript && voiceoverTrackId) {
    try {
      checkAbort();
      voiceoverMediaId = await submitAndStoreMedia(
        projectId,
        "fal-ai/playht/tts/v3",
        "voiceover",
        {
          prompt: plan.voiceoverScript,
          voice: "Dexter (English (US)/American)",
        },
      );
    } catch (err) {
      callbacks.onError(err as Error, "voiceover-submit");
    }
  }

  // ─── Stage 5: Poll for videos and audio ───────────────────────
  callbacks.onStageChange("Waiting for videos...");
  callbacks.onProgress(4, 6);

  const completedVideos: (MediaItem | null)[] = [];
  for (let i = 0; i < videoMediaIds.length; i++) {
    checkAbort();
    const mediaId = videoMediaIds[i];
    if (!mediaId) {
      completedVideos.push(null);
      continue;
    }
    callbacks.onStageChange(
      `Waiting for videos (${i + 1}/${videoMediaIds.filter(Boolean).length})...`,
    );
    try {
      const media = await pollMediaItem(mediaId, { signal, timeout: 600000 });
      completedVideos.push(media);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") throw err;
      callbacks.onError(err as Error, `video-${i}`);
      completedVideos.push(null);
    }
  }

  // Poll audio
  callbacks.onStageChange("Waiting for audio...");
  let completedMusic: MediaItem | null = null;
  let completedVoiceover: MediaItem | null = null;

  if (musicMediaId) {
    try {
      completedMusic = await pollMediaItem(musicMediaId, {
        signal,
        timeout: 120000,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") throw err;
      callbacks.onError(err as Error, "music-poll");
    }
  }

  if (voiceoverMediaId) {
    try {
      completedVoiceover = await pollMediaItem(voiceoverMediaId, {
        signal,
        timeout: 120000,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") throw err;
      callbacks.onError(err as Error, "voiceover-poll");
    }
  }

  // ─── Stage 6: Arrange Timeline ────────────────────────────────
  callbacks.onStageChange("Arranging timeline...");
  callbacks.onProgress(5, 6);
  checkAbort();

  let currentTimestamp = 0;

  for (let i = 0; i < plan.scenes.length; i++) {
    const scene = plan.scenes[i];
    const video = completedVideos[i];
    const image = completedImages[i];

    // Prefer video, fall back to image
    const media = video || image;
    if (!media) continue;

    const mediaUrl = resolveMediaUrl(media);
    if (!mediaUrl) continue;

    const durationMs = scene.duration * 1000;

    await db.keyFrames.create({
      timestamp: currentTimestamp,
      duration: durationMs,
      trackId: videoTrackId,
      data: {
        type: media.mediaType === "video" ? "video" : "image",
        mediaId: media.id,
        prompt: scene.description,
        url: mediaUrl,
      },
    });

    // Add text overlay if present
    if (scene.textOverlay && textTrackId) {
      const textStyle = scene.textStyle || "classic";
      const TEXT_STYLES: Record<string, Record<string, string>> = {
        classic: {
          color: "white",
          fontSize: "80px",
          fontWeight: "bold",
          textAlign: "center",
          fontFamily: "Inter, sans-serif",
          textShadow: "0 2px 4px rgba(0,0,0,0.5)",
        },
        neon: {
          color: "#4ade80",
          fontSize: "80px",
          fontWeight: "bold",
          textAlign: "center",
          fontFamily: "Courier New, monospace",
          textShadow: "0 0 10px #4ade80, 0 0 20px #4ade80",
        },
        cinematic: {
          color: "#f3f4f6",
          fontSize: "60px",
          letterSpacing: "0.2em",
          fontWeight: "300",
          textAlign: "center",
          fontFamily: "Times New Roman, serif",
          textShadow: "0 2px 10px rgba(0,0,0,0.8)",
          textTransform: "uppercase",
        },
      };

      const textMediaId = await db.media.create({
        projectId,
        kind: "generated",
        createdAt: Date.now(),
        mediaType: "text",
        status: "completed",
        endpointId: "local",
        requestId: "local",
        input: { text: scene.textOverlay },
        metadata: { style: TEXT_STYLES[textStyle] || TEXT_STYLES.classic },
      });

      await db.keyFrames.create({
        timestamp: currentTimestamp,
        duration: durationMs,
        trackId: textTrackId,
        data: {
          type: "text",
          mediaId: textMediaId as string,
          text: scene.textOverlay,
        },
      });
    }

    currentTimestamp += durationMs;
  }

  // Add music keyframe
  if (completedMusic && musicTrackId) {
    const musicUrl = resolveMediaUrl(completedMusic);
    if (musicUrl) {
      await db.keyFrames.create({
        timestamp: 0,
        duration: currentTimestamp, // span the entire video
        trackId: musicTrackId,
        data: {
          type: "music" as any,
          mediaId: completedMusic.id,
          prompt: plan.musicPrompt,
          url: musicUrl,
        },
      });
    }
  }

  // Add voiceover keyframe
  if (completedVoiceover && voiceoverTrackId) {
    const voiceoverUrl = resolveMediaUrl(completedVoiceover);
    if (voiceoverUrl) {
      await db.keyFrames.create({
        timestamp: 0,
        duration: currentTimestamp,
        trackId: voiceoverTrackId,
        data: {
          type: "voiceover" as any,
          mediaId: completedVoiceover.id,
          prompt: plan.voiceoverScript || "",
          url: voiceoverUrl,
        },
      });
    }
  }

  callbacks.onProgress(6, 6);
  callbacks.onStageChange("Complete!");

  return projectId;
}
