import React, { useMemo, useState } from 'react';
import {
  Bell,
  Download,
  Mail,
  MapPin,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import type { AppSettings, Friend, Trip, TripUpdate } from '../types';
import { AVATAR_COLORS, CURRENCIES, formatRelativeTime, getInitials, isTripPast, uid } from '../utils';
import { TripCard } from './TripCard';
import { Avatar } from './Avatar';

/* ---------- TRIPS DIRECTORY VIEW ---------- */

export const TripsDirectoryView: React.FC<{
  trips: Trip[];
  friends: Friend[];
  nowMs: number;
  onOpenTrip: (id: string) => void;
  onOpenQuickCreate: () => void;
  onDuplicateTrip: (trip: Trip) => void;
}> = ({ trips, friends, nowMs, onOpenTrip, onOpenQuickCreate, onDuplicateTrip }) => {
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<'all' | 'upcoming' | 'past'>('all');

  const now = useMemo(() => new Date(nowMs), [Math.floor(nowMs / 60000)]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return trips
      .filter((t) => {
        const past = isTripPast(t, now);
        if (tab === 'upcoming' && past) return false;
        if (tab === 'past' && !past) return false;
        if (!q) return true;
        return (
          t.title.toLowerCase().includes(q) ||
          t.destination.toLowerCase().includes(q) ||
          t.country.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.startDate.localeCompare(b.startDate));
  }, [trips, tab, query, now]);

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#0F766E]">All Trips</p>
          <h1 className="font-display mt-1 text-3xl font-semibold">Your Travel Board</h1>
        </div>
        <button
          type="button"
          onClick={onOpenQuickCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0B5A54] cursor-pointer"
        >
          <Plus className="h-4 w-4" /> New Trip
        </button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1 rounded-xl border border-[#E6E0D6] bg-white p-1">
          {(['all', 'upcoming', 'past'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold capitalize cursor-pointer ${
                tab === t ? 'bg-[#0F766E] text-white' : 'text-[#5C5B63] hover:text-[#1A1A1F]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C8982]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search destination or title..."
            className="w-full rounded-xl border border-[#E6E0D6] bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-[#0F766E]"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D6CFC3] bg-white/60 p-10 text-center text-sm text-[#5C5B63]">
          No trips match your current filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((trip) => (
            <TripCard
              key={trip.id}
              trip={trip}
              friends={friends}
              nowMs={nowMs}
              variant={isTripPast(trip, now) ? 'past' : 'upcoming'}
              onOpen={onOpenTrip}
              onDuplicate={onDuplicateTrip}
            />
          ))}
        </div>
      )}
    </div>
  );
};

/* ---------- ACTIVITY FEED VIEW ---------- */

export const ActivityView: React.FC<{
  updates: TripUpdate[];
  trips: Trip[];
  friends: Friend[];
  nowMs: number;
  onOpenTrip: (id: string) => void;
}> = ({ updates, trips, friends, nowMs, onOpenTrip }) => {
  const [tripFilter, setTripFilter] = useState('all');
  const filtered = useMemo(
    () => (tripFilter === 'all' ? updates : updates.filter((u) => u.tripId === tripFilter)),
    [updates, tripFilter],
  );

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#0F766E]">Timeline</p>
          <h1 className="font-display mt-1 text-3xl font-semibold">Recent Updates</h1>
        </div>
        <select
          value={tripFilter}
          onChange={(e) => setTripFilter(e.target.value)}
          className="rounded-xl border border-[#E6E0D6] bg-white px-3.5 py-2 text-sm outline-none focus:border-[#0F766E]"
        >
          <option value="all">All trips</option>
          {trips.map((t) => (
            <option key={t.id} value={t.id}>
              {t.title}
            </option>
          ))}
        </select>
      </div>

      <div className="rounded-2xl border border-[#E6E0D6] bg-white p-5">
        {filtered.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#5C5B63]">
            <Bell className="mx-auto mb-2 h-6 w-6 text-[#C9C1B4]" />
            No updates yet for this selection.
          </div>
        ) : (
          <div className="divide-y divide-[#F1EDE6]">
            {filtered.map((upd) => {
              const actor = friends.find((f) => f.id === upd.actorId);
              const trip = trips.find((t) => t.id === upd.tripId);
              return (
                <div
                  key={upd.id}
                  onClick={() => trip && onOpenTrip(trip.id)}
                  className="flex items-center gap-3 py-3.5 transition hover:bg-[#FAF9F7] -mx-2 px-2 rounded-xl cursor-pointer"
                >
                  <Avatar friend={actor} size="md" className="ring-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-[#1A1A1F]">
                      <strong>{actor?.name ?? 'Someone'}</strong> {upd.message}
                    </p>
                    <div className="mt-1 flex items-center gap-2 text-xs text-[#7A7873]">
                      {trip && (
                        <span className="rounded bg-[#F6F4F0] px-2 py-0.5 font-medium text-[#5C5B63]">
                          {trip.title}
                        </span>
                      )}
                      <span>{formatRelativeTime(upd.timestamp, nowMs)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

/* ---------- FRIENDS DIRECTORY VIEW ---------- */

export const FriendsView: React.FC<{
  friends: Friend[];
  trips: Trip[];
  onAddFriend: (f: Friend) => void;
  onRemoveFriend: (id: string) => void;
}> = ({ friends, trips, onAddFriend, onRemoveFriend }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [location, setLocation] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddFriend({
      id: uid('fr'),
      name: name.trim(),
      initials: getInitials(name),
      email: email.trim() || `${name.trim().toLowerCase().replace(/\s+/g, '.')}@example.com`,
      location: location.trim() || 'Remote',
      color: AVATAR_COLORS[friends.length % AVATAR_COLORS.length],
    });
    setName('');
    setEmail('');
    setLocation('');
  };

  return (
    <div className="animate-fade-in space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-[#0F766E]">Your Circle</p>
        <h1 className="font-display mt-1 text-3xl font-semibold">Friends & Travel Crew</h1>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-2">
          {friends.map((f) => {
            const tripCount = trips.filter((t) => t.participants.some((p) => p.friendId === f.id)).length;
            return (
              <div key={f.id} className="flex items-start justify-between gap-3 rounded-2xl border border-[#E6E0D6] bg-white p-4">
                <div className="flex items-start gap-3 min-w-0">
                  <Avatar friend={f} size="lg" className="ring-0" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#1A1A1F]">
                      {f.name}
                      {f.isCurrentUser && (
                        <span className="ml-1.5 rounded bg-[#E4F3F1] px-1.5 py-0.5 text-[10px] font-semibold text-[#0B5A54]">
                          You
                        </span>
                      )}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-[#5C5B63]">
                      <Mail className="h-3 w-3 shrink-0" /> {f.email}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-[#5C5B63]">
                      <MapPin className="h-3 w-3 shrink-0" /> {f.location}
                    </p>
                    <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#F6F4F0] px-2 py-0.5 text-[11px] font-semibold text-[#5C5B63]">
                      <Users className="h-3 w-3" /> {tripCount} {tripCount === 1 ? 'trip' : 'trips'}
                    </p>
                  </div>
                </div>
                {!f.isCurrentUser && (
                  <button
                    type="button"
                    onClick={() => onRemoveFriend(f.id)}
                    aria-label={`Remove ${f.name}`}
                    className="rounded-lg p-1.5 text-[#9B968D] hover:bg-[#FAEAE4] hover:text-[#A33D1F] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} className="h-fit space-y-3 rounded-2xl border border-[#E6E0D6] bg-white p-5">
          <h2 className="font-display text-xl font-semibold">Add a Friend</h2>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full name"
            required
            className="w-full rounded-xl border border-[#E6E0D6] bg-[#FAF9F7] px-3 py-2 text-sm outline-none focus:border-[#0F766E] focus:bg-white"
          />
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email (optional)"
            className="w-full rounded-xl border border-[#E6E0D6] bg-[#FAF9F7] px-3 py-2 text-sm outline-none focus:border-[#0F766E] focus:bg-white"
          />
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Home city (optional)"
            className="w-full rounded-xl border border-[#E6E0D6] bg-[#FAF9F7] px-3 py-2 text-sm outline-none focus:border-[#0F766E] focus:bg-white"
          />
          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0F766E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0B5A54] cursor-pointer"
          >
            <Plus className="h-4 w-4" /> Add to Crew
          </button>
        </form>
      </div>
    </div>
  );
};

/* ---------- SETTINGS VIEW ---------- */

export const SettingsView: React.FC<{
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onResetDemo: () => void;
}> = ({ settings, onUpdateSettings, onExportJson, onImportJson, onResetDemo }) => {
  return (
    <div className="animate-fade-in max-w-2xl space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-[#0F766E]">Preferences</p>
        <h1 className="font-display mt-1 text-3xl font-semibold">Settings & Data</h1>
      </div>

      <div className="space-y-4 rounded-2xl border border-[#E6E0D6] bg-white p-6">
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5C5B63]">
            Display Name
          </label>
          <input
            type="text"
            value={settings.userName}
            onChange={(e) => onUpdateSettings({ ...settings, userName: e.target.value })}
            className="w-full rounded-xl border border-[#E6E0D6] bg-[#FAF9F7] px-3.5 py-2.5 text-sm outline-none focus:border-[#0F766E] focus:bg-white"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5C5B63]">
            Default Currency
          </label>
          <select
            value={settings.defaultCurrency}
            onChange={(e) => onUpdateSettings({ ...settings, defaultCurrency: e.target.value })}
            className="w-full rounded-xl border border-[#E6E0D6] bg-[#FAF9F7] px-3.5 py-2.5 text-sm outline-none focus:border-[#0F766E] focus:bg-white"
          >
            {CURRENCIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-3 rounded-2xl border border-[#E6E0D6] bg-white p-6">
        <h2 className="font-display text-xl font-semibold">Local Backup</h2>
        <p className="text-xs text-[#5C5B63]">
          All trips, friends, and updates are stored locally in your browser. Export a JSON snapshot anytime to back up or share.
        </p>
        <div className="flex flex-wrap gap-2.5 pt-1">
          <button
            type="button"
            onClick={onExportJson}
            className="inline-flex items-center gap-2 rounded-xl border border-[#E6E0D6] bg-white px-4 py-2 text-xs font-semibold text-[#1A1A1F] hover:border-[#0F766E] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> Export Backup
          </button>
          <label className="inline-flex items-center gap-2 rounded-xl border border-[#E6E0D6] bg-white px-4 py-2 text-xs font-semibold text-[#1A1A1F] hover:border-[#0F766E] cursor-pointer">
            <Upload className="h-3.5 w-3.5" /> Import Backup
            <input
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onImportJson(file);
                e.target.value = '';
              }}
            />
          </label>
          <button
            type="button"
            onClick={onResetDemo}
            className="inline-flex items-center gap-2 rounded-xl border border-[#E8B6A5] bg-[#FAEAE4] px-4 py-2 text-xs font-semibold text-[#A33D1F] hover:bg-[#F5D9CF] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Sample Data
          </button>
        </div>
      </div>
    </div>
  );
};
