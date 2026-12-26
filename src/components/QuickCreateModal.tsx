import React, { useEffect, useState } from 'react';
import { Calendar, Check, DollarSign, MapPin, Sparkles, Users, X } from 'lucide-react';
import type { CoverTheme, Friend, Trip } from '../types';
import { COVER_THEMES, CURRENCIES, getLocalDateStr } from '../utils';
import { CoverArt } from './CoverArt';
import { Avatar } from './Avatar';

interface QuickCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  friends: Friend[];
  defaultCurrency: string;
  initialValues?: Partial<{
    title: string;
    destination: string;
    startDate: string;
    endDate: string;
  }>;
  onCreate: (payload: Omit<Trip, 'id' | 'createdAt' | 'itinerary' | 'expenses' | 'checklist' | 'notes'>) => void;
}

export const QuickCreateModal: React.FC<QuickCreateModalProps> = ({
  isOpen,
  onClose,
  friends,
  defaultCurrency,
  initialValues,
  onCreate,
}) => {
  const [title, setTitle] = useState('');
  const [destination, setDestination] = useState('');
  const [country, setCountry] = useState('');
  const [startDate, setStartDate] = useState(getLocalDateStr(30));
  const [endDate, setEndDate] = useState(getLocalDateStr(35));
  const [budget, setBudget] = useState('3000');
  const [currency, setCurrency] = useState(defaultCurrency);
  const [coverTheme, setCoverTheme] = useState<CoverTheme>('amalfi');
  const [tagline, setTagline] = useState('');
  const [selectedFriends, setSelectedFriends] = useState<string[]>(() => {
    const me = friends.find((f) => f.isCurrentUser);
    return me ? [me.id] : [];
  });
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setTitle(initialValues?.title ?? '');
      setDestination(initialValues?.destination ?? '');
      setCountry('');
      setStartDate(initialValues?.startDate ?? getLocalDateStr(30));
      setEndDate(initialValues?.endDate ?? getLocalDateStr(35));
      setBudget('3000');
      setCurrency(defaultCurrency);
      setCoverTheme('amalfi');
      setTagline('');
      setError('');
      const me = friends.find((f) => f.isCurrentUser);
      setSelectedFriends(me ? [me.id] : []);
    }
  }, [isOpen, initialValues, defaultCurrency, friends]);

  if (!isOpen) return null;

  const toggleFriend = (id: string) => {
    const me = friends.find((f) => f.isCurrentUser);
    if (me && id === me.id) return; // keep organizer selected
    setSelectedFriends((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Give your trip a name.');
      return;
    }
    if (!destination.trim()) {
      setError('Add a destination so everyone knows where you are headed.');
      return;
    }
    if (endDate < startDate) {
      setError('End date must be on or after the start date.');
      return;
    }
    const me = friends.find((f) => f.isCurrentUser);
    const participants = selectedFriends.map((fid) => ({
      friendId: fid,
      rsvp: (me && fid === me.id ? 'confirmed' : 'pending') as 'confirmed' | 'pending',
      role: (me && fid === me.id ? 'organizer' : 'member') as 'organizer' | 'member',
    }));

    onCreate({
      title: title.trim(),
      destination: destination.trim(),
      country: country.trim() || 'Adventure',
      startDate,
      endDate,
      status: 'planning',
      coverTheme,
      tagline: tagline.trim() || 'Good company, great views, and zero spreadsheets.',
      budget: Math.max(0, Number(budget) || 0),
      currency,
      participants,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A1A1F]/45 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-modal-in relative flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-[#E6E0D6] bg-white shadow-2xl">
        {/* Live Preview Header */}
        <CoverArt theme={coverTheme} className="h-32 shrink-0">
          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/85 text-[#1A1A1F] backdrop-blur hover:bg-white transition cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
          <div className="absolute bottom-4 left-6 right-6 text-white">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-medium backdrop-blur">
              <Sparkles className="h-3 w-3" /> Quick trip creation
            </div>
            <h2 className="font-display mt-1 truncate text-2xl font-semibold tracking-tight">
              {title.trim() || 'Plan a new getaway'}
            </h2>
          </div>
        </CoverArt>

        <form onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto p-6">
          {error && (
            <div className="rounded-xl border border-[#E8B6A5] bg-[#FAEAE4] px-3.5 py-2.5 text-sm font-medium text-[#A33D1F]">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5C5B63]">
              Trip Name
            </label>
            <input
              type="text"
              autoFocus
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setError('');
              }}
              placeholder="e.g. Summer Road Trip, Tokyo Food Run"
              className="w-full rounded-xl border border-[#E6E0D6] bg-[#FAF9F7] px-3.5 py-2.5 text-sm outline-none transition focus:border-[#0F766E] focus:bg-white focus:ring-2 focus:ring-[#0F766E]/15"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#5C5B63]">
                <MapPin className="h-3.5 w-3.5" /> Destination
              </label>
              <input
                type="text"
                value={destination}
                onChange={(e) => {
                  setDestination(e.target.value);
                  setError('');
                }}
                placeholder="City or region"
                className="w-full rounded-xl border border-[#E6E0D6] bg-[#FAF9F7] px-3.5 py-2.5 text-sm outline-none transition focus:border-[#0F766E] focus:bg-white focus:ring-2 focus:ring-[#0F766E]/15"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5C5B63]">
                Country
              </label>
              <input
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="e.g. Spain, Japan"
                className="w-full rounded-xl border border-[#E6E0D6] bg-[#FAF9F7] px-3.5 py-2.5 text-sm outline-none transition focus:border-[#0F766E] focus:bg-white focus:ring-2 focus:ring-[#0F766E]/15"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#5C5B63]">
                <Calendar className="h-3.5 w-3.5" /> Start Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  const val = e.target.value;
                  setStartDate(val);
                  if (endDate < val) setEndDate(val);
                }}
                className="w-full rounded-xl border border-[#E6E0D6] bg-[#FAF9F7] px-3.5 py-2.5 text-sm outline-none transition focus:border-[#0F766E] focus:bg-white focus:ring-2 focus:ring-[#0F766E]/15"
              />
            </div>
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#5C5B63]">
                <Calendar className="h-3.5 w-3.5" /> End Date
              </label>
              <input
                type="date"
                value={endDate}
                min={startDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-xl border border-[#E6E0D6] bg-[#FAF9F7] px-3.5 py-2.5 text-sm outline-none transition focus:border-[#0F766E] focus:bg-white focus:ring-2 focus:ring-[#0F766E]/15"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#5C5B63]">
                <DollarSign className="h-3.5 w-3.5" /> Group Budget Target
              </label>
              <input
                type="number"
                min="0"
                step="50"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                className="w-full rounded-xl border border-[#E6E0D6] bg-[#FAF9F7] px-3.5 py-2.5 text-sm outline-none transition focus:border-[#0F766E] focus:bg-white focus:ring-2 focus:ring-[#0F766E]/15"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5C5B63]">
                Currency
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full rounded-xl border border-[#E6E0D6] bg-[#FAF9F7] px-3 py-2.5 text-sm outline-none transition focus:border-[#0F766E] focus:bg-white focus:ring-2 focus:ring-[#0F766E]/15"
              >
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#5C5B63]">
              <Users className="h-3.5 w-3.5" /> Invite Friends
            </label>
            <div className="flex flex-wrap gap-2">
              {friends.map((friend) => {
                const selected = selectedFriends.includes(friend.id);
                return (
                  <button
                    key={friend.id}
                    type="button"
                    onClick={() => toggleFriend(friend.id)}
                    className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                      selected
                        ? 'border-[#0F766E] bg-[#E4F3F1] text-[#0B5A54]'
                        : 'border-[#E6E0D6] bg-white text-[#5C5B63] hover:border-[#C9C1B4]'
                    }`}
                  >
                    <Avatar friend={friend} size="xs" className="ring-0" />
                    <span>{friend.name.split(' ')[0]}</span>
                    {selected && <Check className="h-3.5 w-3.5" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5C5B63]">
              Cover Vibe
            </label>
            <div className="grid grid-cols-4 gap-2">
              {COVER_THEMES.map((item) => {
                const active = coverTheme === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCoverTheme(item.id)}
                    className={`group overflow-hidden rounded-xl border-2 text-left transition cursor-pointer ${
                      active ? 'border-[#0F766E] ring-2 ring-[#0F766E]/20' : 'border-transparent hover:border-[#D6CFC3]'
                    }`}
                  >
                    <CoverArt theme={item.id} className="h-10 w-full" />
                    <div className="bg-[#FAF9F7] px-2 py-1 text-[11px] font-medium text-[#3D3C42]">
                      {item.label}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5C5B63]">
              Short Note (Optional)
            </label>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder="What's the vibe of this trip?"
              className="w-full rounded-xl border border-[#E6E0D6] bg-[#FAF9F7] px-3.5 py-2.5 text-sm outline-none transition focus:border-[#0F766E] focus:bg-white focus:ring-2 focus:ring-[#0F766E]/15"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2.5 text-sm font-medium text-[#5C5B63] transition hover:bg-[#F1EDE6] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-[#0F766E] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0B5A54] cursor-pointer"
            >
              <Sparkles className="h-4 w-4" />
              Create Trip
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
