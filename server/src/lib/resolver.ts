import db from "../db/index.js";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const exec = promisify(execFile);
const YTDLP_PATH = "/usr/local/bin/yt-dlp";

// Naikkan timeout jadi 60 detik (1 menit)
const execOptions = {
  timeout: 60000,
  env: {
    ...process.env,
    PATH: "/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin",
    HOME: process.env.HOME || "/Users/macbookpro",
  },
};

export interface TrackInput {
  title: string;
  artist: string;
  album: string;
  durationMs: number;
  source: "music" | "spotify" | "manual";
  sourceId?: string;
}

export async function resolveTrack(track: TrackInput) {
  const key = `${track.title.toLowerCase()}|${track.artist.toLowerCase()}`;

  const cached = db
    .prepare(`SELECT * FROM track_cache WHERE cache_key = ?`)
    .get(key) as any;
  if (cached && cached.preview_url) {
    return {
      ...track,
      streamUrl: cached.preview_url,
      appleUrl: cached.apple_url,
      spotifyUri: cached.spotify_uri,
      durationMs: cached.duration_ms,
    };
  }

  let appleUrl = null;
  try {
    const term = encodeURIComponent(`${track.artist} ${track.title}`);
    const res = await fetch(
      `https://itunes.apple.com/search?term=${term}&entity=song&limit=1`,
      { signal: AbortSignal.timeout(5000) },
    );
    const data = (await res.json()) as any;
    appleUrl = data.results?.[0]?.trackViewUrl || null;
  } catch (e) {
    console.log(`[iTunes] Gagal/Timeout, lanjut ke YouTube`);
  }

  let streamUrl = null;
  try {
    const searchQuery = `${track.title} ${track.artist}`;
    console.log(`[YouTube] Mencari: ${searchQuery}`);

    // Jalankan yt-dlp (tanpa --js-runtimes deno dulu)
    const { stdout: searchStdout } = await exec(
      YTDLP_PATH,
      [`ytsearch1:${searchQuery}`, "--get-id"],
      execOptions,
    );
    const videoId = searchStdout.trim();

    if (videoId) {
      console.log(`[YouTube] ID Ditemukan: ${videoId}`);

      const { stdout: urlStdout } = await exec(
        YTDLP_PATH,
        ["-g", "-f", "bestaudio", "--no-check-certificates", videoId],
        execOptions,
      );

      streamUrl = urlStdout.trim();
      console.log(`[YouTube] Link Audio Berhasil Diambil!`);
    }
  } catch (ytErr: any) {
    console.log(`[YouTube] GAGAL TOTAL!`);
    // Cetak pesan error asli dari yt-dlp
    if (ytErr.stderr) {
      console.log(`[YouTube Error Asli]: \n${ytErr.stderr}`);
    } else {
      console.log(`[YouTube Error]: ${ytErr.message}`);
    }
  }

  const resolved = {
    streamUrl: streamUrl || null,
    appleUrl,
    spotifyUri: track.sourceId?.startsWith("spotify:") ? track.sourceId : null,
    durationMs: track.durationMs,
  };

  if (resolved.streamUrl) {
    db.prepare(
      `INSERT OR REPLACE INTO track_cache
       (cache_key, preview_url, apple_url, spotify_uri, duration_ms, resolved_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    ).run(
      key,
      resolved.streamUrl,
      resolved.appleUrl,
      resolved.spotifyUri,
      resolved.durationMs,
      Date.now(),
    );
  }

  return { ...track, ...resolved };
}
