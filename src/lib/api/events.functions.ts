import { createServerFn } from "@tanstack/react-start";
import { getPublicEvents } from "@/lib/services/events.server";

export const getEvents = createServerFn({ method: "GET" }).handler(() => getPublicEvents());
