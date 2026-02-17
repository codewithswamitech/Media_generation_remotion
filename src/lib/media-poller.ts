import { db } from "@/data/db";
import type { MediaItem } from "@/data/schema";
import { fal } from "./fal";
import { getMediaMetadata } from "./ffmpeg";

export type PollOptions = {
  interval?: number;
  timeout?: number;
  signal?: AbortSignal;
};

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });
}

/**
 * Polls a media item until it reaches completed or failed status.
 * Extracted from media-panel.tsx for use outside React components.
 */
export async function pollMediaItem(
  mediaId: string,
  options: PollOptions = {},
): Promise<MediaItem> {
  const { interval, timeout = 300000, signal } = options;
  const startTime = Date.now();

  while (true) {
    if (signal?.aborted) {
      throw new DOMException("Aborted", "AbortError");
    }

    const media = await db.media.find(mediaId);
    if (!media) {
      throw new Error(`Media item ${mediaId} not found`);
    }

    if (media.status === "completed") {
      return media;
    }
    if (media.status === "failed") {
      throw new Error(`Media item ${mediaId} generation failed`);
    }

    if (media.kind !== "generated") {
      return media;
    }

    // Check timeout
    if (Date.now() - startTime > timeout) {
      throw new Error(`Polling timed out for media ${mediaId}`);
    }

    // Check queue status
    try {
      const queueStatus = await fal.queue.status(media.endpointId, {
        requestId: media.requestId,
      });

      if (queueStatus.status === "IN_PROGRESS" && media.status !== "running") {
        await db.media.update(media.id, { ...media, status: "running" });
      }

      if (queueStatus.status === "COMPLETED") {
        try {
          const result = await fal.queue.result(media.endpointId, {
            requestId: media.requestId,
          });
          const updated: Partial<MediaItem> = {
            ...media,
            output: result.data,
            status: "completed",
          };
          await db.media.update(media.id, updated);

          // Extract metadata for non-image media
          if (media.mediaType !== "image") {
            const mediaMetadata = await getMediaMetadata({
              ...media,
              ...updated,
            } as MediaItem);
            await db.media.update(media.id, {
              ...updated,
              metadata: mediaMetadata?.media || {},
            });
          }

          const final = await db.media.find(mediaId);
          return final!;
        } catch {
          await db.media.update(media.id, { ...media, status: "failed" });
          throw new Error(`Failed to fetch result for media ${mediaId}`);
        }
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") throw err;
      // If status check fails, continue polling
    }

    // Determine poll interval based on media type
    const pollInterval =
      interval ?? (media.mediaType === "video" ? 15000 : 3000);
    await sleep(pollInterval, signal);
  }
}
