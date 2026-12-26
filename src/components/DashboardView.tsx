import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bell,
  Calendar,
  CheckSquare,
  Compass,
  MapPin,
  Plus,
  Receipt,
  Sparkles,
  StickyNote,
  Users,
  Wallet,
} from 'lucide-react';
import type { Friend, Trip, TripUpdate, UpdateKind } from '../types';
import {
  formatCurrency,
  formatDateRange,
  formatRelativeTime,
  getCountdownParts,
  getTripDurationDays,
  isTripPast,
} from '../utils';
import { CoverArt } from './CoverArt';
import { Avatar, AvatarStack } from './Avatar';
import { TripCard } from './TripCard';

interface DashboardViewProps {
  trips: Trip[];
  friends: Friend[];
  updates: TripUpdate[];
  userName: string;
  defaultCurrency: string;
  nowMs: number;
  onOpenTrip: (tripId: string) => void;
  onOpenQuickCreate: (prefill?: { title?: string; destination?: string; startDate?: string }) => void;
  onDuplicateTrip: (trip: Trip) => void;
  onNavigateActivity: () => void;
  onNavigateTrips: () => void;
}

const UPDATE_META: Record<UpdateKind, { icon: React.ReactNode; bg: string; color: string }> = {
  trip: { icon: <Compass className="h-3.5 w-3.5" />, bg: 'bg-[#E4F3F1]', color: 'text-[#0F766E]' },
  itinerary: { icon: <Calendar className="h-3.5 w-3.5" />, bg: 'bg-[#EBF2FA]', color: 'text-[#2D5E8B]' },
  expense: { icon: <Receipt className="h-3.5 w-3.5" />, bg: 'bg-[#FAEAE4]', color: 'text-[#C2512B]' },
  checklist: { icon: <CheckSquare className="h-3.5 w-3.5" />, bg: 'bg-[#EDF5EE]', color: 'text-[#2E6B3E]' },
  friend: { icon: <Users className="h-3.5 w-3.5" />, bg: 'bg-[#F3EDF7]', color: 'text-[#6A457E]' },
  note: { icon: <StickyNote className="h-3.5 w-3.5" />, bg: 'bg-[#FEF3C7]', color: 'text-[#92400E]' },
};

export const DashboardView: React.FC<DashboardViewProps> = ({
  trips,
  friends,
  updates,
  userName,
  defaultCurrency,
  nowMs,
  onOpenTrip,
  onOpenQuickCreate,
  onDuplicateTrip,
  onNavigateActivity,
  onNavigateTrips,
}) => {
  const [quickTitle, setQuickTitle] = useState('');
  const [quickDest, setQuickDest] = useState('');
  const [quickDate, setQuickDate] = useState('');
  const [updateFilter, setUpdateFilter] = useState<string>('all');

  const now = useMemo(() => new Date(nowMs), [Math.floor(nowMs / 60000)]);

  const upcomingTrips = useMemo(
    () =>
      trips
        .filter((t) => !isTripPast(t, now))
        .sort((a, b) => a.startDate.localeCompare(b.startDate)),
    [trips, now],
  );

  const pastTrips = useMemo(
    () =>
      trips
        .filter((t) => isTripPast(t, now))
        .sort((a, b) => b.endDate.localeCompare(a.endDate)),
    [trips, now],
  );

  const nextTrip = upcomingTrips[0];
  const countdown = nextTrip ? getCountdownParts(nextTrip.startDate, nowMs) : null;

  const totalUpcomingBudget = useMemo(
    () => upcomingTrips.reduce((sum, t) => sum + t.budget, 0),
    [upcomingTrips],
  );

  const filteredUpdates = useMemo(() => {
    const list = updateFilter === 'all' ? updates : updates.filter((u) => u.tripId === updateFilter);
    return list.slice(0, 6);
  }, [updates, updateFilter]);

  const greeting = useMemo(() => {
    const hr = new Date().getHours();
    if (hr < 12) return 'Good morning';
    if (hr < 18) return 'Good afternoon';
    return 'Good evening';
  }, []);

  const handleInlineQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    onOpenQuickCreate({
      title: quickTitle.trim() || undefined,
      destination: quickDest.trim() || undefined,
      startDate: quickDate || undefined,
    });
    setQuickTitle('');
    setQuickDest('');
    setQuickDate('');
  };

  return (
    <div className="animate-fade-in space-y-6">
      {/* Page header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#0F766E]">
            Trip Dashboard
          </p>
          <h1 className="font-display mt-1 text-3xl font-semibold tracking-tight text-[#1A1A1F] sm:text-4xl">
            {greeting}, {userName}.
          </h1>
          <p className="mt-1 text-sm text-[#5C5B63]">
            {upcomingTrips.length > 0
              ? `You have ${upcomingTrips.length} upcoming ${upcomingTrips.length === 1 ? 'trip' : 'trips'} on the horizon with your crew.`
              : 'Ready to plan your next adventure with friends?'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onOpenQuickCreate()}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0B5A54] cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          New Trip
        </button>
      </div>

      {/* Hero Trip Countdown Banner */}
      {nextTrip && countdown && (
        <section
          onClick={() => onOpenTrip(nextTrip.id)}
          className="group relative overflow-hidden rounded-3xl border border-[#E6E0D6] shadow-[0_8px_30px_-14px_rgba(26,26,31,0.2)] cursor-pointer"
        >
          <CoverArt theme={nextTrip.coverTheme} customUrl={nextTrip.customCoverUrl} className="min-h-[220px] w-full">
            <div className="absolute inset-0 bg-gradient-to-r from-[#14171A]/80 via-[#14171A]/52 to-[#14171A]/25" />
            <div className="relative flex flex-col justify-between gap-6 p-6 text-white sm:p-8 lg:flex-row lg:items-end">
              <div className="max-w-xl space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D4623B] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white">
                    <Sparkles className="h-3 w-3" /> Next Countdown
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur">
                    <Calendar className="h-3.5 w-3.5" />
                    {formatDateRange(nextTrip.startDate, nextTrip.endDate)} · {getTripDurationDays(nextTrip.startDate, nextTrip.endDate)} days
                  </span>
                </div>

                <div>
                  <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
                    {nextTrip.title}
                  </h2>
                  <p className="mt-1.5 flex items-center gap-1.5 text-sm text-white/85">
                    <MapPin className="h-4 w-4 text-[#F6C89E]" />
                    {nextTrip.destination}, {nextTrip.country}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <AvatarStack
                    friends={nextTrip.participants
                      .map((p) => friends.find((f) => f.id === p.friendId))
                      .filter((f): f is Friend => Boolean(f))}
                    max={5}
                    size="sm"
                  />
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-white/95 transition group-hover:translate-x-0.5">
                    Open trip workspace <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>

              {/* Live Countdown Tiles */}
              <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
                {countdown.isPast ? (
                  <div className="rounded-2xl bg-white/15 px-5 py-3 text-center backdrop-blur">
                    <p className="font-display text-2xl font-semibold">Happening now</p>
                    <p className="text-xs text-white/80">Enjoy the trip!</p>
                  </div>
                ) : (
                  [
                    { label: 'Days', value: String(countdown.days) },
                    { label: 'Hours', value: String(countdown.hours).padStart(2, '0') },
                    { label: 'Mins', value: String(countdown.minutes).padStart(2, '0') },
                    { label: 'Secs', value: String(countdown.seconds).padStart(2, '0') },
                  ].map((unit) => (
                    <div
                      key={unit.label}
                      className="flex min-w-[64px] flex-col items-center rounded-2xl border border-white/20 bg-white/14 px-3 py-3 backdrop-blur-md sm:min-w-[74px] sm:py-3.5"
                    >
                      <span className="font-display text-2xl font-semibold tabular-nums leading-none sm:text-3xl">
                        {unit.value}
                      </span>
                      <span className="mt-1.5 text-[10px] font-semibold uppercase tracking-widest text-white/75">
                        {unit.label}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </CoverArt>
        </section>
      )}

      {/* Quick Trip Creation Bar */}
      <form
        onSubmit={handleInlineQuickAdd}
        className="flex flex-col gap-2.5 rounded-2xl border border-[#E6E0D6] bg-white p-3 shadow-[0_1px_2px_rgba(26,26,31,0.03)] md:flex-row md:items-center"
      >
        <div className="flex items-center gap-2 px-2 text-xs font-semibold uppercase tracking-wider text-[#0F766E] md:shrink-0">
          <Sparkles className="h-4 w-4" />
          <span>Quick Create</span>
        </div>
        <input
          type="text"
          value={quickTitle}
          onChange={(e) => setQuickTitle(e.target.value)}
          placeholder="Trip idea (e.g. Goa Beach Weekend)..."
          className="flex-1 rounded-xl border border-[#EFEBE4] bg-[#FAF9F7] px-3.5 py-2 text-sm outline-none transition focus:border-[#0F766E] focus:bg-white"
        />
        <input
          type="text"
          value={quickDest}
          onChange={(e) => setQuickDest(e.target.value)}
          placeholder="Destination"
          className="rounded-xl border border-[#EFEBE4] bg-[#FAF9F7] px-3.5 py-2 text-sm outline-none transition focus:border-[#0F766E] focus:bg-white md:w-44"
        />
        <input
          type="date"
          value={quickDate}
          onChange={(e) => setQuickDate(e.target.value)}
          aria-label="Start date"
          className="rounded-xl border border-[#EFEBE4] bg-[#FAF9F7] px-3 py-2 text-sm text-[#5C5B63] outline-none transition focus:border-[#0F766E] focus:bg-white md:w-40"
        />
        <button
          type="submit"
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#1A1A1F] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#0F766E] cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Start
        </button>
      </form>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E6E0D6] bg-white p-4">
          <div className="flex items-center justify-between text-[#5C5B63]">
            <span className="text-xs font-medium">Upcoming Trips</span>
            <Compass className="h-4 w-4 text-[#0F766E]" />
          </div>
          <p className="font-display mt-2 text-3xl font-semibold text-[#1A1A1F]">{upcomingTrips.length}</p>
          <p className="mt-0.5 text-[11px] text-[#5C5B63]">
            {upcomingTrips.filter((t) => t.status === 'booked').length} booked · {upcomingTrips.filter((t) => t.status === 'planning').length} planning
          </p>
        </div>

        <div className="rounded-2xl border border-[#E6E0D6] bg-white p-4">
          <div className="flex items-center justify-between text-[#5C5B63]">
            <span className="text-xs font-medium">Past Trips</span>
            <Calendar className="h-4 w-4 text-[#D4623B]" />
          </div>
          <p className="font-display mt-2 text-3xl font-semibold text-[#1A1A1F]">{pastTrips.length}</p>
          <p className="mt-0.5 text-[11px] text-[#5C5B63]">Completed memories</p>
        </div>

        <div className="rounded-2xl border border-[#E6E0D6] bg-white p-4">
          <div className="flex items-center justify-between text-[#5C5B63]">
            <span className="text-xs font-medium">Travel Crew</span>
            <Users className="h-4 w-4 text-[#3B5F8A]" />
          </div>
          <p className="font-display mt-2 text-3xl font-semibold text-[#1A1A1F]">{friends.length}</p>
          <p className="mt-0.5 text-[11px] text-[#5C5B63]">Friends in your circle</p>
        </div>

        <div className="rounded-2xl border border-[#E6E0D6] bg-white p-4">
          <div className="flex items-center justify-between text-[#5C5B63]">
            <span className="text-xs font-medium">Planned Budget</span>
            <Wallet className="h-4 w-4 text-[#4F6D4F]" />
          </div>
          <p className="font-display mt-2 text-3xl font-semibold text-[#1A1A1F]">
            {formatCurrency(totalUpcomingBudget, defaultCurrency)}
          </p>
          <p className="mt-0.5 text-[11px] text-[#5C5B63]">Across upcoming trips</p>
        </div>
      </div>

      {/* Main Content Grid: Trips + Recent Updates */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Left 2 Columns: Upcoming & Past Trips */}
        <div className="space-y-8 xl:col-span-2">
          {/* Upcoming trips */}
          <section>
            <div className="mb-3.5 flex items-center justify-between">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#1A1A1F]">Upcoming Trips</h2>
                <p className="text-xs text-[#5C5B63]">Click any trip to manage itinerary, budget, and checklists.</p>
              </div>
              {upcomingTrips.length > 0 && (
                <button
                  type="button"
                  onClick={onNavigateTrips}
                  className="text-xs font-semibold text-[#0F766E] hover:underline cursor-pointer"
                >
                  View all →
                </button>
              )}
            </div>

            {upcomingTrips.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#D6CFC3] bg-white/60 p-8 text-center">
                <Compass className="mx-auto h-8 w-8 text-[#0F766E]/60" />
                <p className="mt-2 text-sm font-semibold text-[#1A1A1F]">No upcoming trips yet</p>
                <p className="mt-1 text-xs text-[#5C5B63]">Use the quick create bar above to start planning with friends.</p>
                <button
                  type="button"
                  onClick={() => onOpenQuickCreate()}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B5A54] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" /> Create your first trip
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {upcomingTrips.map((trip) => (
                  <TripCard
                    key={trip.id}
                    trip={trip}
                    friends={friends}
                    nowMs={nowMs}
                    variant="upcoming"
                    onOpen={onOpenTrip}
                  />
                ))}
              </div>
            )}
          </section>

          {/* Past trips */}
          <section>
            <div className="mb-3.5 flex items-center justify-between">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#1A1A1F]">Past Trips</h2>
                <p className="text-xs text-[#5C5B63]">Revisit highlights, settled expenses, or spin up a sequel trip.</p>
              </div>
              <span className="rounded-full bg-[#EFEBE4] px-2.5 py-1 text-[11px] font-semibold text-[#5C5B63]">
                {pastTrips.length} archived
              </span>
            </div>

            {pastTrips.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#D6CFC3] bg-white/60 p-6 text-center text-xs text-[#5C5B63]">
                Completed trips will appear here with memories and spend summaries.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {pastTrips.map((trip) => (
                  <TripCard
                    key={trip.id}
                    trip={trip}
                    friends={friends}
                    nowMs={nowMs}
                    variant="past"
                    onOpen={onOpenTrip}
                    onDuplicate={onDuplicateTrip}
                  />
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Recent Updates Feed */}
        <aside className="xl:col-span-1">
          <div className="sticky top-6 rounded-2xl border border-[#E6E0D6] bg-white p-5 shadow-[0_1px_2px_rgba(26,26,31,0.03)]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#FAEAE4] text-[#D4623B]">
                  <Bell className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#1A1A1F]">Recent Updates</h2>
                  <p className="text-[11px] text-[#5C5B63]">Live feed from your crew</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onNavigateActivity}
                className="text-[11px] font-semibold text-[#0F766E] hover:underline cursor-pointer"
              >
                All
              </button>
            </div>

            <div className="mt-4">
              <select
                value={updateFilter}
                onChange={(e) => setUpdateFilter(e.target.value)}
                aria-label="Filter updates by trip"
                className="w-full rounded-xl border border-[#EFEBE4] bg-[#FAF9F7] px-3 py-2 text-xs font-medium text-[#3D3C42] outline-none focus:border-[#0F766E]"
              >
                <option value="all">All trips</option>
                {trips.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-4 divide-y divide-[#F1EDE6]">
              {filteredUpdates.length === 0 ? (
                <p className="py-6 text-center text-xs text-[#5C5B63]">No updates for this filter yet.</p>
              ) : (
                filteredUpdates.map((upd) => {
                  const actor = friends.find((f) => f.id === upd.actorId);
                  const trip = trips.find((t) => t.id === upd.tripId);
                  const meta = UPDATE_META[upd.kind];
                  return (
                    <div
                      key={upd.id}
                      onClick={() => trip && onOpenTrip(trip.id)}
                      className="flex gap-3 py-3 transition hover:bg-[#FAF9F7] -mx-2 px-2 rounded-xl cursor-pointer"
                    >
                      <div className="relative shrink-0">
                        <Avatar friend={actor} size="sm" className="ring-0" />
                        <span
                          className={`absolute -bottom-1 -right-1 inline-flex h-4 w-4 items-center justify-center rounded-full ring-2 ring-white ${meta.bg} ${meta.color}`}
                        >
                          {meta.icon}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs leading-relaxed text-[#2C2B30]">
                          <strong className="font-semibold text-[#1A1A1F]">
                            {actor?.name.split(' ')[0] ?? 'Someone'}
                          </strong>{' '}
                          {upd.message}
                        </p>
                        <div className="mt-1 flex items-center gap-2 text-[11px] text-[#7A7873]">
                          {trip && (
                            <span className="max-w-[140px] truncate rounded bg-[#F6F4F0] px-1.5 py-0.5 font-medium text-[#5C5B63]">
                              {trip.destination}
                            </span>
                          )}
                          <span>{formatRelativeTime(upd.timestamp, nowMs)}</span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {upcomingTrips.length > 0 && (
              <div className="mt-4 rounded-xl bg-[#F6F4F0] p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5C5B63]">
                  Upcoming Countdown List
                </p>
                <div className="mt-2.5 space-y-2">
                  {upcomingTrips.slice(0, 3).map((t) => {
                    const cd = getCountdownParts(t.startDate, nowMs);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => onOpenTrip(t.id)}
                        className="flex w-full items-center justify-between gap-2 text-left text-xs transition hover:text-[#0F766E] cursor-pointer"
                      >
                        <span className="truncate font-medium text-[#1A1A1F]">{t.title}</span>
                        <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-[#D4623B]">
                          {cd.isPast ? 'Now' : `${cd.days}d`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
