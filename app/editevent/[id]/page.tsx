import EditEvent from "../../components/EditEvent/EditEvent";

export default async function EditEventPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = await params;
  return <EditEvent event_id={Number(resolvedParams .id)} />;
}
