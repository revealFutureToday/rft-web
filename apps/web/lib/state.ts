import { parseSeries, type ModelId, type Point } from "@rft/trend-math";
import { DEFAULT_DATASET_ID, getDataset, pointsToText } from "./datasets";

export interface ViewState {
  /** Preset dataset id, or null for custom pasted data. */
  datasetId: string | null;
  /** Textarea contents. */
  text: string;
  /** Last successfully parsed (≥3 points) series — what the chart shows. */
  points: Point[];
  /** Bumped when the series is replaced wholesale (replays draw-in). */
  revision: number;
  model: ModelId;
  /** Target horizon as an offset from the last historical x. */
  horizonOffset: number;
  showBand: boolean;
  logScale: boolean;
  compareAll: boolean;
}

export const DEFAULT_HORIZON = 10;

export function initialState(): ViewState {
  const ds = getDataset(DEFAULT_DATASET_ID)!;
  return {
    datasetId: ds.id,
    text: pointsToText(ds.points),
    points: ds.points,
    revision: 0,
    model: "exponential",
    horizonOffset: DEFAULT_HORIZON,
    showBand: true,
    logScale: false,
    compareAll: false,
  };
}

export type Action =
  | { type: "selectDataset"; id: string }
  | { type: "loadMarket"; id: string; points: Point[]; text: string }
  | { type: "updateMarket"; id: string; points: Point[] }
  | { type: "editText"; text: string }
  | { type: "setModel"; model: ModelId }
  | { type: "setHorizonOffset"; offset: number }
  | { type: "setShowBand"; value: boolean }
  | { type: "setLogScale"; value: boolean }
  | { type: "setCompareAll"; value: boolean }
  | { type: "reset" }
  | { type: "restore"; state: Omit<ViewState, "revision"> };

export function reducer(state: ViewState, action: Action): ViewState {
  switch (action.type) {
    case "selectDataset": {
      const ds = getDataset(action.id);
      if (!ds) return state;
      return {
        ...state,
        datasetId: ds.id,
        text: pointsToText(ds.points),
        points: ds.points,
        revision: state.revision + 1,
        horizonOffset: DEFAULT_HORIZON,
        logScale: false,
      };
    }
    case "loadMarket":
      // Live-market series arrive from /api/markets (not the static catalogue).
      return {
        ...state,
        datasetId: action.id,
        text: action.text,
        points: action.points,
        revision: state.revision + 1,
        horizonOffset: DEFAULT_HORIZON,
        logScale: false,
      };
    case "updateMarket":
      // 60s poll refresh — same series, new points; no revision bump, so the
      // chart morphs to the new tail instead of replaying its draw-in.
      if (state.datasetId !== action.id) return state;
      return { ...state, points: action.points };
    case "editText": {
      const parsed = parseSeries(action.text);
      const preset = getDataset(state.datasetId);
      const unchanged = preset && action.text.trim() === pointsToText(preset.points).trim();
      return {
        ...state,
        text: action.text,
        datasetId: unchanged ? state.datasetId : null,
        points: parsed.fittable ? parsed.points : state.points,
        logScale: parsed.fittable && parsed.hasNonPositive ? false : state.logScale,
      };
    }
    case "setModel":
      return { ...state, model: action.model };
    case "setHorizonOffset":
      return state.horizonOffset === action.offset ? state : { ...state, horizonOffset: action.offset };
    case "setShowBand":
      return { ...state, showBand: action.value };
    case "setLogScale":
      return { ...state, logScale: action.value };
    case "setCompareAll":
      return { ...state, compareAll: action.value };
    case "reset":
      return { ...initialState(), revision: state.revision + 1 };
    case "restore":
      return { ...action.state, revision: state.revision + 1 };
    default:
      return state;
  }
}
