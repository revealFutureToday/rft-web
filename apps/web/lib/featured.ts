/**
 * "Featured in Latest Video" badge (Stage 4 Phase C).
 *
 * Ships DISABLED — no video companion exists yet, and none should be
 * invented. To turn the badge on for a future upload, change ONE line below:
 * set `enabled: true` and fill in the label + href, e.g.
 *
 *   export const FEATURED = {
 *     enabled: true,
 *     label: "Featured in our latest video: Will AI Take Your Job?",
 *     href: "/can-i-run-it?gpu=rtx4060&model=llama31-8b&quant=q4km&ctx=8k",
 *   };
 *
 * The badge renders at the top of the landing (below the navbar), links to
 * `href` (a preset tool URL or the video URL), and is dismissible per
 * session (sessionStorage).
 */
export interface FeaturedConfig {
  enabled: boolean;
  label: string;
  href: string;
}

export const FEATURED: FeaturedConfig = {
  enabled: false,
  label: "",
  href: "",
};
