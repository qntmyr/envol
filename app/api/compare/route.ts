import { hasCountry } from "@/lib/airports";
import { compare } from "@/lib/compare";
import { ProviderError } from "@/lib/providers/types";
import type { ApiError, CompareRequest } from "@/lib/types";

const RADII = [100, 200, 300, 500];

function fail(status: number, code: string, message: string, details?: string) {
  const body: ApiError = { error: { code, message, details } };
  return Response.json(body, { status });
}

function parse(body: unknown): CompareRequest | null {
  if (typeof body !== "object" || body === null) return null;
  const { lat, lon, country, month, trip, radiusKm } = body as Record<string, unknown>;
  if (typeof lat !== "number" || Math.abs(lat) > 90) return null;
  if (typeof lon !== "number" || Math.abs(lon) > 180) return null;
  if (typeof country !== "string" || !hasCountry(country)) return null;
  if (typeof month !== "string" || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return null;
  if (trip !== "rt" && trip !== "ow") return null;
  if (typeof radiusKm !== "number" || !RADII.includes(radiusKm)) return null;
  return { lat, lon, country, month, trip, radiusKm };
}

export async function POST(request: Request) {
  const input = parse(await request.json().catch(() => null));
  if (!input) {
    return fail(400, "invalid_request", "Les paramètres de la recherche sont incomplets.");
  }

  try {
    return Response.json(await compare(input));
  } catch (error) {
    if (error instanceof ProviderError) {
      const status = error.code === "rate_limit" ? 429 : 502;
      return fail(status, `provider_${error.code}`, error.message, error.message);
    }
    console.error(error);
    return fail(500, "internal", "La comparaison a échoué.", String(error));
  }
}
