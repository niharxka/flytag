import { formatDayHeader, rideDayKey } from '@/lib/dates';

import type { Ride } from './rides.api';

/**
 * "3 of 4 seats open" (brand format): seats left, not seats taken, which read as "only 1 open".
 * "Full" when none are left.
 */
export function formatSeats(taken: number, max: number): string {
  const open = Math.max(max - taken, 0);
  return open === 0 ? 'Full' : `${open} of ${max} seats open`;
}

export type RideDay = { key: string; title: string; data: Ride[] };

/**
 * Split a soonest-first list into San Diego calendar days for the sticky headers
 * ("Today", "Tomorrow", "Sat 3/21"). Input order is kept, so pages can simply be concatenated.
 */
export function groupRidesByDay(rides: Ride[], now: Date = new Date()): RideDay[] {
  const days: RideDay[] = [];
  for (const ride of rides) {
    const key = rideDayKey(ride.departAt);
    const last = days[days.length - 1];
    if (last?.key === key) last.data.push(ride);
    else days.push({ key, title: formatDayHeader(ride.departAt, now), data: [ride] });
  }
  return days;
}

export type TimelineStep = { label: string; state: 'done' | 'current' | 'next' };

const MINUTE = 60_000;
// When "Meet" lights up, and how long after departure the ride counts as arrived (§9.6).
const MEET_WINDOW_MIN = 30;
const ARRIVED_AFTER_MIN = 3 * 60;

/**
 * The ride's progress, Posted → Matched → Meet → At SAN / At campus (§9.6, 4 steps decided in
 * Phase 4). At most one step is "current":
 *   Matching   current until a 2nd rider joins (then done, labelled "Matched")
 *   Meet       current from 30 min before departure until departure
 *   At SAN     current after departure; done 3 h later
 * Between matching and the meet window nothing is current: there's nothing to do but wait.
 */
export function rideTimeline(
  ride: { departAt: string; seatsTaken: number; direction: 'to_airport' | 'to_campus' },
  now: Date = new Date(),
): TimelineStep[] {
  const depart = new Date(ride.departAt).getTime();
  const t = now.getTime();
  const departed = t >= depart;
  const arrived = t >= depart + ARRIVED_AFTER_MIN * MINUTE;
  const meeting = !departed && t >= depart - MEET_WINDOW_MIN * MINUTE;
  const matched = ride.seatsTaken >= 2;
  const destination = ride.direction === 'to_airport' ? 'At SAN' : 'At campus';

  return [
    { label: 'Posted', state: 'done' },
    // Once the ride has left, matching is over either way.
    {
      label: matched ? 'Matched' : 'Matching',
      state: matched || departed ? 'done' : meeting ? 'next' : 'current',
    },
    { label: 'Meet', state: departed ? 'done' : meeting ? 'current' : 'next' },
    { label: destination, state: arrived ? 'done' : departed ? 'current' : 'next' },
  ];
}

/**
 * "About $X each": the estimated total split between the people in the ride now (decided in
 * Phase 4), rounded up to whole dollars so nobody is short. Null when there's no estimate.
 */
export function fareShareDollars(estTotalCostCents: number | null, seatsTaken: number): number | null {
  if (estTotalCostCents == null) return null;
  return Math.ceil(estTotalCostCents / Math.max(seatsTaken, 1) / 100);
}

/**
 * The Fare block on a ride page (§9.6). Someone deciding whether to join cares what *they*
 * would pay, so non-members see the split with themselves added ("$24 each if you join");
 * people already in see their current share. A full ride can't be joined, so it shows the
 * current split to everyone. Null when there's no estimate.
 */
export function fareSummary(ride: {
  estTotalCostCents: number | null;
  seatsTaken: number;
  seatsMax: number;
  isMember: boolean;
}): { value: string; sub: string } | null {
  if (ride.estTotalCostCents == null) return null;
  const full = ride.seatsTaken >= ride.seatsMax;
  const joining = !ride.isMember && !full;
  const share = fareShareDollars(ride.estTotalCostCents, ride.seatsTaken + (joining ? 1 : 0))!;
  const total = Math.round(ride.estTotalCostCents / 100);
  return {
    value: joining ? `$${share} each if you join` : `About $${share} each`,
    sub: full ? `~$${total} total, split ${ride.seatsTaken} ways.` : `~$${total} total. Drops lower as people join.`,
  };
}
