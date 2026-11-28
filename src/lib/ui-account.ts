// Local demonstration identity only. Never used for server authorization.
export type DemoUser = {
  id: string;
  email: string;
  name: string;
};

export const DEMO_ACCOUNT_KEY = "boyaca:demo-account";

export function demoUser(email: string, name: string): DemoUser {
  const normalized = email.trim().toLowerCase();
  return {
    id: `demo:${normalized}`,
    email: normalized,
    name: name.trim() || normalized.split("@")[0] || "Viajero",
  };
}

export function readDemoUser(): DemoUser | null {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(DEMO_ACCOUNT_KEY) ?? "null");
    if (
      typeof value !== "object" ||
      value === null ||
      !("id" in value) ||
      !("email" in value) ||
      !("name" in value)
    ) {
      return null;
    }
    if (
      typeof value.id !== "string" ||
      typeof value.email !== "string" ||
      typeof value.name !== "string"
    ) {
      return null;
    }
    return {
      id: value.id,
      email: value.email,
      name: value.name,
    };
  } catch {
    return null;
  }
}
