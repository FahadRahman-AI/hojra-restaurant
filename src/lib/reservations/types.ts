export const STATUSES = ["confirmed", "seated", "completed", "no_show", "cancelled"] as const;
export type ReservationStatus = (typeof STATUSES)[number];

export const STATUS_LABEL: Record<ReservationStatus, string> = {
  confirmed: "Confirmed",
  seated: "Seated",
  completed: "Completed",
  no_show: "No-show",
  cancelled: "Cancelled",
};

export interface Reservation {
  id: string;
  reference: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  covers: number;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string;
  occasion: string | null;
  dietary: string | null;
  notes: string | null;
  status: ReservationStatus;
  source: "website" | "staff";
  staffNote: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BookingInput {
  date: string;
  time: string;
  covers: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  occasion?: string;
  dietary?: string;
  notes?: string;
  staffNote?: string;
}

export interface SlotAvailability {
  time: string;
  remaining: number;
  available: boolean;
}

export interface Availability {
  date: string;
  open: boolean;
  /** why the date can't be booked online, when it can't */
  reason?: string;
  maxParty: number;
  slots: SlotAvailability[];
}
