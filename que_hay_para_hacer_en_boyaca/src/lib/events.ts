export type ActivityKind = "Misa" | "Ruta navideña" | "Música" | "Celebración" | "Pirotecnia";
export type EventActivity = {
  day: string;
  time: string;
  title: string;
  kind: ActivityKind;
  place: string;
};
export type FoodItem = { name: string; price: number };
export type EventMedia = { type: "image" | "video"; src: string; alt?: string };
export type TownEvent = {
  id: string;
  town: string;
  title: string;
  start: string;
  end: string;
  image: string;
  media: EventMedia[];
  description: string;
  honor: string;
  artists: string[];
  activities: EventActivity[];
  food: FoodItem[];
  suppliedDates?: boolean;
};

export function colombiaToday(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Bogota",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function upcomingEvents(events: TownEvent[], today: string, month = "all", town = "all") {
  return events
    .filter(
      (event) =>
        event.end >= today &&
        (town === "all" || event.town === town) &&
        (month === "all" || (event.start.slice(0, 7) <= month && event.end.slice(0, 7) >= month)),
    )
    .sort((a, b) => a.start.localeCompare(b.start));
}

export const dateLabel = (date: string) =>
  new Intl.DateTimeFormat("es-CO", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T12:00:00Z`));

export const cop = (price: number) =>
  `${new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(price)} COP`;
