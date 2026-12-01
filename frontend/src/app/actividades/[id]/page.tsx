import { ActivityDetailView } from '@/components/activity-detail/ActivityDetailView';

interface ActivityDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function ActivityDetailPage({
  params,
}: ActivityDetailPageProps) {
  const { id } = await params;
  return <ActivityDetailView idOrCode={decodeURIComponent(id)} />;
}
