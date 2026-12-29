import Link from "next/link";
import { notFound } from "next/navigation";

import { LiveMonitor } from "@/components/LiveMonitor";
import { requireAdmin } from "@/lib/auth";
import { getLiveSnapshot } from "@/lib/live";

export const dynamic = "force-dynamic";

export default async function LiveMonitorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;

  const snapshot = await getLiveSnapshot(id);
  if (!snapshot) notFound();

  return (
    <div className="space-y-6">
      <Link
        href={`/admin/quizzes/${id}`}
        className="text-brand-600 dark:text-brand-400 text-sm font-semibold hover:underline"
      >
        ← Manage quiz
      </Link>
      <LiveMonitor quizId={id} initialData={snapshot} />
    </div>
  );
}
