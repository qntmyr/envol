import { hasCountry } from "@/lib/airports";
import { runComparison } from "@/lib/compare";
import type { ApiError, CompareEvent, CompareRequest } from "@/lib/types";

const RADII = [100, 200, 300, 500];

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

/** Répond par un flux : une ligne JSON par événement (plan, prix, fin ou erreur). */
export async function POST(request: Request) {
  const input = parse(await request.json().catch(() => null));
  if (!input) {
    const body: ApiError = {
      error: { code: "invalid_request", message: "Les paramètres de la recherche sont incomplets." },
    };
    return Response.json(body, { status: 400 });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let open = true;
      const emit = (event: CompareEvent) => {
        if (!open) return;
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
        } catch {
          open = false; // Le navigateur a annulé la recherche.
        }
      };
      try {
        await runComparison(input, emit);
      } catch (error) {
        console.error(error);
        emit({ type: "error", code: "internal", message: String(error) });
      }
      if (open) controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Accel-Buffering": "no",
    },
  });
}
