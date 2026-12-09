import type { ServerState } from "@/lib/ws";

export default function NowPlaying({ state }: { state: ServerState }) {
  const t = state.currentTrack;
  if (!t) return <div className="text-gray-500">No track playing</div>;

  return (
    <div className="rounded-xl border p-4 space-y-2">
      <div className="text-sm text-gray-500">Now Playing</div>
      <div className="text-lg font-semibold">{t.title}</div>
      <div className="text-gray-700">{t.artist}</div>

      {!t.previewUrl && (
        <div className="text-sm text-red-500 bg-red-50 p-2 rounded">
          ⚠️ Preview audio tidak tersedia untuk lagu ini.
        </div>
      )}

      <div className="flex gap-3 pt-2">
        {t.appleUrl && (
          <a
            href={t.appleUrl}
            target="_blank"
            rel="noreferrer"
            className="text-blue-600 underline text-sm"
          >
            Open in Apple Music
          </a>
        )}
        {t.spotifyUri && (
          <a
            href={t.spotifyUri}
            target="_blank"
            rel="noreferrer"
            className="text-green-600 underline text-sm"
          >
            Open in Spotify
          </a>
        )}
      </div>
    </div>
  );
}
