import { execFile } from "node:child_process";
import { promisify } from "node:util";

const exec = promisify(execFile);

export interface NowPlaying {
  title: string;
  artist: string;
  album: string;
  durationMs: number;
  positionMs: number;
  isPlaying: boolean;
  source: "music" | "spotify";
  sourceId: string;
}

// Script diperbaiki: variabel 'st' dan penggabungan string dibuat lebih aman
const SCRIPT = `
set out to ""
tell application "System Events"
    set musicRunning to (name of processes) contains "Music"
end tell
if musicRunning then
    tell application "Music"
        set pState to player state as string
        if pState is "playing" or pState is "paused" then
            set t to name of current track
            set a to artist of current track
            set al to album of current track
            set d to duration of current track
            set p to player position
            set pid to persistent ID of current track
            set out to "music" & tab & t & tab & a & tab & al & tab & (d as string) & tab & (p as string) & tab & pState & tab & pid
        end if
    end tell
end if

if out is "" then
    tell application "System Events"
        set spotifyRunning to (name of processes) contains "Spotify"
    end tell
    if spotifyRunning then
        tell application "Spotify"
            set pState to player state as string
            if pState is "playing" or pState is "paused" then
                set t to name of current track
                set a to artist of current track
                set al to album of current track
                set d to duration of current track
                set p to player position
                set pid to id of current track
                set out to "spotify" & tab & t & tab & a & tab & al & tab & (d as string) & tab & (p as string) & tab & pState & tab & pid
            end if
        end tell
    end if
end if

return out
`;

export async function queryNowPlaying(): Promise<NowPlaying | null> {
  try {
    const { stdout } = await exec("osascript", ["-e", SCRIPT], {
      timeout: 2000,
    });
    const s = stdout.trim();
    if (!s) return null;

    const p = s.split("\t");
    if (p.length < 8) return null;

    const source = p[0] as "music" | "spotify";
    const durRaw = parseFloat(p[4]) || 0;
    const posRaw = parseFloat(p[5]) || 0;

    return {
      source,
      title: p[1],
      artist: p[2],
      album: p[3],
      durationMs:
        source === "spotify" ? Math.round(durRaw) : Math.round(durRaw * 1000),
      positionMs: Math.round(posRaw * 1000),
      isPlaying: p[6] === "playing",
      sourceId: p[7],
    };
  } catch (e: any) {
    if (e?.stderr?.includes("-1743")) {
      console.error(
        "[!] Automation permission denied. Buka System Settings → Privacy & Security → Automation, aktifkan untuk Terminal/VS Code.",
      );
    } else {
      console.error("[osascript error]", e?.stderr || e?.message);
    }
    return null;
  }
}
