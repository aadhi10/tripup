import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Hotel,
  MapPin,
  Plane,
  Plus,
  Receipt,
  Star,
  StickyNote,
  Trash2,
  Users,
  Utensils,
  Compass,
  Car,
  X,
} from 'lucide-react';
import type {
  ChecklistCategory,
  ExpenseCategory,
  Friend,
  ItineraryCategory,
  RsvpStatus,
  Trip,
  TripStatus,
  TripUpdate,
  UpdateKind,
} from '../types';
import {
  computeBalances,
  formatCurrency,
  formatDateRange,
  formatRelativeTime,
  getCountdownParts,
  getDayDateLabel,
  getLocalDateStr,
  getTripDurationDays,
  getTripReadiness,
  getTripSpent,
  uid,
} from '../utils';
import { CoverArt } from './CoverArt';
import { Avatar } from './Avatar';

type Tab = 'overview' | 'itinerary' | 'expenses' | 'checklist' | 'notes';

interface TripDetailViewProps {
  trip: Trip;
  friends: Friend[];
  updates: TripUpdate[];
  currentUserId: string;
  nowMs: number;
  onBack: () => void;
  onUpdateTrip: (updated: Trip, log?: { kind: UpdateKind; message: string }) => void;
  onDeleteTrip: (tripId: string) => void;
  onDuplicateTrip: (trip: Trip) => void;
}

const ITINERARY_ICON: Record<ItineraryCategory, React.ReactNode> = {
  flight: <Plane className="h-3.5 w-3.5" />,
  stay: <Hotel className="h-3.5 w-3.5" />,
  food: <Utensils className="h-3.5 w-3.5" />,
  activity: <Compass className="h-3.5 w-3.5" />,
  transport: <Car className="h-3.5 w-3.5" />,
  note: <StickyNote className="h-3.5 w-3.5" />,
};

const RSVP_STYLE: Record<RsvpStatus, string> = {
  confirmed: 'bg-[#E4F3F1] text-[#0B5A54] border-[#B6E0DA]',
  pending: 'bg-[#FEF3C7] text-[#92400E] border-[#F6DF9A]',
  maybe: 'bg-[#EBF2FA] text-[#2D5E8B] border-[#C5D8EC]',
  declined: 'bg-[#FAEAE4] text-[#A33D1F] border-[#EFC6B8]',
};

const RSVP_ORDER: RsvpStatus[] = ['confirmed', 'maybe', 'pending', 'declined'];

export const TripDetailView: React.FC<TripDetailViewProps> = ({
  trip,
  friends,
  updates,
  currentUserId,
  nowMs,
  onBack,
  onUpdateTrip,
  onDeleteTrip,
  onDuplicateTrip,
}) => {
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [selectedDay, setSelectedDay] = useState(0);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Itinerary form
  const [itTitle, setItTitle] = useState('');
  const [itTime, setItTime] = useState('10:00');
  const [itLoc, setItLoc] = useState('');
  const [itCat, setItCat] = useState<ItineraryCategory>('activity');
  const [itCost, setItCost] = useState('');
  const [itNotes, setItNotes] = useState('');

  // Expense form
  const [exTitle, setExTitle] = useState('');
  const [exAmt, setExAmt] = useState('');
  const [exCat, setExCat] = useState<ExpenseCategory>('food');
  const [exPaidBy, setExPaidBy] = useState(currentUserId);
  const [exSplit, setExSplit] = useState<string[]>(() => trip.participants.map((p) => p.friendId));

  // Checklist form
  const [ckTitle, setCkTitle] = useState('');
  const [ckCat, setCkCat] = useState<ChecklistCategory>('packing');
  const [ckAssignee, setCkAssignee] = useState('');
  const [ckFilter, setCkFilter] = useState<'all' | 'open' | 'done'>('all');

  // Note form
  const [ntTitle, setNtTitle] = useState('');
  const [ntContent, setNtContent] = useState('');
  const [ntUrl, setNtUrl] = useState('');

  // Memory highlight state for past trips
  const [memoryDraft, setMemoryDraft] = useState(trip.memoryHighlight ?? '');

  const duration = getTripDurationDays(trip.startDate, trip.endDate);
  const countdown = getCountdownParts(trip.startDate, nowMs);
  const spent = getTripSpent(trip);
  const readiness = getTripReadiness(trip);
  const { balances, settlements } = useMemo(() => computeBalances(trip), [trip]);
  const tripUpdates = useMemo(
    () => updates.filter((u) => u.tripId === trip.id).sort((a, b) => b.timestamp.localeCompare(a.timestamp)),
    [updates, trip.id],
  );

  const tripFriends = useMemo(
    () =>
      trip.participants
        .map((p) => ({ participant: p, friend: friends.find((f) => f.id === p.friendId) }))
        .filter((x): x is { participant: typeof trip.participants[number]; friend: Friend } => Boolean(x.friend)),
    [trip.participants, friends],
  );

  const nonMemberFriends = useMemo(
    () => friends.filter((f) => !trip.participants.some((p) => p.friendId === f.id)),
    [friends, trip.participants],
  );

  const dayItems = useMemo(
    () =>
      trip.itinerary
        .filter((i) => i.dayIndex === selectedDay)
        .sort((a, b) => a.time.localeCompare(b.time)),
    [trip.itinerary, selectedDay],
  );

  const filteredChecklist = useMemo(() => {
    if (ckFilter === 'open') return trip.checklist.filter((c) => !c.done);
    if (ckFilter === 'done') return trip.checklist.filter((c) => c.done);
    return trip.checklist;
  }, [trip.checklist, ckFilter]);

  const handleStatusChange = (status: TripStatus) => {
    onUpdateTrip({ ...trip, status }, { kind: 'trip', message: `changed "${trip.title}" status to ${status}` });
  };

  const handleCycleRsvp = (friendId: string) => {
    const nextParticipants = trip.participants.map((p) => {
      if (p.friendId !== friendId) return p;
      const next = RSVP_ORDER[(RSVP_ORDER.indexOf(p.rsvp) + 1) % RSVP_ORDER.length];
      return { ...p, rsvp: next };
    });
    const fr = friends.find((f) => f.id === friendId);
    const newRsvp = nextParticipants.find((p) => p.friendId === friendId)?.rsvp;
    onUpdateTrip(
      { ...trip, participants: nextParticipants },
      { kind: 'friend', message: `marked ${fr?.name.split(' ')[0] ?? 'a friend'} as ${newRsvp} for "${trip.title}"` },
    );
  };

  const handleAddFriend = (friendId: string) => {
    const fr = friends.find((f) => f.id === friendId);
    const nextParticipants = [...trip.participants, { friendId, rsvp: 'pending' as RsvpStatus, role: 'member' as const }];
    onUpdateTrip(
      { ...trip, participants: nextParticipants },
      { kind: 'friend', message: `invited ${fr?.name.split(' ')[0] ?? 'a friend'} to "${trip.title}"` },
    );
    setExSplit((prev) => (prev.includes(friendId) ? prev : [...prev, friendId]));
  };

  const handleRemoveFriend = (friendId: string) => {
    if (trip.participants.length <= 1) return;
    const fr = friends.find((f) => f.id === friendId);
    onUpdateTrip(
      { ...trip, participants: trip.participants.filter((p) => p.friendId !== friendId) },
      { kind: 'friend', message: `removed ${fr?.name.split(' ')[0] ?? 'a friend'} from "${trip.title}"` },
    );
  };

  const handleAddItinerary = (e: React.FormEvent) => {
    e.preventDefault();
    if (!itTitle.trim()) return;
    const newItem = {
      id: uid('it'),
      dayIndex: selectedDay,
      time: itTime || '10:00',
      title: itTitle.trim(),
      location: itLoc.trim() || trip.destination,
      category: itCat,
      cost: Math.max(0, Number(itCost) || 0),
      notes: itNotes.trim() || undefined,
      addedBy: currentUserId,
    };
    onUpdateTrip(
      { ...trip, itinerary: [...trip.itinerary, newItem] },
      { kind: 'itinerary', message: `added "${newItem.title}" to Day ${selectedDay + 1} of ${trip.destination}` },
    );
    setItTitle('');
    setItLoc('');
    setItCost('');
    setItNotes('');
  };

  const handleDeleteItinerary = (id: string) => {
    const item = trip.itinerary.find((i) => i.id === id);
    onUpdateTrip(
      { ...trip, itinerary: trip.itinerary.filter((i) => i.id !== id) },
      item ? { kind: 'itinerary', message: `removed "${item.title}" from ${trip.destination}` } : undefined,
    );
  };

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(exAmt);
    if (!exTitle.trim() || !amount || amount <= 0) return;
    const splitAmong = exSplit.length > 0 ? exSplit : trip.participants.map((p) => p.friendId);
    const newExp = {
      id: uid('ex'),
      title: exTitle.trim(),
      amount,
      category: exCat,
      paidBy: exPaidBy || currentUserId,
      splitAmong,
      date: getLocalDateStr(0),
      settled: false,
    };
    onUpdateTrip(
      { ...trip, expenses: [newExp, ...trip.expenses] },
      {
        kind: 'expense',
        message: `added "${newExp.title}" (${formatCurrency(newExp.amount, trip.currency)}) in ${trip.destination}`,
      },
    );
    setExTitle('');
    setExAmt('');
  };

  const handleToggleExpenseSettled = (id: string) => {
    const nextExpenses = trip.expenses.map((ex) => (ex.id === id ? { ...ex, settled: !ex.settled } : ex));
    const item = nextExpenses.find((ex) => ex.id === id);
    onUpdateTrip(
      { ...trip, expenses: nextExpenses },
      item
        ? {
            kind: 'expense',
            message: `marked "${item.title}" as ${item.settled ? 'settled' : 'unsettled'}`,
          }
        : undefined,
    );
  };

  const handleDeleteExpense = (id: string) => {
    onUpdateTrip({ ...trip, expenses: trip.expenses.filter((ex) => ex.id !== id) });
  };

  const handleAddChecklist = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ckTitle.trim()) return;
    const item = {
      id: uid('ck'),
      title: ckTitle.trim(),
      category: ckCat,
      done: false,
      assigneeId: ckAssignee || undefined,
    };
    onUpdateTrip(
      { ...trip, checklist: [item, ...trip.checklist] },
      { kind: 'checklist', message: `added task "${item.title}" to ${trip.destination}` },
    );
    setCkTitle('');
  };

  const handleToggleChecklist = (id: string) => {
    const nextList = trip.checklist.map((c) => (c.id === id ? { ...c, done: !c.done } : c));
    const item = nextList.find((c) => c.id === id);
    onUpdateTrip(
      { ...trip, checklist: nextList },
      item?.done ? { kind: 'checklist', message: `completed "${item.title}"` } : undefined,
    );
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ntTitle.trim() && !ntContent.trim()) return;
    const note = {
      id: uid('nt'),
      title: ntTitle.trim() || 'Shared Note',
      content: ntContent.trim(),
      url: ntUrl.trim() || undefined,
      updatedAt: new Date().toISOString(),
      authorId: currentUserId,
    };
    onUpdateTrip(
      { ...trip, notes: [note, ...trip.notes] },
      { kind: 'note', message: `posted note "${note.title}" in ${trip.destination}` },
    );
    setNtTitle('');
    setNtContent('');
    setNtUrl('');
  };

  const handleSaveMemory = () => {
    onUpdateTrip(
      { ...trip, memoryHighlight: memoryDraft.trim() },
      { kind: 'note', message: `updated trip highlight for "${trip.title}"` },
    );
  };

  return (
    <div className="animate-fade-in space-y-6">
      {/* Top back bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium text-[#5C5B63] transition hover:bg-white hover:text-[#1A1A1F] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </button>

        <div className="flex items-center gap-2">
          <select
            value={trip.status}
            onChange={(e) => handleStatusChange(e.target.value as TripStatus)}
            aria-label="Trip status"
            className="rounded-xl border border-[#E6E0D6] bg-white px-3 py-2 text-xs font-semibold text-[#1A1A1F] outline-none focus:border-[#0F766E] cursor-pointer"
          >
            <option value="planning">Planning</option>
            <option value="booked">Booked</option>
            <option value="ongoing">Ongoing</option>
            <option value="past">Past / Completed</option>
          </select>

          <button
            type="button"
            onClick={() => onDuplicateTrip(trip)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6E0D6] bg-white px-3 py-2 text-xs font-semibold text-[#3D3C42] transition hover:border-[#C9C1B4] cursor-pointer"
          >
            <Copy className="h-3.5 w-3.5" /> Duplicate
          </button>

          {confirmDelete ? (
            <div className="flex items-center gap-1.5 rounded-xl border border-[#E8B6A5] bg-[#FAEAE4] px-2.5 py-1.5">
              <span className="text-xs font-semibold text-[#A33D1F]">Delete?</span>
              <button
                type="button"
                onClick={() => onDeleteTrip(trip.id)}
                className="rounded-lg bg-[#C24124] px-2 py-1 text-[11px] font-semibold text-white cursor-pointer"
              >
                Yes
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="rounded-lg px-2 py-1 text-[11px] font-semibold text-[#5C5B63] cursor-pointer"
              >
                No
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              aria-label="Delete trip"
              className="inline-flex items-center justify-center rounded-xl border border-[#E6E0D6] bg-white p-2 text-[#5C5B63] transition hover:border-[#E8B6A5] hover:bg-[#FAEAE4] hover:text-[#A33D1F] cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Hero Cover */}
      <div className="overflow-hidden rounded-3xl border border-[#E6E0D6] shadow-sm">
        <CoverArt theme={trip.coverTheme} customUrl={trip.customCoverUrl} className="min-h-[210px]">
          <div className="absolute inset-0 bg-gradient-to-t from-[#14171A]/80 via-[#14171A]/35 to-transparent" />
          <div className="relative flex flex-col justify-end gap-4 p-6 text-white sm:p-8 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-1 font-medium backdrop-blur">
                  <Calendar className="h-3.5 w-3.5" />
                  {formatDateRange(trip.startDate, trip.endDate)} · {duration} days
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-1 font-medium backdrop-blur">
                  <MapPin className="h-3.5 w-3.5" />
                  {trip.destination}, {trip.country}
                </span>
              </div>
              <h1 className="font-display mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                {trip.title}
              </h1>
              <p className="mt-1.5 max-w-2xl text-sm text-white/85">{trip.tagline}</p>
            </div>

            {trip.status !== 'past' && (
              <div className="flex shrink-0 items-center gap-2 rounded-2xl border border-white/20 bg-white/15 px-4 py-3 backdrop-blur-md">
                <Clock className="h-4 w-4 text-[#F6C89E]" />
                {countdown.isPast ? (
                  <span className="text-sm font-semibold">Trip in progress</span>
                ) : (
                  <div className="text-sm">
                    <span className="font-display text-xl font-semibold tabular-nums">{countdown.days}d</span>{' '}
                    <span className="tabular-nums text-white/85">
                      {String(countdown.hours).padStart(2, '0')}h {String(countdown.minutes).padStart(2, '0')}m
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        </CoverArt>

        {/* Sub-navigation tabs */}
        <div className="flex gap-1 overflow-x-auto bg-white px-4 py-2 sm:px-6">
          {(
            [
              { id: 'overview', label: 'Overview', icon: <Users className="h-3.5 w-3.5" /> },
              { id: 'itinerary', label: `Itinerary (${trip.itinerary.length})`, icon: <Calendar className="h-3.5 w-3.5" /> },
              { id: 'expenses', label: `Expenses (${trip.expenses.length})`, icon: <Receipt className="h-3.5 w-3.5" /> },
              { id: 'checklist', label: `Checklist (${readiness.done}/${readiness.total})`, icon: <CheckCircle2 className="h-3.5 w-3.5" /> },
              { id: 'notes', label: `Notes & Updates (${trip.notes.length})`, icon: <StickyNote className="h-3.5 w-3.5" /> },
            ] as Array<{ id: Tab; label: string; icon: React.ReactNode }>
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                  active ? 'bg-[#0F766E] text-white' : 'text-[#5C5B63] hover:bg-[#F6F4F0] hover:text-[#1A1A1F]'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-[#E6E0D6] bg-white p-4">
                <p className="text-[11px] font-medium text-[#5C5B63]">Duration</p>
                <p className="font-display mt-1 text-2xl font-semibold">{duration}d</p>
              </div>
              <div className="rounded-2xl border border-[#E6E0D6] bg-white p-4">
                <p className="text-[11px] font-medium text-[#5C5B63]">Activities</p>
                <p className="font-display mt-1 text-2xl font-semibold">{trip.itinerary.length}</p>
              </div>
              <div className="rounded-2xl border border-[#E6E0D6] bg-white p-4">
                <p className="text-[11px] font-medium text-[#5C5B63]">Spent</p>
                <p className="font-display mt-1 text-2xl font-semibold">{formatCurrency(spent, trip.currency)}</p>
              </div>
              <div className="rounded-2xl border border-[#E6E0D6] bg-white p-4">
                <p className="text-[11px] font-medium text-[#5C5B63]">Checklist</p>
                <p className="font-display mt-1 text-2xl font-semibold">{readiness.pct}%</p>
              </div>
            </div>

            {/* Friends & RSVPs */}
            <div className="rounded-2xl border border-[#E6E0D6] bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl font-semibold">Trip Crew</h2>
                  <p className="text-xs text-[#5C5B63]">Click an RSVP pill to cycle status.</p>
                </div>
                <span className="rounded-full bg-[#F6F4F0] px-2.5 py-1 text-xs font-semibold text-[#5C5B63]">
                  {tripFriends.filter((x) => x.participant.rsvp === 'confirmed').length} confirmed
                </span>
              </div>

              <div className="mt-4 divide-y divide-[#F1EDE6]">
                {tripFriends.map(({ participant, friend }) => (
                  <div key={friend.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar friend={friend} size="md" className="ring-0" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#1A1A1F]">
                          {friend.name}{' '}
                          {participant.role === 'organizer' && (
                            <span className="ml-1 rounded bg-[#F6F4F0] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#5C5B63]">
                              Host
                            </span>
                          )}
                        </p>
                        <p className="truncate text-xs text-[#5C5B63]">{friend.location}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCycleRsvp(friend.id)}
                        className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold capitalize transition cursor-pointer ${RSVP_STYLE[participant.rsvp]}`}
                      >
                        {participant.rsvp}
                      </button>
                      {participant.role !== 'organizer' && (
                        <button
                          type="button"
                          onClick={() => handleRemoveFriend(friend.id)}
                          aria-label={`Remove ${friend.name}`}
                          className="rounded-lg p-1 text-[#9B968D] hover:bg-[#FAEAE4] hover:text-[#A33D1F] cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {nonMemberFriends.length > 0 && (
                <div className="mt-4 border-t border-[#F1EDE6] pt-4">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#5C5B63]">
                    Add from your circle
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {nonMemberFriends.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => handleAddFriend(f.id)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-[#C9C1B4] bg-[#FAF9F7] px-2.5 py-1 text-xs font-medium text-[#3D3C42] transition hover:border-[#0F766E] hover:bg-[#E4F3F1] hover:text-[#0B5A54] cursor-pointer"
                      >
                        <Plus className="h-3 w-3" /> {f.name.split(' ')[0]}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {trip.status === 'past' && (
              <div className="rounded-2xl border border-[#E6E0D6] bg-white p-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-xl font-semibold">Memory Highlight</h2>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => onUpdateTrip({ ...trip, rating: n })}
                        className="cursor-pointer"
                      >
                        <Star
                          className={`h-4 w-4 ${
                            (trip.rating ?? 0) >= n ? 'fill-[#F5C563] text-[#F5C563]' : 'text-[#D6CFC3]'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  rows={3}
                  value={memoryDraft}
                  onChange={(e) => setMemoryDraft(e.target.value)}
                  placeholder="Capture the best moment from this trip..."
                  className="mt-3 w-full rounded-xl border border-[#E6E0D6] bg-[#FAF9F7] p-3 text-sm outline-none focus:border-[#0F766E] focus:bg-white"
                />
                <button
                  type="button"
                  onClick={handleSaveMemory}
                  className="mt-2 rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B5A54] cursor-pointer"
                >
                  Save highlight
                </button>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[#E6E0D6] bg-white p-5">
            <h2 className="font-display text-xl font-semibold">Recent Activity</h2>
            <div className="mt-3 divide-y divide-[#F1EDE6]">
              {tripUpdates.length === 0 ? (
                <p className="py-6 text-center text-xs text-[#5C5B63]">No updates logged yet.</p>
              ) : (
                tripUpdates.slice(0, 6).map((u) => {
                  const actor = friends.find((f) => f.id === u.actorId);
                  return (
                    <div key={u.id} className="flex gap-2.5 py-3">
                      <Avatar friend={actor} size="xs" className="mt-0.5 ring-0" />
                      <div className="text-xs">
                        <p className="leading-relaxed text-[#2C2B30]">
                          <strong>{actor?.name.split(' ')[0] ?? 'Someone'}</strong> {u.message}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#7A7873]">{formatRelativeTime(u.timestamp, nowMs)}</p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* ITINERARY TAB */}
      {activeTab === 'itinerary' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            {/* Day selector */}
            <div className="flex gap-2 overflow-x-auto pb-1">
              {Array.from({ length: duration }).map((_, idx) => {
                const label = getDayDateLabel(trip.startDate, idx);
                const count = trip.itinerary.filter((i) => i.dayIndex === idx).length;
                const active = selectedDay === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedDay(idx)}
                    className={`flex shrink-0 flex-col items-start rounded-2xl border px-4 py-2.5 text-left transition cursor-pointer ${
                      active
                        ? 'border-[#0F766E] bg-[#0F766E] text-white shadow-sm'
                        : 'border-[#E6E0D6] bg-white text-[#1A1A1F] hover:border-[#C9C1B4]'
                    }`}
                  >
                    <span className={`text-[10px] font-semibold uppercase tracking-wider ${active ? 'text-white/80' : 'text-[#5C5B63]'}`}>
                      Day {idx + 1} · {label.weekday}
                    </span>
                    <span className="mt-0.5 text-sm font-semibold">{label.short}</span>
                    {count > 0 && (
                      <span className={`mt-1 text-[10px] font-medium ${active ? 'text-white/85' : 'text-[#0F766E]'}`}>
                        {count} {count === 1 ? 'stop' : 'stops'}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="rounded-2xl border border-[#E6E0D6] bg-white p-5">
              <h2 className="font-display text-xl font-semibold">
                Day {selectedDay + 1} — {getDayDateLabel(trip.startDate, selectedDay).full}
              </h2>

              {dayItems.length === 0 ? (
                <p className="py-10 text-center text-sm text-[#5C5B63]">
                  Nothing scheduled for Day {selectedDay + 1} yet. Add your first stop →
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {dayItems.map((item) => {
                    const adder = friends.find((f) => f.id === item.addedBy);
                    return (
                      <div
                        key={item.id}
                        className="flex items-start gap-3 rounded-2xl border border-[#F1EDE6] bg-[#FAF9F7] p-4 transition hover:border-[#E0D9CD]"
                      >
                        <div className="w-14 shrink-0 pt-0.5 text-xs font-bold tabular-nums text-[#0F766E]">
                          {item.time}
                        </div>
                        <div className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-[#0F766E] shadow-xs">
                          {ITINERARY_ICON[item.category]}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="text-sm font-semibold text-[#1A1A1F]">{item.title}</h3>
                            {item.cost > 0 && (
                              <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-[#3D3C42]">
                                {formatCurrency(item.cost, trip.currency)}
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 flex items-center gap-1 text-xs text-[#5C5B63]">
                            <MapPin className="h-3 w-3" /> {item.location}
                          </p>
                          {item.notes && <p className="mt-1.5 text-xs text-[#5C5B63]">{item.notes}</p>}
                          <p className="mt-1.5 text-[10px] font-medium text-[#8C8982]">
                            Added by {adder?.name.split(' ')[0] ?? 'friend'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteItinerary(item.id)}
                          aria-label="Remove item"
                          className="rounded-lg p-1 text-[#9B968D] hover:bg-[#FAEAE4] hover:text-[#A33D1F] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Add Activity Form */}
          <form onSubmit={handleAddItinerary} className="h-fit space-y-3 rounded-2xl border border-[#E6E0D6] bg-white p-5">
            <h3 className="font-display text-lg font-semibold">Add to Day {selectedDay + 1}</h3>
            <input
              type="text"
              value={itTitle}
              onChange={(e) => setItTitle(e.target.value)}
              placeholder="Activity or reservation"
              required
              className="w-full rounded-xl border border-[#E6E0D6] bg-[#FAF9F7] px-3 py-2 text-sm outline-none focus:border-[#0F766E] focus:bg-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="time"
                value={itTime}
                onChange={(e) => setItTime(e.target.value)}
                className="rounded-xl border border-[#E6E0D6] bg-[#FAF9F7] px-3 py-2 text-sm outline-none focus:border-[#0F766E] focus:bg-white"
              />
              <select
                value={itCat}
                onChange={(e) => setItCat(e.target.value as ItineraryCategory)}
                className="rounded-xl border border-[#E6E0D6] bg-[#FAF9F7] px-3 py-2 text-sm outline-none focus:border-[#0F766E] focus:bg-white"
              >
                <option value="activity">Activity</option>
                <option value="food">Food</option>
                <option value="stay">Stay</option>
                <option value="transport">Transport</option>
                <option value="flight">Flight</option>
                <option value="note">Note</option>
              </select>
            </div>
            <input
              type="text"
              value={itLoc}
              onChange={(e) => setItLoc(e.target.value)}
              placeholder="Location / neighborhood"
              className="w-full rounded-xl border border-[#E6E0D6] bg-[#FAF9F7] px-3 py-2 text-sm outline-none focus:border-[#0F766E] focus:bg-white"
            />
            <input
              type="number"
              min="0"
              step="1"
              value={itCost}
              onChange={(e) => setItCost(e.target.value)}
              placeholder={`Est. cost (${trip.currency}, optional)`}
              className="w-full rounded-xl border border-[#E6E0D6] bg-[#FAF9F7] px-3 py-2 text-sm outline-none focus:border-[#0F766E] focus:bg-white"
            />
            <textarea
              rows={2}
              value={itNotes}
              onChange={(e) => setItNotes(e.target.value)}
              placeholder="Notes, confirmation #, tips..."
              className="w-full rounded-xl border border-[#E6E0D6] bg-[#FAF9F7] px-3 py-2 text-sm outline-none focus:border-[#0F766E] focus:bg-white"
            />
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0F766E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0B5A54] cursor-pointer"
            >
              <Plus className="h-4 w-4" /> Add to Itinerary
            </button>
          </form>
        </div>
      )}

      {/* EXPENSES TAB */}
      {activeTab === 'expenses' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-5 lg:col-span-2">
            {/* Budget progress */}
            <div className="rounded-2xl border border-[#E6E0D6] bg-white p-5">
              <div className="flex items-end justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-[#5C5B63]">Total Logged Spend</p>
                  <p className="font-display mt-0.5 text-3xl font-semibold text-[#1A1A1F]">
                    {formatCurrency(spent, trip.currency)}
                  </p>
                </div>
                <p className="text-xs text-[#5C5B63]">
                  of <strong>{formatCurrency(trip.budget, trip.currency)}</strong> budget
                </p>
              </div>
              <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-[#EFEBE4]">
                <div
                  className={`h-full rounded-full transition-all ${
                    spent > trip.budget && trip.budget > 0 ? 'bg-[#D4623B]' : 'bg-[#0F766E]'
                  }`}
                  style={{ width: `${trip.budget > 0 ? Math.min(100, (spent / trip.budget) * 100) : 0}%` }}
                />
              </div>

              {/* Settlement summary */}
              {settlements.length > 0 && (
                <div className="mt-5 rounded-xl bg-[#F6F4F0] p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5C5B63]">
                    Suggested Settlements
                  </p>
                  <div className="mt-2 space-y-2">
                    {settlements.map((s, idx) => {
                      const from = friends.find((f) => f.id === s.fromId);
                      const to = friends.find((f) => f.id === s.toId);
                      return (
                        <div key={idx} className="flex items-center justify-between text-xs">
                          <span className="text-[#2C2B30]">
                            <strong>{from?.name.split(' ')[0]}</strong> pays{' '}
                            <strong>{to?.name.split(' ')[0]}</strong>
                          </span>
                          <span className="font-bold text-[#0F766E]">
                            {formatCurrency(s.amount, trip.currency)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Individual balances */}
              <div className="mt-4 flex flex-wrap gap-2">
                {tripFriends.map(({ friend }) => {
                  const bal = Math.round((balances[friend.id] ?? 0) * 100) / 100;
                  return (
                    <div
                      key={friend.id}
                      className="inline-flex items-center gap-2 rounded-full border border-[#E6E0D6] bg-white px-3 py-1.5 text-xs"
                    >
                      <Avatar friend={friend} size="xs" className="ring-0" />
                      <span className="font-medium">{friend.name.split(' ')[0]}</span>
                      <span
                        className={`font-bold tabular-nums ${
                          bal > 0.01 ? 'text-[#0F766E]' : bal < -0.01 ? 'text-[#C2512B]' : 'text-[#5C5B63]'
                        }`}
                      >
                        {bal > 0.01 ? '+' : ''}
                        {formatCurrency(bal, trip.currency)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Expense List */}
            <div className="rounded-2xl border border-[#E6E0D6] bg-white p-5">
              <h3 className="font-display text-xl font-semibold">Expense Log</h3>
              {trip.expenses.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#5C5B63]">No shared expenses logged yet.</p>
              ) : (
                <div className="mt-3 divide-y divide-[#F1EDE6]">
                  {trip.expenses.map((ex) => {
                    const payer = friends.find((f) => f.id === ex.paidBy);
                    return (
                      <div key={ex.id} className="flex items-center justify-between gap-3 py-3.5">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p className={`truncate text-sm font-semibold ${ex.settled ? 'line-through text-[#8C8982]' : 'text-[#1A1A1F]'}`}>
                              {ex.title}
                            </p>
                            <span className="rounded bg-[#F6F4F0] px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#5C5B63]">
                              {ex.category}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-[#5C5B63]">
                            Paid by <strong>{payer?.name.split(' ')[0] ?? '—'}</strong> · Split among {ex.splitAmong.length}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold tabular-nums text-[#1A1A1F]">
                            {formatCurrency(ex.amount, trip.currency)}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleToggleExpenseSettled(ex.id)}
                            className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition cursor-pointer ${
                              ex.settled
                                ? 'bg-[#E4F3F1] text-[#0B5A54]'
                                : 'bg-[#F6F4F0] text-[#5C5B63] hover:bg-[#E4F3F1] hover:text-[#0B5A54]'
                            }`}
                          >
                            {ex.settled ? 'Settled' : 'Settle'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteExpense(ex.id)}
                            aria-label="Delete expense"
                            className="rounded-lg p-1 text-[#9B968D] hover:bg-[#FAEAE4] hover:text-[#A33D1F] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Add Expense Form */}
          <form onSubmit={handleAddExpense} className="h-fit space-y-3 rounded-2xl border border-[#E6E0D6] bg-white p-5">
            <h3 className="font-display text-lg font-semibold">Log Shared Expense</h3>
            <input
              type="text"
              value={exTitle}
              onChange={(e) => setExTitle(e.target.value)}
              placeholder="e.g. Ferry tickets, Group dinner"
              required
              className="w-full rounded-xl border border-[#E6E0D6] bg-[#FAF9F7] px-3 py-2 text-sm outline-none focus:border-[#0F766E] focus:bg-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={exAmt}
                onChange={(e) => setExAmt(e.target.value)}
                placeholder={`Amount (${trip.currency})`}
                required
                className="rounded-xl border border-[#E6E0D6] bg-[#FAF9F7] px-3 py-2 text-sm outline-none focus:border-[#0F766E] focus:bg-white"
              />
              <select
                value={exCat}
                onChange={(e) => setExCat(e.target.value as ExpenseCategory)}
                className="rounded-xl border border-[#E6E0D6] bg-[#FAF9F7] px-3 py-2 text-sm outline-none focus:border-[#0F766E] focus:bg-white"
              >
                <option value="food">Food</option>
                <option value="stay">Stay</option>
                <option value="transport">Transport</option>
                <option value="activities">Activities</option>
                <option value="gear">Gear</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#5C5B63]">
                Paid by
              </label>
              <select
                value={exPaidBy}
                onChange={(e) => setExPaidBy(e.target.value)}
                className="w-full rounded-xl border border-[#E6E0D6] bg-[#FAF9F7] px-3 py-2 text-sm outline-none focus:border-[#0F766E] focus:bg-white"
              >
                {tripFriends.map(({ friend }) => (
                  <option key={friend.id} value={friend.id}>
                    {friend.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[#5C5B63]">
                Split equally among
              </label>
              <div className="flex flex-wrap gap-1.5">
                {tripFriends.map(({ friend }) => {
                  const selected = exSplit.includes(friend.id);
                  return (
                    <button
                      key={friend.id}
                      type="button"
                      onClick={() =>
                        setExSplit((prev) =>
                          prev.includes(friend.id) ? prev.filter((id) => id !== friend.id) : [...prev, friend.id],
                        )
                      }
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                        selected
                          ? 'border-[#0F766E] bg-[#E4F3F1] text-[#0B5A54]'
                          : 'border-[#E6E0D6] bg-white text-[#5C5B63]'
                      }`}
                    >
                      {friend.name.split(' ')[0]}
                      {selected && <Check className="h-3 w-3" />}
                    </button>
                  );
                })}
              </div>
            </div>
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0F766E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0B5A54] cursor-pointer"
            >
              <Plus className="h-4 w-4" /> Add Expense
            </button>
          </form>
        </div>
      )}

      {/* CHECKLIST TAB */}
      {activeTab === 'checklist' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <div className="rounded-2xl border border-[#E6E0D6] bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-semibold">Checklist & Packing</h2>
                  <p className="text-xs text-[#5C5B63]">
                    {readiness.done} of {readiness.total} completed ({readiness.pct}%)
                  </p>
                </div>
                <div className="flex gap-1 rounded-xl bg-[#F6F4F0] p-1">
                  {(['all', 'open', 'done'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setCkFilter(f)}
                      className={`rounded-lg px-3 py-1 text-xs font-semibold capitalize cursor-pointer ${
                        ckFilter === f ? 'bg-white text-[#1A1A1F] shadow-xs' : 'text-[#5C5B63]'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#EFEBE4]">
                <div
                  className="h-full rounded-full bg-[#0F766E] transition-all"
                  style={{ width: `${readiness.pct}%` }}
                />
              </div>

              <div className="mt-4 divide-y divide-[#F1EDE6]">
                {filteredChecklist.length === 0 ? (
                  <p className="py-8 text-center text-sm text-[#5C5B63]">All clear here!</p>
                ) : (
                  filteredChecklist.map((item) => {
                    const assignee = friends.find((f) => f.id === item.assigneeId);
                    return (
                      <div key={item.id} className="flex items-center justify-between gap-3 py-3">
                        <button
                          type="button"
                          onClick={() => handleToggleChecklist(item.id)}
                          className="flex min-w-0 flex-1 items-center gap-3 text-left cursor-pointer"
                        >
                          <span
                            className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                              item.done
                                ? 'border-[#0F766E] bg-[#0F766E] text-white'
                                : 'border-[#C9C1B4] bg-white hover:border-[#0F766E]'
                            }`}
                          >
                            {item.done && <Check className="h-3.5 w-3.5" />}
                          </span>
                          <span
                            className={`truncate text-sm ${
                              item.done ? 'line-through text-[#8C8982]' : 'font-medium text-[#1A1A1F]'
                            }`}
                          >
                            {item.title}
                          </span>
                        </button>

                        <div className="flex items-center gap-2">
                          <span className="rounded-full bg-[#F6F4F0] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#5C5B63]">
                            {item.category}
                          </span>
                          {assignee && <Avatar friend={assignee} size="xs" className="ring-0" />}
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateTrip({ ...trip, checklist: trip.checklist.filter((c) => c.id !== item.id) })
                            }
                            aria-label="Delete item"
                            className="rounded-lg p-1 text-[#9B968D] hover:bg-[#FAEAE4] hover:text-[#A33D1F] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          <form onSubmit={handleAddChecklist} className="h-fit space-y-3 rounded-2xl border border-[#E6E0D6] bg-white p-5">
            <h3 className="font-display text-lg font-semibold">Add Task or Item</h3>
            <input
              type="text"
              value={ckTitle}
              onChange={(e) => setCkTitle(e.target.value)}
              placeholder="e.g. Book airport shuttle"
              required
              className="w-full rounded-xl border border-[#E6E0D6] bg-[#FAF9F7] px-3 py-2 text-sm outline-none focus:border-[#0F766E] focus:bg-white"
            />
            <select
              value={ckCat}
              onChange={(e) => setCkCat(e.target.value as ChecklistCategory)}
              className="w-full rounded-xl border border-[#E6E0D6] bg-[#FAF9F7] px-3 py-2 text-sm outline-none focus:border-[#0F766E] focus:bg-white"
            >
              <option value="packing">Packing</option>
              <option value="booking">Booking</option>
              <option value="docs">Documents</option>
              <option value="group">Group Task</option>
            </select>
            <select
              value={ckAssignee}
              onChange={(e) => setCkAssignee(e.target.value)}
              className="w-full rounded-xl border border-[#E6E0D6] bg-[#FAF9F7] px-3 py-2 text-sm outline-none focus:border-[#0F766E] focus:bg-white"
            >
              <option value="">Unassigned (anyone)</option>
              {tripFriends.map(({ friend }) => (
                <option key={friend.id} value={friend.id}>
                  Assign to {friend.name.split(' ')[0]}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0F766E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0B5A54] cursor-pointer"
            >
              <Plus className="h-4 w-4" /> Add to Checklist
            </button>
          </form>
        </div>
      )}

      {/* NOTES & UPDATES TAB */}
      {activeTab === 'notes' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {trip.notes.map((n) => {
                const author = friends.find((f) => f.id === n.authorId);
                return (
                  <div key={n.id} className="flex flex-col rounded-2xl border border-[#E6E0D6] bg-white p-5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-bold text-[#1A1A1F]">{n.title}</h3>
                      <button
                        type="button"
                        onClick={() => onUpdateTrip({ ...trip, notes: trip.notes.filter((x) => x.id !== n.id) })}
                        className="rounded p-1 text-[#9B968D] hover:bg-[#FAEAE4] hover:text-[#A33D1F] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="mt-2 flex-1 whitespace-pre-line text-xs leading-relaxed text-[#5C5B63]">
                      {n.content}
                    </p>
                    {n.url && (
                      <a
                        href={n.url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] hover:underline"
                      >
                        Open link <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    <div className="mt-3 flex items-center justify-between border-t border-[#F1EDE6] pt-2.5 text-[11px] text-[#7A7873]">
                      <span>{author?.name.split(' ')[0] ?? 'Friend'}</span>
                      <span>{formatRelativeTime(n.updatedAt, nowMs)}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {trip.notes.length === 0 && (
              <div className="rounded-2xl border border-dashed border-[#D6CFC3] bg-white/60 p-8 text-center text-sm text-[#5C5B63]">
                Pin Airbnb links, restaurant lists, or flight confirmation codes here.
              </div>
            )}
          </div>

          <form onSubmit={handleAddNote} className="h-fit space-y-3 rounded-2xl border border-[#E6E0D6] bg-white p-5">
            <h3 className="font-display text-lg font-semibold">Add Pinned Note</h3>
            <input
              type="text"
              value={ntTitle}
              onChange={(e) => setNtTitle(e.target.value)}
              placeholder="Note title"
              required
              className="w-full rounded-xl border border-[#E6E0D6] bg-[#FAF9F7] px-3 py-2 text-sm outline-none focus:border-[#0F766E] focus:bg-white"
            />
            <textarea
              rows={4}
              value={ntContent}
              onChange={(e) => setNtContent(e.target.value)}
              placeholder="Details, addresses, shortlisted restaurants..."
              className="w-full rounded-xl border border-[#E6E0D6] bg-[#FAF9F7] px-3 py-2 text-sm outline-none focus:border-[#0F766E] focus:bg-white"
            />
            <input
              type="url"
              value={ntUrl}
              onChange={(e) => setNtUrl(e.target.value)}
              placeholder="Link URL (optional)"
              className="w-full rounded-xl border border-[#E6E0D6] bg-[#FAF9F7] px-3 py-2 text-sm outline-none focus:border-[#0F766E] focus:bg-white"
            />
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0F766E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0B5A54] cursor-pointer"
            >
              <Plus className="h-4 w-4" /> Pin Note
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
