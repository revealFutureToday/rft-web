import { Colophon } from "./Colophon";

/**
 * Footer for the Sandbox app shell and the Freefall guide — renders the
 * same Telemetry Colophon as SiteFooter, without the news freshness line
 * (those surfaces never carried it).
 */
export function Footer() {
  return <Colophon />;
}
