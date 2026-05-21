import { encodeVideoId } from "../lib/obfuscate";

/**
 * Mock Database Service simulating an asynchronous database call
 * to fetch a video record by its database ID.
 * YouTube IDs are stored obfuscated to prevent casual scraping from the source.
 */

export interface VideoRecord {
  id: string;
  title: string;
  youtubeId: string; // Obfuscated ID
  durationString: string;
}

// Simulated Database Records (youtubeIds are obfuscated via encodeVideoId)
const MOCK_VIDEO_DATABASE: Record<string, VideoRecord> = {
  "video-101": {
    id: "video-101",
    title: "Secure Product Demonstration",
    youtubeId: encodeVideoId("dQw4w9WgXcQ"),
    durationString: "3:32",
  },
  "video-102": {
    id: "video-102",
    title: "Platform Overview and Quickstart Guide",
    youtubeId: encodeVideoId("jNQXAC9IVRw"),
    durationString: "0:19",
  },
};

/**
 * Fetch a video record by its database primary key.
 * Simulates a database query with a 500ms network latency.
 */
export async function fetchVideoFromDB(dbVideoId: string): Promise<VideoRecord> {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const record = MOCK_VIDEO_DATABASE[dbVideoId];
      if (record) {
        resolve(record);
      } else {
        // Fallback default record if ID not found
        resolve({
          id: dbVideoId,
          title: "Unknown Secure Stream",
          youtubeId: encodeVideoId(dbVideoId),
          durationString: "Auto",
        });
      }
    }, 500);
  });
}
