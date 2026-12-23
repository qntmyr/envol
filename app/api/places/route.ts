import { nearestPlace, searchPlaces } from "@/lib/places";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;

  const near = params.get("near");
  if (near) {
    const [lat, lon] = near.split(",").map(Number);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return Response.json({ place: null });
    return Response.json({ place: nearestPlace(lat, lon) });
  }

  return Response.json({ places: searchPlaces(params.get("q") ?? "") });
}
