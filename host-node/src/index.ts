import { queryNowPlaying, type NowPlaying } from "./osascript.js";
import { SessionClient } from "./session.js";

async function main() {
  const client = new SessionClient();
  const joinUrl = await client.createSession();
  console.log(`\n=== SharePlay Session Active ===`);
  console.log(`Join URL: ${joinUrl}`);
  console.log(`Buka di browser listener.\n`);
  client.connect();

  let last: NowPlaying | null = null;
  let lastSentAt = 0;

  setInterval(async () => {
    const np = await queryNowPlaying();
    if (!np) return;

    const now = Date.now();
    if (!last) {
      client.sendTrackChange(np);
      last = np;
      lastSentAt = now;
      console.log(`▶ ${np.title} — ${np.artist} [${np.source}]`);
      return;
    }

    if (
      np.title !== last.title ||
      np.artist !== last.artist ||
      np.isPlaying !== last.isPlaying
    ) {
      client.sendTrackChange(np);
      console.log(
        `${np.isPlaying ? "▶" : "⏸"} ${np.title} — ${np.artist} [${np.source}]`,
      );
      last = np;
      lastSentAt = now;
      return;
    }

    const expected = last.positionMs + (now - lastSentAt);
    if (Math.abs(np.positionMs - expected) > 2000) {
      client.sendPlaybackUpdate(np);
      last = np;
      lastSentAt = now;
      return;
    }

    if (now - lastSentAt >= 5000) {
      client.sendPlaybackUpdate(np);
      last = np;
      lastSentAt = now;
    }
  }, 1000);

  process.on("SIGINT", () => {
    console.log("\nEnding session...");
    client.sendEnd();
    setTimeout(() => process.exit(0), 300);
  });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
