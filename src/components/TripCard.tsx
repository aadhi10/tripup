import React from 'react';
import { Calendar, CheckCircle2, Clock, Copy, MapPin, Star } from 'lucide-react';
import type { Friend, Trip } from '../types';
import {
  formatCurrency,
  formatDateRange,
  getCountdownParts,
  getTripDurationDays,
  getTripReadiness,
  getTripSpent,
} from '../utils';
import { CoverArt } from './CoverArt';
import { AvatarStack } from './Avatar';

interface TripCardProps {
  trip: Trip;
  friends: Friend[];
  nowMs: number;
  variant?: 'upcoming' | 'past';
  onOpen: (tripId: string) => void;
  onDuplicate?: (trip: Trip) => void;
}

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
  booked: { label: 'Booked', className: 'bg-[#E4F3F1] text-[#0B5A54]' },
  planning: { label: 'Planning', className: 'bg-[#FEF3C7] text-[#92400E]' },
  ongoing: { label: 'Live now', className: 'bg-[#FAEAE4] text-[#B84522]' },
  past: { label: 'Completed', className: 'bg-white/90 text-[#4A4950]' },
};

export const TripCard: React.FC<TripCardProps> = ({
  trip,
  friends,
  nowMs,
  variant = 'upcoming',
  onOpen,
  onDuplicate,
}) => {
  const tripFriends = trip.participants
    .map((p) => friends.find((f) => f.id === p.friendId))
    .filter((f): f is Friend => Boolean(f));

  const duration = getTripDurationDays(trip.startDate, trip.endDate);
  const spent = getTripSpent(trip);
  const readiness = getTripReadiness(trip);
  const countdown = getCountdownParts(trip.startDate, nowMs);
  const badge = STATUS_BADGE[variant === 'past' ? 'past' : trip.status] ?? STATUS_BADGE.planning;
  const budgetPct = trip.budget > 0 ? Math.min(100, Math.round((spent / trip.budget) * 100)) : 0;

  return (
    <article
      onClick={() => onOpen(trip.id)}
      className="group flex flex-col overflow-hidden rounded-2xl border border-[#E6E0D6] bg-white shadow-[0_1px_2px_rgba(26,26,31,0.04)] transition duration-200 hover:-translate-y-0.5 hover:border-[#CFC7B9] hover:shadow-[0_12px_28px_-12px_rgba(26,26,31,0.14)] cursor-pointer"
    >
      <CoverArt
        theme={trip.coverTheme}
        customUrl={trip.customCoverUrl}
        className={`h-40 w-full ${variant === 'past' ? 'saturate-[0.82]' : ''}`}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/15 to-transparent" />

        <div className="absolute left-3.5 right-3.5 top-3.5 flex items-center justify-between gap-2">
          <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold backdrop-blur ${badge.className}`}>
            {badge.label}
          </span>

          {variant === 'upcoming' ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#1A1A1F]/65 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
              <Clock className="h-3 w-3 text-[#F6C89E]" />
              {countdown.isPast ? 'In progress' : `${countdown.days}d away`}
            </span>
          ) : (
            trip.rating ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#1A1A1F]/65 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
                <Star className="h-3 w-3 fill-[#F5C563] text-[#F5C563]" />
                {trip.rating}.0
              </span>
            ) : null
          )}
        </div>

        <div className="absolute bottom-3 left-3.5 right-3.5 text-white">
          <h3 className="font-display truncate text-xl font-semibold tracking-tight drop-shadow-sm">
            {trip.title}
          </h3>
          <p className="mt-0.5 flex items-center gap-1 text-xs text-white/90">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">
              {trip.destination}, {trip.country}
            </span>
          </p>
        </div>
      </CoverArt>

      <div className="flex flex-1 flex-col gap-3.5 p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-[#5C5B63]">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Calendar className="h-3.5 w-3.5 text-[#0F766E]" />
            {formatDateRange(trip.startDate, trip.endDate)}
          </span>
          <span className="rounded-md bg-[#F6F4F0] px-2 py-0.5 font-medium text-[#4A4950]">
            {duration} {duration === 1 ? 'day' : 'days'}
          </span>
        </div>

        {variant === 'upcoming' ? (
          <div className="space-y-2.5">
            <div>
              <div className="mb-1 flex items-center justify-between text-[11px]">
                <span className="inline-flex items-center gap-1 font-medium text-[#5C5B63]">
                  <CheckCircle2 className="h-3 w-3 text-[#0F766E]" />
                  Prep checklist
                </span>
                <span className="font-semibold text-[#1A1A1F]">
                  {readiness.done}/{readiness.total} ({readiness.pct}%)
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-[#EFEBE4]">
                <div
                  className="h-full rounded-full bg-[#0F766E] transition-all duration-300"
                  style={{ width: `${readiness.pct}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-[#5C5B63]">
              <span>
                Budget:{' '}
                <strong className="font-semibold text-[#1A1A1F]">
                  {formatCurrency(spent, trip.currency)}
                </strong>{' '}
                / {formatCurrency(trip.budget, trip.currency)}
              </span>
              <span className="font-medium text-[#0F766E]">{budgetPct}%</span>
            </div>
          </div>
        ) : (
          <p className="line-clamp-2 flex-1 text-xs leading-relaxed text-[#5C5B63]">
            {trip.memoryHighlight || trip.tagline}
          </p>
        )}

        <div className="mt-auto flex items-center justify-between border-t border-[#F1EDE6] pt-3">
          <div className="flex items-center gap-2">
            <AvatarStack friends={tripFriends} max={4} size="xs" />
            <span className="text-[11px] font-medium text-[#5C5B63]">
              {tripFriends.length} {tripFriends.length === 1 ? 'traveler' : 'travelers'}
            </span>
          </div>

          {variant === 'past' && onDuplicate ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDuplicate(trip);
              }}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-[#0F766E] transition hover:bg-[#E4F3F1] cursor-pointer"
            >
              <Copy className="h-3 w-3" />
              Plan again
            </button>
          ) : variant === 'past' ? (
            <span className="text-[11px] font-semibold text-[#1A1A1F]">
              {formatCurrency(spent, trip.currency)} spent
            </span>
          ) : (
            <span className="text-[11px] font-semibold text-[#0F766E] group-hover:translate-x-0.5 transition">
              Open →
            </span>
          )}
        </div>
      </div>
    </article>
  );
};
