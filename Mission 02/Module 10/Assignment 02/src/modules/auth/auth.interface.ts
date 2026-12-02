export interface TSignup {
  name: string;
  email: string;
  password: string;
  role?: "attendee" | "organizer";
}

export interface Tauth {
  email: string;
  password: string;
}
