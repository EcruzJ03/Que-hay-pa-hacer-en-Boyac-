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
  .handler(({ data }) => planRoute(data));
