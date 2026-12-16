export interface PublicDivision {
  id: string;
  displayLabel: string;
  skillScore: number;
  teamSize: string;
  format: string;
  price: number | null;
  priceUnit: string | null;
}

export interface PublicVenue {
  id: string;
  name: string;
  address: string;
  neighborhood: string | null;
  latitude: number;
  longitude: number;
}

export interface PublicEvent {
  id: string;
  title: string;
  description: string | null;
  organizerName: string | null;
  eventType: "tournament" | "league" | "drop_in";
  surface: "indoor" | "beach" | "grass";
  registrationStatus: "upcoming" | "open" | "waitlist" | "sold_out";
  registrationUrl: string | null;
  startDate: string;
  endDate: string;
  startTime: string | null;
  endTime: string | null;
  dayOfWeek: string | null;
  venue: PublicVenue;
  divisions: PublicDivision[];
}
