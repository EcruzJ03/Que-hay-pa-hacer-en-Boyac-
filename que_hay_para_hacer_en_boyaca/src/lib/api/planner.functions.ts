import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { planRoute } from "@/lib/services/planner.server";

const plannerInput = z.object({
  message: z.string().trim().min(2).max(500),
  transporte: z.enum(["bus", "carro"]),
  porDia: z.number().int().min(1).max(3),
});

export const planWithSumerce = createServerFn({ method: "POST" })
  .validator(plannerInput)
  .handler(async ({ data }) => {
    try {
      return await planRoute(data);
    } catch (error) {
      console.error("No se pudo generar la ruta con Sumercé Bot", error);
      return {
        kind: "question" as const,
        question:
          "No pude consultar todos los destinos en este momento. Revise su conexión e intente de nuevo; también puede especificar los días del viaje.",
      };
    }
  });
