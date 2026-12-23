import { CurveIcon, Modal, MODEL_META, MODEL_ORDER } from "@rft/ui";
import { DATASETS } from "../lib/datasets";

const DETAIL: Record<string, string> = {
  linear: "Ordinary least squares. Good for steady, additive change. Has no doubling time.",
  exponential:
    "Least squares on ln(value), so every value must be above zero. Shows a doubling (or halving) time. Extrapolates aggressively: treat long horizons with suspicion.",
  logistic:
    "Searches for the ceiling (carrying capacity) from just above the highest value up to 1000× it, then fits the S-shape. Best when growth is already slowing.",
  power:
    "Least squares on ln(value) vs ln(elapsed time), with t counted from the year before the first point. Values must be above zero.",
};

export function AboutModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title="About the models">
      <p className="about-intro">
        Each curve is fitted to the historical points and then extended to your horizon. The shaded cone is a
        residual-based 95% band that widens the further you project. R² shows how well a curve matches the
        past, not how right it will be about the future.
      </p>
      <ul className="about-list">
        {MODEL_ORDER.map((id) => (
          <li key={id} style={{ ["--card-neon" as string]: MODEL_META[id].cssVar }}>
            <CurveIcon model={id} />
            <div>
              <h3>{MODEL_META[id].label}</h3>
              <p>{MODEL_META[id].blurb}</p>
              <p className="about-detail">{DETAIL[id]}</p>
            </div>
          </li>
        ))}
      </ul>
      <h3 className="rft-section-label about-sources-title">Dataset sources</h3>
      <ul className="about-sources">
        {DATASETS.map((d) => (
          <li key={d.id}>
            <span>{d.name}</span>
            <span className="rft-mono">{d.source}</span>
          </li>
        ))}
      </ul>
      <p className="about-foot">All math runs locally in your browser. Nothing is uploaded.</p>
    </Modal>
  );
}
