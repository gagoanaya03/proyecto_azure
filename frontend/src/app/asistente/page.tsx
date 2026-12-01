import { AssistantView } from '@/components/assistant/AssistantView';

interface AssistantPageProps {
  searchParams: Promise<{ actividadId?: string }>;
}

export default async function AssistantPage({ searchParams }: AssistantPageProps) {
  const { actividadId } = await searchParams;
  return <AssistantView initialActivityCode={actividadId} />;
}
