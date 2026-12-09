"use client";
import { useEffect, useRef, useState } from "react";
import { connectWs, type ServerState } from "@/lib/ws";
import { SyncEngine } from "@/lib/sync";
import NowPlaying from "@/components/NowPlaying";
import QueueList from "@/components/QueueList";

export default function JoinClient({ id }: { id: string }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const engineRef = useRef<SyncEngine | null>(null);
  const [state, setState] = useState<ServerState | null>(null);
  const [ended, setEnded] = useState(false);
  const [unlocked, setUnlocked] = useState(false);

  useEffect(() => {
    if (!audioRef.current) return;
    engineRef.current = new SyncEngine(audioRef.current);
    const disconnect = connectWs(
      id,
      (s) => {
        setState(s);
        engineRef.current?.applyState(s);
      },
      () => setEnded(true),
    );
    return disconnect;
  }, [id]);

  const unlock = () => {
    setUnlocked(true);
    if (
      audioRef.current &&
      state?.currentTrack?.previewUrl &&
      state.isPlaying
    ) {
      audioRef.current.play().catch((e) => {
        console.log("Autoplay ditolak HP:", e.message);
      });
    }
  };

  if (ended) return <main className="p-8">Session ended.</main>;

  return (
    <main className="max-w-lg mx-auto p-6 space-y-6">
      <audio ref={audioRef} preload="auto" />

      {!unlocked ? (
        <button
          onClick={unlock}
          className="w-full py-4 bg-blue-600 text-white font-bold text-lg rounded-xl active:bg-blue-800"
        >
          Tap to join audio
        </button>
      ) : (
        <div className="w-full py-4 bg-green-100 text-green-800 font-bold text-center rounded-xl">
          ✓ Tombol Berhasil Ditekan!
        </div>
      )}

      {state ? (
        <div>
          <div className="text-xs text-gray-400 mb-2">WebSocket: Terhubung</div>
          <NowPlaying state={state} />
          <QueueList queue={state.queue} />
        </div>
      ) : (
        <div className="text-red-500 font-semibold text-center mt-4">
          Menunggu data dari Host... (WebSocket belum terhubung)
        </div>
      )}

      <p className="text-xs text-gray-500 text-center">
        Preview 30 detik. Untuk full, buka di Apple Music / Spotify.
      </p>
    </main>
  );
}
