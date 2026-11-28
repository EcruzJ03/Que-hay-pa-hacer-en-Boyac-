import { useEffect, useState } from "react";

export type Profile = {
  name: string;
  city: string;
  bio: string;
  photo: string;
};

export type Review = {
  id: string;
  userId: string;
  author: string;
  target: string;
  stars: number;
  text: string;
  created: string;
};

export type Ticket = {
  id: string;
  userId: string;
  author: string;
  email: string;
  type: string;
  subject: string;
  text: string;
  created: string;
  status: "Recibida" | "En revisión" | "Respondida";
  reply: string;
};

export const COMMUNITY_REVIEWS = "boyaca:ui:reviews";
export const COMMUNITY_TICKETS = "boyaca:ui:pqrsd";

export const profileKey = (id: string) => `boyaca:ui:profile:${id}`;

export function validReview(stars: number, text: string) {
  return (
    Number.isInteger(stars) &&
    stars >= 1 &&
    stars <= 5 &&
    text.trim().length > 0 &&
    text.trim().length <= 300
  );
}

export function readLocal<T>(key: string, fallback: T): T {
  try {
    return (JSON.parse(localStorage.getItem(key) ?? "null") as T) ?? fallback;
  } catch {
    return fallback;
  }
}

export function writeLocal<T>(key: string, value: T) {
  localStorage.setItem(key, JSON.stringify(value));
  window.dispatchEvent(new Event("boyaca:ui-update"));
}

export function useLocalData<T>(key: string, fallback: T) {
  const [value, setValue] = useState<T>(fallback);

  useEffect(() => {
    const update = () => setValue(readLocal(key, fallback));
    update();
    window.addEventListener("storage", update);
    window.addEventListener("boyaca:ui-update", update);
    return () => {
      window.removeEventListener("storage", update);
      window.removeEventListener("boyaca:ui-update", update);
    };
  }, [key]);

  const save = (next: T) => {
    writeLocal(key, next);
    setValue(next);
  };

  return [value, save] as const;
}
