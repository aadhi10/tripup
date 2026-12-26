import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Compass,
  LayoutDashboard,
  Luggage,
  Plus,
  Settings,
  Users,
} from 'lucide-react';
import type { AppSettings, AppState, Friend, NavSection, Trip, UpdateKind } from './types';
import { createSeedState } from './seedData';
import { getLocalDateStr, getTripDurationDays, isTripPast, uid } from './utils';
import { DashboardView } from './components/DashboardView';
import { TripDetailView } from './components/TripDetailView';
import { ActivityView, FriendsView, SettingsView, TripsDirectoryView } from './components/SecondaryViews';
import { QuickCreateModal } from './components/QuickCreateModal';
import { Avatar } from './components/Avatar';

const STORAGE_KEY = 'roamly_trip_manager_v1';

function loadInitialState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppState;
      if (parsed && Array.isArray(parsed.trips) && Array.isArray(parsed.friends)) {
        return parsed;
      }
    }
  } catch {
    // fallback to seed
  }
  return createSeedState();
}

export function App() {
  const [state, setState] = useState<AppState>(loadInitialState);
  const [nav, setNav] = useState<NavSection>('dashboard');
  const [selectedTripId, setSelectedTripId] = useState<string | null>(null);
  const [quickCreateOpen, setQuickCreateOpen] = useState(false);
  const [quickPrefill, setQuickPrefill] = useState<{ title?: string; destination?: string; startDate?: string } | undefined>();
  const [toast, setToast] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  // Live 1-second tick for countdowns
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 2800);
  };

  const currentUser = useMemo(
    () => state.friends.find((f) => f.isCurrentUser) ?? state.friends[0],
    [state.friends],
  );
  const currentUserId = currentUser?.id ?? 'fr_maya';

  const selectedTrip = useMemo(
    () => (selectedTripId ? state.trips.find((t) => t.id === selectedTripId) ?? null : null),
    [state.trips, selectedTripId],
  );

  const upcomingCount = useMemo(
    () => state.trips.filter((t) => !isTripPast(t)).length,
    [state.trips],
  );

  const handleOpenQuickCreate = (prefill?: { title?: string; destination?: string; startDate?: string }) => {
    setQuickPrefill(prefill);
    setQuickCreateOpen(true);
  };

  const handleCreateTrip = (
    payload: Omit<Trip, 'id' | 'createdAt' | 'itinerary' | 'expenses' | 'checklist' | 'notes'>,
  ) => {
    const newTrip: Trip = {
      ...payload,
      id: uid('trip'),
      createdAt: new Date().toISOString(),
      itinerary: [],
      expenses: [],
      checklist: [
        { id: uid('ck'), title: 'Confirm dates with the crew', category: 'group', done: false },
        { id: uid('ck'), title: 'Shortlist accommodation options', category: 'booking', done: false, assigneeId: currentUserId },
      ],
      notes: [],
    };
    const update = {
      id: uid('up'),
      tripId: newTrip.id,
      actorId: currentUserId,
      kind: 'trip' as UpdateKind,
      message: `created "${newTrip.title}" (${newTrip.destination})`,
      timestamp: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      trips: [newTrip, ...prev.trips],
      updates: [update, ...prev.updates],
    }));
    setSelectedTripId(newTrip.id);
    setNav('dashboard');
    showToast(`Created "${newTrip.title}"`);
  };

  const handleUpdateTrip = (updated: Trip, log?: { kind: UpdateKind; message: string }) => {
    setState((prev) => ({
      ...prev,
      trips: prev.trips.map((t) => (t.id === updated.id ? updated : t)),
      updates: log
        ? [
            {
              id: uid('up'),
              tripId: updated.id,
              actorId: currentUserId,
              kind: log.kind,
              message: log.message,
              timestamp: new Date().toISOString(),
            },
            ...prev.updates,
          ]
        : prev.updates,
    }));
  };

  const handleDeleteTrip = (tripId: string) => {
    const target = state.trips.find((t) => t.id === tripId);
    setState((prev) => ({
      ...prev,
      trips: prev.trips.filter((t) => t.id !== tripId),
      updates: prev.updates.filter((u) => u.tripId !== tripId),
    }));
    setSelectedTripId(null);
    showToast(target ? `Deleted "${target.title}"` : 'Trip deleted');
  };

  const handleDuplicateTrip = (trip: Trip) => {
    const dur = getTripDurationDays(trip.startDate, trip.endDate);
    const cloned: Trip = {
      ...trip,
      id: uid('trip'),
      title: `${trip.title} (Take 2)`,
      startDate: getLocalDateStr(45),
      endDate: getLocalDateStr(45 + dur - 1),
      status: 'planning',
      createdAt: new Date().toISOString(),
      expenses: [],
      checklist: trip.checklist.map((c) => ({ ...c, id: uid('ck'), done: false })),
      itinerary: trip.itinerary.map((i) => ({ ...i, id: uid('it') })),
      notes: trip.notes.map((n) => ({ ...n, id: uid('nt') })),
      memoryHighlight: undefined,
      rating: undefined,
    };
    setState((prev) => ({
      ...prev,
      trips: [cloned, ...prev.trips],
      updates: [
        {
          id: uid('up'),
          tripId: cloned.id,
          actorId: currentUserId,
          kind: 'trip',
          message: `duplicated "${trip.title}" to start planning again`,
          timestamp: new Date().toISOString(),
        },
        ...prev.updates,
      ],
    }));
    setSelectedTripId(cloned.id);
    showToast(`Created "${cloned.title}"`);
  };

  const handleAddFriend = (friend: Friend) => {
    setState((prev) => ({ ...prev, friends: [...prev.friends, friend] }));
    showToast(`Added ${friend.name} to your crew`);
  };

  const handleRemoveFriend = (id: string) => {
    setState((prev) => ({
      ...prev,
      friends: prev.friends.filter((f) => f.id !== id),
      trips: prev.trips.map((t) => ({
        ...t,
        participants: t.participants.filter((p) => p.friendId !== id),
      })),
    }));
    showToast('Friend removed from crew');
  };

  const handleUpdateSettings = (settings: AppSettings) => {
    setState((prev) => ({
      ...prev,
      settings,
      friends: prev.friends.map((f) =>
        f.isCurrentUser ? { ...f, name: settings.userName || f.name } : f,
      ),
    }));
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `roamly-trips-${getLocalDateStr(0)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Backup exported');
  };

  const handleImportJson = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as AppState;
        if (parsed && Array.isArray(parsed.trips) && Array.isArray(parsed.friends)) {
          setState(parsed);
          setSelectedTripId(null);
          showToast('Backup restored');
        } else {
          showToast('Invalid backup file');
        }
      } catch {
        showToast('Could not read JSON file');
      }
    };
    reader.readAsText(file);
  };

  const handleResetDemo = () => {
    const seed = createSeedState();
    setState(seed);
    setSelectedTripId(null);
    setNav('dashboard');
    showToast('Sample trips restored');
  };

  const navItems: Array<{ id: NavSection; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'trips', label: 'All Trips', icon: <Luggage className="h-4 w-4" />, badge: upcomingCount },
    { id: 'activity', label: 'Updates', icon: <Activity className="h-4 w-4" /> },
    { id: 'friends', label: 'Friends', icon: <Users className="h-4 w-4" />, badge: state.friends.length },
    { id: 'settings', label: 'Settings', icon: <Settings className="h-4 w-4" /> },
  ];

  const handleNavigate = (section: NavSection) => {
    setNav(section);
    setSelectedTripId(null);
  };

  return (
    <div className="min-h-screen bg-[#F6F4F0] text-[#1A1A1F]">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-[#E6E0D6] bg-white px-4 py-5 lg:flex">
        <button
          type="button"
          onClick={() => handleNavigate('dashboard')}
          className="flex items-center gap-2.5 px-2 text-left cursor-pointer"
        >
          <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F766E] text-white shadow-sm">
            <Compass className="h-5 w-5" />
          </div>
          <div>
            <span className="font-display block text-xl font-semibold leading-none tracking-tight">
              Roamly
            </span>
            <span className="text-[11px] font-medium text-[#7A7873]">Trip Manager</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => handleOpenQuickCreate()}
          className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0B5A54] cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Quick Create Trip
        </button>

        <nav className="mt-6 flex-1 space-y-1">
          {navItems.map((item) => {
            const active = nav === item.id && !selectedTripId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition cursor-pointer ${
                  active
                    ? 'bg-[#E4F3F1] text-[#0B5A54]'
                    : 'text-[#5C5B63] hover:bg-[#F6F4F0] hover:text-[#1A1A1F]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  {item.icon}
                  {item.label}
                </span>
                {typeof item.badge === 'number' && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      active ? 'bg-white text-[#0B5A54]' : 'bg-[#F6F4F0] text-[#5C5B63]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {currentUser && (
          <div className="mt-auto flex items-center gap-3 rounded-2xl border border-[#EFEBE4] bg-[#FAF9F7] p-3">
            <Avatar friend={currentUser} size="md" className="ring-0" />
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-[#1A1A1F]">{currentUser.name}</p>
              <p className="truncate text-[11px] text-[#7A7873]">{state.trips.length} trips managed</p>
            </div>
          </div>
        )}
      </aside>

      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#E6E0D6] bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
        <button
          type="button"
          onClick={() => handleNavigate('dashboard')}
          className="flex items-center gap-2 cursor-pointer"
        >
          <div className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#0F766E] text-white">
            <Compass className="h-4 w-4" />
          </div>
          <span className="font-display text-lg font-semibold">Roamly</span>
        </button>

        <button
          type="button"
          onClick={() => handleOpenQuickCreate()}
          className="inline-flex items-center gap-1 rounded-xl bg-[#0F766E] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" /> New Trip
        </button>
      </header>

      {/* Main Content */}
      <main className="px-4 pb-24 pt-6 sm:px-6 lg:ml-64 lg:px-10 lg:pb-12 lg:pt-8">
        <div className="mx-auto max-w-6xl">
          {selectedTrip ? (
            <TripDetailView
              trip={selectedTrip}
              friends={state.friends}
              updates={state.updates}
              currentUserId={currentUserId}
              nowMs={nowMs}
              onBack={() => setSelectedTripId(null)}
              onUpdateTrip={handleUpdateTrip}
              onDeleteTrip={handleDeleteTrip}
              onDuplicateTrip={handleDuplicateTrip}
            />
          ) : nav === 'dashboard' ? (
            <DashboardView
              trips={state.trips}
              friends={state.friends}
              updates={state.updates}
              userName={state.settings.userName}
              defaultCurrency={state.settings.defaultCurrency}
              nowMs={nowMs}
              onOpenTrip={(id) => setSelectedTripId(id)}
              onOpenQuickCreate={handleOpenQuickCreate}
              onDuplicateTrip={handleDuplicateTrip}
              onNavigateActivity={() => setNav('activity')}
              onNavigateTrips={() => setNav('trips')}
            />
          ) : nav === 'trips' ? (
            <TripsDirectoryView
              trips={state.trips}
              friends={state.friends}
              nowMs={nowMs}
              onOpenTrip={(id) => setSelectedTripId(id)}
              onOpenQuickCreate={() => handleOpenQuickCreate()}
              onDuplicateTrip={handleDuplicateTrip}
            />
          ) : nav === 'activity' ? (
            <ActivityView
              updates={state.updates}
              trips={state.trips}
              friends={state.friends}
              nowMs={nowMs}
              onOpenTrip={(id) => setSelectedTripId(id)}
            />
          ) : nav === 'friends' ? (
            <FriendsView
              friends={state.friends}
              trips={state.trips}
              onAddFriend={handleAddFriend}
              onRemoveFriend={handleRemoveFriend}
            />
          ) : (
            <SettingsView
              settings={state.settings}
              onUpdateSettings={handleUpdateSettings}
              onExportJson={handleExportJson}
              onImportJson={handleImportJson}
              onResetDemo={handleResetDemo}
            />
          )}
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-[#E6E0D6] bg-white/95 px-2 py-2 backdrop-blur lg:hidden">
        {navItems.map((item) => {
          const active = nav === item.id && !selectedTripId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigate(item.id)}
              className={`flex flex-col items-center gap-0.5 rounded-lg px-2.5 py-1 text-[10px] font-semibold cursor-pointer ${
                active ? 'text-[#0F766E]' : 'text-[#5C5B63]'
              }`}
            >
              {item.icon}
              <span>{item.label === 'All Trips' ? 'Trips' : item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Quick Create Modal */}
      <QuickCreateModal
        isOpen={quickCreateOpen}
        onClose={() => setQuickCreateOpen(false)}
        friends={state.friends}
        defaultCurrency={state.settings.defaultCurrency}
        initialValues={quickPrefill}
        onCreate={handleCreateTrip}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#1A1A1F] px-4 py-2 text-xs font-semibold text-white shadow-lg lg:bottom-6">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
