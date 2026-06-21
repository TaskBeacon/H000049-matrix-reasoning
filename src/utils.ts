import type { StimSpec } from "psyflow-web";

export const OPTION_KEY_ORDER = ["1", "2", "3", "4"];
const OPTION_POSITION_ORDER = ["top_left", "top_right", "bottom_left", "bottom_right"];
const DEFAULT_OPTION_KEY_MAP: Record<string, string> = {
  top_left: "1",
  top_right: "2",
  bottom_left: "3",
  bottom_right: "4"
};
const DEFAULT_MATRIX_POSITIONS: Record<string, [number, number]> = {
  top_left: [-132, 180],
  top_center: [0, 180],
  top_right: [132, 180],
  middle_left: [-132, 68],
  middle_center: [0, 68],
  middle_right: [132, 68],
  bottom_left: [-132, -44],
  bottom_center: [0, -44],
  bottom_right: [132, -44]
};
const DEFAULT_OPTION_POSITIONS: Record<string, [number, number]> = {
  top_left: [-180, -190],
  top_right: [180, -190],
  bottom_left: [-180, -310],
  bottom_right: [180, -310]
};

type Feature = {
  shape: string;
  count: number;
  rotation: number;
  layout: string;
};

type TrialSpec = {
  condition_label: string;
  practice: boolean;
  category: string;
  template: string;
  shape_cycle: string[];
  count_cycle: number[];
  rotation_cycle: number[];
  symbol_layout: string;
  symbol_color: string;
  panel_fill_color: string;
  panel_line_color: string;
  panel_line_width: number;
  symbol_size_scale: number;
  symbol_line_width: number;
};

export type MatrixScene = {
  stimuli: StimSpec[];
  options: Array<Record<string, unknown>>;
  correct_key: string;
  correct_position: string;
  correct_label: string;
  display_order: string[];
  template: string;
  category: string;
  practice: boolean;
};

const CONDITION_DEFAULTS: Record<string, Partial<TrialSpec>> = {
  practice_01: { practice: true, category: "practice", template: "shape_cols_count_rows", shape_cycle: ["square", "triangle", "diamond"], rotation_cycle: [0, 30, 60], symbol_layout: "horizontal", symbol_size_scale: 0.24 },
  practice_02: { practice: true, category: "practice", template: "shape_rows_count_cols", shape_cycle: ["triangle", "diamond", "square"], rotation_cycle: [0, 30, 60], symbol_layout: "horizontal", symbol_size_scale: 0.24 },
  practice_03: { practice: true, category: "practice", template: "shape_cols_count_rows_rotation_phase", shape_cycle: ["diamond", "square", "triangle"], rotation_cycle: [0, 30, 60], symbol_layout: "horizontal", symbol_size_scale: 0.235 },
  easy_01: { category: "easy", template: "shape_cols_count_rows", shape_cycle: ["square", "triangle", "diamond"], rotation_cycle: [0, 45, 90], symbol_layout: "horizontal", symbol_size_scale: 0.235 },
  easy_02: { category: "easy", template: "shape_rows_count_cols", shape_cycle: ["triangle", "square", "diamond"], rotation_cycle: [0, 45, 90], symbol_layout: "horizontal", symbol_size_scale: 0.235 },
  easy_03: { category: "easy", template: "shape_cols_count_rows", shape_cycle: ["diamond", "triangle", "square"], rotation_cycle: [0, 45, 90], symbol_layout: "horizontal", symbol_size_scale: 0.235 },
  easy_04: { category: "easy", template: "shape_rows_count_cols", shape_cycle: ["square", "diamond", "triangle"], rotation_cycle: [0, 45, 90], symbol_layout: "horizontal", symbol_size_scale: 0.235 },
  medium_01: { category: "medium", template: "shape_cols_count_rows_rotation_phase", shape_cycle: ["square", "diamond", "triangle"], rotation_cycle: [0, 30, 60], symbol_layout: "vertical", symbol_size_scale: 0.225 },
  medium_02: { category: "medium", template: "shape_rows_count_cols_rotation_phase", shape_cycle: ["triangle", "square", "diamond"], rotation_cycle: [0, 30, 60], symbol_layout: "vertical", symbol_size_scale: 0.225 },
  medium_03: { category: "medium", template: "shape_cols_count_rows_rotation_phase", shape_cycle: ["diamond", "triangle", "square"], rotation_cycle: [0, 30, 60], symbol_layout: "vertical", symbol_size_scale: 0.225 },
  medium_04: { category: "medium", template: "shape_rows_count_cols_rotation", shape_cycle: ["square", "triangle", "diamond"], rotation_cycle: [0, 30, 60], symbol_layout: "vertical", symbol_size_scale: 0.225 },
  hard_01: { category: "hard", template: "shape_cols_count_rows_rotation_phase", shape_cycle: ["diamond", "square", "triangle"], rotation_cycle: [0, 30, 60], symbol_layout: "triad", symbol_size_scale: 0.21 },
  hard_02: { category: "hard", template: "shape_rows_count_cols_rotation_phase", shape_cycle: ["triangle", "diamond", "square"], rotation_cycle: [0, 30, 60], symbol_layout: "triad", symbol_size_scale: 0.21 },
  hard_03: { category: "hard", template: "shape_cols_count_rows_rotation_phase", shape_cycle: ["square", "triangle", "diamond"], rotation_cycle: [0, 30, 60], symbol_layout: "triad", symbol_size_scale: 0.21 },
  hard_04: { category: "hard", template: "shape_rows_count_cols_rotation_phase", shape_cycle: ["diamond", "triangle", "square"], rotation_cycle: [0, 30, 60], symbol_layout: "triad", symbol_size_scale: 0.21 }
};

function makeSeededRandom(seed: number): () => number {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let t = Math.imul(value ^ (value >>> 15), 1 | value);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(items: T[], seed: number): T[] {
  const rng = makeSeededRandom(seed);
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(rng() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

export function parseCondition(condition: unknown): string {
  if (condition && typeof condition === "object") {
    return String((condition as Record<string, unknown>).condition ?? (condition as Record<string, unknown>).condition_label ?? "practice_01");
  }
  if (Array.isArray(condition) && condition.length > 0) {
    return String(condition[0]);
  }
  return String(condition);
}

function coercePosition(value: unknown, fallback: [number, number]): [number, number] {
  if (Array.isArray(value) && value.length >= 2) {
    const x = Number(value[0]);
    const y = Number(value[1]);
    if (Number.isFinite(x) && Number.isFinite(y)) {
      return [x, y];
    }
  }
  return fallback;
}

function coerceSize(value: unknown, fallback: [number, number]): [number, number] {
  if (Array.isArray(value) && value.length >= 2) {
    const x = Number(value[0]);
    const y = Number(value[1]);
    if (Number.isFinite(x) && Number.isFinite(y)) {
      return [x, y];
    }
  }
  if (typeof value === "number") {
    return [value, value];
  }
  return fallback;
}

export function getTrialSpec(settings: Record<string, unknown>, conditionLabel: string): TrialSpec {
  const bank = ((settings.trial_bank ?? settings.item_bank ?? {}) as Record<string, Partial<TrialSpec>>) || {};
  const raw = bank[conditionLabel] ?? CONDITION_DEFAULTS[conditionLabel];
  if (!raw) {
    throw new Error(`Unknown Matrix Reasoning trial label: ${conditionLabel}`);
  }
  return {
    condition_label: conditionLabel,
    practice: Boolean(raw.practice ?? conditionLabel.startsWith("practice")),
    category: String(raw.category ?? (conditionLabel.startsWith("practice") ? "practice" : "scored")),
    template: String(raw.template ?? "shape_cols_count_rows_rotation"),
    shape_cycle: (raw.shape_cycle ?? ["square", "triangle", "diamond"]).map(String),
    count_cycle: (raw.count_cycle ?? [1, 2, 3]).map(Number),
    rotation_cycle: (raw.rotation_cycle ?? [0, 30, 60]).map(Number),
    symbol_layout: String(raw.symbol_layout ?? "horizontal"),
    symbol_color: String(raw.symbol_color ?? "#111111"),
    panel_fill_color: String(raw.panel_fill_color ?? "#F6F6F6"),
    panel_line_color: String(raw.panel_line_color ?? "#111111"),
    panel_line_width: Number(raw.panel_line_width ?? 2),
    symbol_size_scale: Number(raw.symbol_size_scale ?? 0.24),
    symbol_line_width: Number(raw.symbol_line_width ?? 2)
  };
}

function featureIndex(template: string, row: number, col: number): [number, number, number] {
  if (template === "shape_cols_count_fixed") return [col, 0, 0];
  if (template === "shape_rows_count_fixed") return [row, 0, 0];
  if (template === "shape_rows_count_cols") return [row, col, 0];
  if (template === "shape_cols_count_rows") return [col, row, 0];
  if (template === "shape_rows_count_cols_rotation") return [row, col, row + col];
  if (template === "shape_cols_count_rows_rotation_phase") return [col, row, 2 * row + col];
  if (template === "shape_rows_count_cols_rotation_phase") return [row, col, 2 * row + col];
  return [col, row, row + col];
}

function resolveFeature(spec: TrialSpec, row: number, col: number): Feature {
  const [shapeIdx, countIdx, rotationIdx] = featureIndex(spec.template, row, col);
  return {
    shape: spec.shape_cycle[shapeIdx % spec.shape_cycle.length],
    count: spec.count_cycle[countIdx % spec.count_cycle.length],
    rotation: spec.rotation_cycle[rotationIdx % spec.rotation_cycle.length],
    layout: spec.symbol_layout
  };
}

function signature(feature: Feature): string {
  return `${feature.shape}:${feature.count}:${Math.round(feature.rotation * 1000) / 1000}:${feature.layout}`;
}

function advanceFeature(base: Feature, spec: TrialSpec, offsets: { shape?: number; count?: number; rotation?: number }): Feature {
  const shapeIndex = Math.max(0, spec.shape_cycle.indexOf(base.shape));
  const countIndex = Math.max(0, spec.count_cycle.indexOf(base.count));
  const rotationIndex = Math.max(0, spec.rotation_cycle.findIndex((value) => Math.round(value * 1000) === Math.round(base.rotation * 1000)));
  return {
    shape: spec.shape_cycle[(shapeIndex + (offsets.shape ?? 0)) % spec.shape_cycle.length],
    count: spec.count_cycle[(countIndex + (offsets.count ?? 0)) % spec.count_cycle.length],
    rotation: spec.rotation_cycle[(rotationIndex + (offsets.rotation ?? 0)) % spec.rotation_cycle.length],
    layout: base.layout
  };
}

function optionVariants(correct: Feature, spec: TrialSpec): Feature[] {
  const variants = [
    advanceFeature(correct, spec, { shape: 1 }),
    advanceFeature(correct, spec, { count: 1 }),
    advanceFeature(correct, spec, { rotation: 1, shape: correct.shape === "circle" ? 1 : 0 })
  ];
  const seen = new Set([signature(correct)]);
  const unique: Feature[] = [];
  for (const variant of variants) {
    if (!seen.has(signature(variant))) {
      unique.push(variant);
      seen.add(signature(variant));
    }
  }
  while (unique.length < 3) {
    unique.push(advanceFeature(correct, spec, { shape: unique.length + 1, count: 1, rotation: 1 }));
  }
  return unique.slice(0, 3);
}

function symbolOffsets(count: number, layout: string, spread: number): Array<[number, number]> {
  if (count <= 1) return [[0, 0]];
  if (layout === "vertical") {
    if (count === 2) return [[0, spread / 2], [0, -spread / 2]];
    return [[0, spread], [0, 0], [0, -spread]];
  }
  if (layout === "triad" && count >= 3) {
    return [[0, spread * 0.85], [-spread * 0.8, -spread * 0.55], [spread * 0.8, -spread * 0.55]];
  }
  if (count === 2) return [[-spread / 2, 0], [spread / 2, 0]];
  return [[-spread, 0], [0, 0], [spread, 0]];
}

function symbolStim(feature: Feature, center: [number, number], size: number, color: string, lineWidth: number): StimSpec[] {
  const spread = size * 0.75;
  return symbolOffsets(feature.count, feature.layout, spread).map(([dx, dy]) => {
    const pos: [number, number] = [center[0] + dx, center[1] + dy];
    if (feature.shape === "triangle") {
      return { type: "polygon", edges: 3, size: size * 0.6, ori: feature.rotation, fillColor: color, lineColor: color, lineWidth, pos } as any;
    }
    if (feature.shape === "diamond") {
      return { type: "rect", width: size, height: size, ori: feature.rotation + 45, fillColor: color, lineColor: color, lineWidth, pos } as any;
    }
    if (feature.shape === "circle") {
      return { type: "circle", radius: size * 0.35, fillColor: color, lineColor: color, lineWidth, pos } as any;
    }
    return { type: "rect", width: size, height: size, ori: feature.rotation, fillColor: color, lineColor: color, lineWidth, pos } as any;
  });
}

function panelStim(pos: [number, number], size: [number, number], fillColor: string, lineColor: string, lineWidth: number): StimSpec {
  return { type: "rect", pos, width: size[0], height: size[1], fillColor, lineColor, lineWidth } as any;
}

function sceneSeed(settings: Record<string, unknown>, blockIdx: number, trialId: number, condition: string): number {
  const hash = condition.split("").reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return (Number(settings.overall_seed ?? 2026) * 1000003 + (blockIdx + 1) * 1009 + trialId * 97 + hash) >>> 0;
}

export function buildMatrixScene(options: {
  settings: Record<string, unknown>;
  trialId: number;
  blockIdx: number;
  trialSpec: TrialSpec;
  showNumbers: boolean;
}): MatrixScene {
  const layout = (options.settings.layout ?? {}) as Record<string, any>;
  const matrixPositionsCfg = (layout.matrix_positions_px ?? {}) as Record<string, unknown>;
  const optionPositionsCfg = (layout.option_positions_px ?? {}) as Record<string, unknown>;
  const matrixPanelSize = coerceSize(layout.matrix_panel_size_px ?? 88, [88, 88]);
  const optionPanelSize = coerceSize(layout.option_panel_size_px ?? [132, 92], [132, 92]);
  const optionKeyMap = (layout.option_key_map ?? DEFAULT_OPTION_KEY_MAP) as Record<string, string>;
  const stimuli: StimSpec[] = [];

  for (const [rowIndex, rowName] of ["top", "middle", "bottom"].entries()) {
    for (const [colIndex, colName] of ["left", "center", "right"].entries()) {
      const cellName = `${rowName}_${colName}`;
      const pos = coercePosition(matrixPositionsCfg[cellName], DEFAULT_MATRIX_POSITIONS[cellName]);
      const missing = rowIndex === 2 && colIndex === 2;
      stimuli.push(panelStim(pos, matrixPanelSize, options.trialSpec.panel_fill_color, options.trialSpec.panel_line_color, options.trialSpec.panel_line_width));
      if (!missing) {
        const feature = resolveFeature(options.trialSpec, rowIndex, colIndex);
        stimuli.push(...symbolStim(feature, pos, Math.min(...matrixPanelSize) * options.trialSpec.symbol_size_scale, options.trialSpec.symbol_color, options.trialSpec.symbol_line_width));
      }
    }
  }

  const correctFeature = resolveFeature(options.trialSpec, 2, 2);
  const optionFeatures = shuffle([correctFeature, ...optionVariants(correctFeature, options.trialSpec)], sceneSeed(options.settings, options.blockIdx, options.trialId, options.trialSpec.condition_label));
  const optionRecords: Array<Record<string, unknown>> = [];
  let correctKey = "";
  let correctPosition = "";
  const positionLabels: Record<string, string> = {
    top_left: "top-left",
    top_right: "top-right",
    bottom_left: "bottom-left",
    bottom_right: "bottom-right"
  };

  for (let index = 0; index < OPTION_POSITION_ORDER.length; index += 1) {
    const positionName = OPTION_POSITION_ORDER[index];
    const feature = optionFeatures[index];
    const pos = coercePosition(optionPositionsCfg[positionName], DEFAULT_OPTION_POSITIONS[positionName]);
    stimuli.push(panelStim(pos, optionPanelSize, options.trialSpec.panel_fill_color, options.trialSpec.panel_line_color, options.trialSpec.panel_line_width));
    stimuli.push(...symbolStim(feature, pos, Math.min(...optionPanelSize) * Math.max(0.2, options.trialSpec.symbol_size_scale * 1.08), options.trialSpec.symbol_color, options.trialSpec.symbol_line_width));
    const key = String(optionKeyMap[positionName] ?? DEFAULT_OPTION_KEY_MAP[positionName]);
    if (options.showNumbers) {
      stimuli.push({ type: "text", text: key, pos: [pos[0] - optionPanelSize[0] * 0.38, pos[1] + optionPanelSize[1] * 0.32], color: "#444444", height: 18, font: "Arial", alignment: "center" } as any);
    }
    const isCorrect = signature(feature) === signature(correctFeature);
    if (isCorrect) {
      correctKey = key;
      correctPosition = positionName;
    }
    optionRecords.push({
      position: positionName,
      position_label: positionLabels[positionName],
      key,
      feature,
      is_correct: isCorrect,
      pos
    });
  }

  return {
    stimuli,
    options: optionRecords,
    correct_key: correctKey,
    correct_position: correctPosition,
    correct_label: positionLabels[correctPosition],
    display_order: optionRecords.map((record) => String(record.position_label)),
    template: options.trialSpec.template,
    category: options.trialSpec.category,
    practice: options.trialSpec.practice
  };
}

export function selectedLabel(options: Array<Record<string, unknown>>, responseKey: string): string {
  return String(options.find((item) => String(item.key) === responseKey)?.position_label ?? "");
}

function asBool(value: unknown): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value !== 0;
  return ["1", "true", "yes", "y"].includes(String(value ?? "").toLowerCase());
}

export function summarizeTrials(rows: Array<Record<string, unknown>>): Record<string, number> {
  const correct = rows.filter((row) => asBool(row.response_correct));
  const rts = correct.map((row) => Number(row.response_rt)).filter((value) => Number.isFinite(value));
  return {
    total_trials: rows.length,
    accuracy: rows.length > 0 ? correct.length / rows.length : 0,
    mean_rt_ms: rts.length > 0 ? (rts.reduce((sum, value) => sum + value, 0) / rts.length) * 1000 : 0,
    timeout_count: rows.filter((row) => asBool(row.timed_out)).length
  };
}
