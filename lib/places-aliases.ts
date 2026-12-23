import { normalize } from "./text";

/** Noms français courants → nom et pays dans la base de villes. */
export const FRENCH_ALIASES: Record<string, [string, string]> = {
  londres: ["London", "GB"],
  edimbourg: ["Edinburgh", "GB"],
  barcelone: ["Barcelona", "ES"],
  seville: ["Sevilla", "ES"],
  valence: ["Valencia", "ES"],
  lisbonne: ["Lisbon", "PT"],
  bruxelles: ["Brussels", "BE"],
  anvers: ["Antwerpen", "BE"],
  "la haye": ["The Hague", "NL"],
  francfort: ["Frankfurt am Main", "DE"],
  hambourg: ["Hamburg", "DE"],
  cologne: ["Köln", "DE"],
  munich: ["Munich", "DE"],
  vienne: ["Vienna", "AT"],
  geneve: ["Genève", "CH"],
  bale: ["Basel", "CH"],
  berne: ["Bern", "CH"],
  venise: ["Venice", "IT"],
  genes: ["Genoa", "IT"],
  turin: ["Turin", "IT"],
  naples: ["Naples", "IT"],
  florence: ["Florence", "IT"],
  athenes: ["Athens", "GR"],
  varsovie: ["Warsaw", "PL"],
  cracovie: ["Kraków", "PL"],
  copenhague: ["Copenhagen", "DK"],
  moscou: ["Moscow", "RU"],
  "saint-petersbourg": ["Saint Petersburg", "RU"],
  alger: ["Algiers", "DZ"],
  "le caire": ["Cairo", "EG"],
  "le cap": ["Cape Town", "ZA"],
  pekin: ["Beijing", "CN"],
  canton: ["Guangzhou", "CN"],
  singapour: ["Singapore", "SG"],
  seoul: ["Seoul", "KR"],
  dubai: ["Dubai", "AE"],
  bombay: ["Mumbai", "IN"],
  "la havane": ["Havana", "CU"],
  "nouvelle-orleans": ["New Orleans", "US"],
  philadelphie: ["Philadelphia", "US"],
};

/** Noms de ville (normalisés) correspondant à un début de nom français : « lond » → ["london"]. */
export function frenchCityAliases(query: string): string[] {
  return Object.entries(FRENCH_ALIASES)
    .filter(([alias]) => alias.startsWith(query))
    .map(([, [name]]) => normalize(name));
}
