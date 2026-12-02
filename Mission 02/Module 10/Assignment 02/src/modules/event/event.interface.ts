export interface TEventCreate {
  title: string;
  description: string;
  category: string;
  date: string;
  location: string;
  total_seats: number;
  price: number;
  organizer_id: number;
}

export type TEventUpdate = Partial<
  Pick<
    TEventCreate,
    "title" | "description" | "category" | "date" | "location" | "total_seats" | "price"
  >
>;
