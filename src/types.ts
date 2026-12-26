export type CoverTheme =
  | 'kyoto'
  | 'amalfi'
  | 'banff'
  | 'lisbon'
  | 'iceland'
  | 'bali'
  | 'patagonia'
  | 'desert';

export type TripStatus = 'planning' | 'booked' | 'ongoing' | 'past';

export type RsvpStatus = 'confirmed' | 'pending' | 'maybe' | 'declined';

export type ItineraryCategory = 'flight' | 'stay' | 'food' | 'activity' | 'transport' | 'note';

export type ExpenseCategory = 'stay' | 'transport' | 'food' | 'activities' | 'gear' | 'other';

export type ChecklistCategory = 'booking' | 'packing' | 'docs' | 'group';

export type UpdateKind = 'trip' | 'itinerary' | 'expense' | 'checklist' | 'friend' | 'note';

export interface Friend {
  id: string;
  name: string;
  initials: string;
  email: string;
  phone?: string;
  location: string;
  color: string;
  isCurrentUser?: boolean;
}

export interface TripParticipant {
  friendId: string;
  rsvp: RsvpStatus;
  role: 'organizer' | 'member';
}

export interface ItineraryItem {
  id: string;
  dayIndex: number; // 0-based index from startDate
  time: string; // HH:mm
  title: string;
  location: string;
  category: ItineraryCategory;
  cost: number;
  notes?: string;
  addedBy: string;
}

export interface ExpenseItem {
  id: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  paidBy: string; // friendId
  splitAmong: string[]; // friendIds
  date: string; // YYYY-MM-DD
  settled?: boolean;
  notes?: string;
}

export interface ChecklistItem {
  id: string;
  title: string;
  category: ChecklistCategory;
  done: boolean;
  assigneeId?: string;
}

export interface TripNote {
  id: string;
  title: string;
  content: string;
  url?: string;
  updatedAt: string;
  authorId: string;
}

export interface TripUpdate {
  id: string;
  tripId: string;
  actorId: string;
  kind: UpdateKind;
  message: string;
  timestamp: string; // ISO string
}

export interface Trip {
  id: string;
  title: string;
  destination: string;
  country: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  status: TripStatus;
  coverTheme: CoverTheme;
  customCoverUrl?: string;
  tagline: string;
  budget: number;
  currency: string;
  participants: TripParticipant[];
  itinerary: ItineraryItem[];
  expenses: ExpenseItem[];
  checklist: ChecklistItem[];
  notes: TripNote[];
  memoryHighlight?: string;
  rating?: number;
  createdAt: string;
}

export interface AppSettings {
  defaultCurrency: string;
  userName: string;
}

export interface AppState {
  trips: Trip[];
  friends: Friend[];
  updates: TripUpdate[];
  settings: AppSettings;
}

export type NavSection = 'dashboard' | 'trips' | 'activity' | 'friends' | 'settings';
