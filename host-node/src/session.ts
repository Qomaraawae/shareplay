import WebSocket from "ws";

export class SessionClient {
  private ws: WebSocket | null = null;
  sessionId = "";
  hostToken = "";

  async createSession(): Promise<string> {
    const res = await fetch("http://localhost:8080/api/sessions", {
      method: "POST",
    });
    const json = (await res.json()) as any;
    this.sessionId = json.sessionId;
    this.hostToken = json.hostToken;
    return json.joinUrl;
  }

  connect() {
    const url = `ws://localhost:8080/ws?session=${this.sessionId}&role=host&token=${this.hostToken}`;
    this.ws = new WebSocket(url);
    this.ws.on("open", () => console.log("[ws] connected as host"));
    this.ws.on("close", () => console.log("[ws] closed"));
    this.ws.on("error", (e) => console.error("[ws]", e.message));
  }

  send(msg: unknown) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  sendTrackChange(np: any) {
    this.send({
      type: "track.change",
      track: {
        title: np.title,
        artist: np.artist,
        album: np.album,
        durationMs: np.durationMs,
        source: np.source,
        sourceId: np.sourceId,
      },
      positionMs: np.positionMs,
      isPlaying: np.isPlaying,
    });
  }

  sendPlaybackUpdate(np: any) {
    this.send({
      type: "playback.update",
      positionMs: np.positionMs,
      isPlaying: np.isPlaying,
    });
  }

  sendEnd() {
    this.send({ type: "session.end" });
  }
}
