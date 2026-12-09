export default function QueueList({ queue }: { queue: any[] }) {
  if (!queue?.length) return null;
  return (
    <div className="rounded-xl border p-4">
      <div className="text-sm text-gray-500 mb-2">Up Next</div>
      <ul className="space-y-1 text-sm">
        {queue.map((t, i) => (
          <li key={i}>
            {t.title} — {t.artist}
          </li>
        ))}
      </ul>
    </div>
  );
}
