import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Team = { name: string; members: string[] };

async function loadTeams() {
  const data = await getJson<{ teams: Team[] }>('/api/teams');
  return data.teams;
}

export default function Teams() {
  return (
    <CapabilityCard
      title="Teams"
      description="Manage teams and members."
      emptyText="No teams yet."
      loadData={loadTeams}
      renderItem={(team) => `${team.name} - ${team.members.length} members`}
    />
  );
}
