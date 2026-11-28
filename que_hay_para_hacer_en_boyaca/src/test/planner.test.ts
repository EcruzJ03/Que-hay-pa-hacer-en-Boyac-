import { describe, expect, it } from "vitest";
import { buildPlan, destinosPorDia, manualPlan, planARuta } from "@/lib/planner";

describe("límite de destinos por día", () => {
  it("en bus siempre da 1 destino por día", () => {
    expect(destinosPorDia("bus", 3)).toBe(1);
    expect(buildPlan("3 días", "bus", 3).days.every((d) => d.length === 1)).toBe(true);
  });
  it("en carro permite hasta 3 según elija el usuario", () => {
    expect(destinosPorDia("carro", 2)).toBe(2);
    expect(destinosPorDia("carro", 9)).toBe(3);
    expect(buildPlan("2 días", "carro", 3).days[0]).toHaveLength(3);
  });
});

describe("manual itineraries", () => {
  it("includes Ciénega in manual and assistant routes", () => {
    expect(planARuta(manualPlan(["cienega", "paipa"], "bus", 1, "Ciénega y Paipa")).dias).toEqual([["cienega"], ["paipa"]]);
    expect(buildPlan("1 día en Ciénega", "bus").days[0]?.[0]?.id).toBe("cienega");
  });
  it("preserves chosen order and one destination per day in bus", () => {
    const plan = manualPlan(["paipa", "raquira", "tota"], "bus", 3, "Mi ruta");
    expect(planARuta(plan).dias).toEqual([["paipa"], ["raquira"], ["tota"]]);
  });
  it("groups car destinations by the user's choice and saves the route name", () => {
    const route = planARuta(manualPlan(["tota", "iza", "mongui"], "carro", 2, "Lago y pueblos"));
    expect(route.dias).toEqual([["tota", "iza"], ["mongui"]]);
    expect(route.nombre).toBe("Lago y pueblos");
  });
});
