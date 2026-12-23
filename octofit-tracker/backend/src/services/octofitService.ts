import { Activity, Team, User, Workout } from '../models/index.js';
import mongoose from 'mongoose';

function httpError(message: string, status: number) {
  return Object.assign(new Error(message), { status });
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(_input: unknown) {
  if (!isObject(_input)) throw httpError('Invalid activity', 400);
  const { userId, teamId, type, minutes } = _input;
  if (
    typeof userId !== 'string'
    || typeof teamId !== 'string'
    || typeof type !== 'string'
    || typeof minutes !== 'number'
    || !mongoose.isValidObjectId(userId)
    || !mongoose.isValidObjectId(teamId)
  ) {
    throw httpError('Invalid activity input', 400);
  }

  const [user, team] = await Promise.all([
    User.findById(userId).lean(),
    Team.findById(teamId).lean(),
  ]);
  if (!user || !team) throw httpError('User or team not found', 404);

  const activity = await Activity.create({
    user: user._id,
    team: team._id,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
  return activity;
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(_input: unknown) {
  if (!isObject(_input) || typeof _input.name !== 'string' || !_input.name.trim()) {
    throw httpError('Team name is required', 400);
  }

  const mascot = typeof _input.mascot === 'string' ? _input.mascot.trim() : '';
  if (!mascot) throw httpError('Team mascot is required', 400);

  const members = Array.isArray(_input.members) ? _input.members : [];
  if (members.some((member) => typeof member !== 'string' || !mongoose.isValidObjectId(member))) {
    throw httpError('Invalid team member', 400);
  }

  const team = await Team.create({
    name: _input.name.trim(),
    mascot,
    members,
  });
  return team;
}

export async function getLeaderboard() {
  const activities = await Activity.find().populate('team', 'name').lean();
  const totals = new Map<string, { teamName: string; totalPoints: number }>();

  for (const activity of activities) {
    const team = activity.team as unknown as { _id: mongoose.Types.ObjectId; name: string } | null;
    if (!team) continue;
    const key = team._id.toString();
    const current = totals.get(key) ?? { teamName: team.name, totalPoints: 0 };
    current.totalPoints += activity.points;
    totals.set(key, current);
  }

  return [...totals.values()]
    .sort((left, right) => right.totalPoints - left.totalPoints)
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(_userEmail: string) {
  const user = await User.findOne({ email: _userEmail.trim().toLowerCase() }).lean();
  if (!user) throw httpError('User not found', 404);

  const recentActivities = await Activity.find({ user: user._id })
    .sort({ occurredAt: -1 })
    .limit(10)
    .lean();
  const recentTypes = new Set(recentActivities.map((activity) => activity.type.toLowerCase()));
  const goal = user.fitnessGoal.toLowerCase();
  const workouts = await Workout.find().lean();

  const matching = workouts.find((workout) =>
    recentTypes.has(workout.focus.toLowerCase())
    || workout.focus.toLowerCase() === goal
  );
  const selected = matching ?? workouts[0];
  if (!selected) return [];

  const reasonBasis = recentActivities[0]?.type
    ? `${recentActivities[0].type} activity`
    : user.fitnessGoal;
  return [{
    ...selected,
    reason: `Based on your ${reasonBasis} and ${selected.focus} goal`,
  }];
}

export { User };
