import { arrivalAirports, departureAirports, hasCountry, searchAirports } from "@/lib/airports";

const RADII = [100, 200, 300, 500];

/**
 * ?q=           recherche d'aéroports par code, ville ou nom
 * ?near=&radius= aéroports de départ proposés autour d'un point
 * ?country=     aéroports d'arrivée proposés pour un pays
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;

  const near = params.get("near");
  if (near) {
    const [lat, lon] = near.split(",").map(Number);
    const radius = Number(params.get("radius"));
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || !RADII.includes(radius)) {
      return Response.json({ airports: [], expanded: false });
    }
    const { airports, expanded } = departureAirports(lat, lon, radius);
    return Response.json({ airports, expanded });
  }

  const country = params.get("country");
  if (country) {
    return Response.json({ airports: hasCountry(country) ? arrivalAirports(country) : [] });
  }

  return Response.json({ airports: searchAirports(params.get("q") ?? "") });
}
