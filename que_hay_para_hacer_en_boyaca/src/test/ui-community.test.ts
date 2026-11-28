import { beforeEach, describe, expect, it } from "vitest";
import { DEMO_ACCOUNT_KEY, demoUser, readDemoUser } from "@/lib/ui-account";
import { validReview, readLocal, writeLocal, COMMUNITY_TICKETS, type Ticket } from "@/lib/ui-community";

beforeEach(() => localStorage.clear());
describe("local UI account and reviews", () => {
  it("retains the signed-in demo user after reload", () => {
    localStorage.setItem(DEMO_ACCOUNT_KEY, JSON.stringify(demoUser("Viajero@example.com", "Viajero")));
    expect(readDemoUser()?.id).toBe("demo:viajero@example.com");
  });
  it("accepts ratings from 1 to 5 with a short written review", () => {
    expect(validReview(1, "Buena ruta")).toBe(true);
    expect(validReview(5, "Excelente servicio")).toBe(true);
    expect(validReview(0, "Buena ruta")).toBe(false);
    expect(validReview(6, "Buena ruta")).toBe(false);
    expect(validReview(4, " ")).toBe(false);
  });
  it("reads a user PQRSD and administrator response from shared local storage", () => {
    const ticket: Ticket = { id: "ticket-1", userId: "demo:user", author: "Viajero", email: "viajero@example.com", type: "Petición", subject: "Mi ruta", text: "Necesito orientación", created: "2026-11-07", status: "Recibida", reply: "" };
    writeLocal(COMMUNITY_TICKETS, [ticket]);
    const inbox = readLocal<Ticket[]>(COMMUNITY_TICKETS, []);
    expect(inbox[0]?.subject).toBe("Mi ruta");
    writeLocal(COMMUNITY_TICKETS, inbox.map((t) => ({ ...t, status: "Respondida", reply: "Ruta revisada" })));
    expect(readLocal<Ticket[]>(COMMUNITY_TICKETS, [])[0]?.reply).toBe("Ruta revisada");
  });
});
