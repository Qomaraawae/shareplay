import type { ServerState } from "./ws";

export class SyncEngine {
  private audio: HTMLAudioElement;

  constructor(audio: HTMLAudioElement) {
    this.audio = audio;
  }

  applyState(s: ServerState) {
    const track = s.currentTrack;

    // Gunakan streamUrl (YouTube)
    const audioUrl = track?.streamUrl;

    if (!audioUrl) {
      this.audio.pause();
      this.audio.src = "";
      return;
    }

    if (this.audio.src !== audioUrl) {
      this.audio.src = audioUrl;
      this.audio.currentTime = 0;
      if (s.isPlaying) {
        this.audio.play().catch(() => {});
      }
      return;
    }

    // Sinkronisasi waktu
    const expected = (s.positionMs + (Date.now() - s.serverTs)) / 1000;
    if (
      Math.abs(this.audio.currentTime - expected) > 1.5 &&
      expected < this.audio.duration
    ) {
      this.audio.currentTime = expected;
    }

    if (s.isPlaying && this.audio.paused) {
      this.audio.play().catch(() => {});
    }
    if (!s.isPlaying && !this.audio.paused) {
      this.audio.pause();
    }
  }
}
