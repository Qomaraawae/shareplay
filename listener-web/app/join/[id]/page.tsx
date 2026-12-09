import { Suspense } from 'react';
import JoinClient from './JoinClient';

async function JoinResolver({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <JoinClient id={id} />;
}

export default function JoinPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<main className="max-w-lg mx-auto p-6">Loading…</main>}>
      <JoinResolver params={params} />
    </Suspense>
  );
}
