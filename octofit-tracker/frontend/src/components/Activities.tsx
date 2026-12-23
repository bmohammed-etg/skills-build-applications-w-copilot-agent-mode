import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Activity = { type: string; minutes: number; points: number };

async function loadActivities() {
  const data = await getJson<{ activities: Activity[] }>('/api/activities');
  return data.activities;
}

export default function Activities() {
  return (
    <CapabilityCard
      title="Activities"
      description="Track student activity minutes and points."
      emptyText="No activities yet."
      loadData={loadActivities}
      renderItem={(activity) => `${activity.type} - ${activity.minutes} min - ${activity.points} points`}
    />
  );
}
