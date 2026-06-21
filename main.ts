import { StimBank, SubInfo, TaskSettings, TrialBuilder, count_down, mountTaskApp, next_trial_id, parsePsyflowConfig, reset_trial_counter, set_trial_context, type CompiledTrial } from "psyflow-web";

import { runTrial } from "./src/run_trial";
import { summarizeTrials } from "./src/utils";

const TASK_ID = "H000049-matrix-reasoning";
const TASK_NAME = "Matrix Reasoning";
const TASK_DESCRIPTION = "Browser companion for the canonical T000049 Matrix Reasoning task.";

type TaskSettingsView = TaskSettings & Record<string, unknown>;

async function loadConfig() {
  const response = await fetch(new URL("./config/config.yaml", import.meta.url));
  if (!response.ok) throw new Error(`Failed to load config: ${response.status} ${response.statusText}`);
  return parsePsyflowConfig(await response.text(), import.meta.url);
}

function textTrial(stimBank: StimBank, id: string, stimName: string): CompiledTrial {
  const trial = new TrialBuilder({ trial_id: id, block_id: id, trial_index: -1, condition: id });
  const unit = trial.unit(stimName).addStim(stimBank.get(stimName));
  set_trial_context(unit, { trial_id: trial.trial_id, phase: id, deadline_s: null, valid_keys: ["space"], block_id: id, condition_id: id, task_factors: { phase: id }, stim_id: stimName });
  unit.waitAndContinue({ keys: ["space"] });
  return trial.build();
}

function blockBreakTrial(stimBank: StimBank, blockId: string, blockIdx: number, totalBlocks: number): CompiledTrial {
  const blockNum = blockIdx + 1;
  const trial = new TrialBuilder({ trial_id: `block_break_${blockNum}`, block_id: blockId, trial_index: -1, condition: "block_break" });
  const unit = trial.unit("block_break").addStim((_, runtime) => {
    const summary = summarizeTrials(runtime.getReducedRows().filter((row) => String(row.block_id ?? "") === blockId));
    return stimBank.get_and_format("block_break", { block_num: blockNum, total_blocks: totalBlocks, block_accuracy: summary.accuracy, mean_rt_ms: summary.mean_rt_ms, timeout_count: summary.timeout_count });
  });
  set_trial_context(unit, { trial_id: trial.trial_id, phase: "block_break", deadline_s: null, valid_keys: ["space"], block_id: blockId, condition_id: "block_break", task_factors: { phase: "block_break", block_num: blockNum, total_blocks: totalBlocks }, stim_id: "block_break" });
  unit.waitAndContinue({ keys: ["space"] });
  return trial.build();
}

function goodbyeTrial(stimBank: StimBank): CompiledTrial {
  const trial = new TrialBuilder({ trial_id: "good_bye", block_id: "good_bye", trial_index: 9999, condition: "good_bye" });
  const unit = trial.unit("good_bye").addStim((_, runtime) => {
    const summary = summarizeTrials(runtime.getReducedRows());
    return stimBank.get_and_format("good_bye", { total_trials: summary.total_trials, total_accuracy: summary.accuracy, mean_rt_ms: summary.mean_rt_ms, total_timeouts: summary.timeout_count });
  });
  set_trial_context(unit, { trial_id: trial.trial_id, phase: "good_bye", deadline_s: null, valid_keys: ["space"], block_id: "good_bye", condition_id: "good_bye", task_factors: { phase: "good_bye" }, stim_id: "good_bye" });
  unit.waitAndContinue({ keys: ["space"] });
  return trial.build();
}

function sequentialConditions(settings: TaskSettingsView): string[] {
  const source = Array.isArray(settings.conditions) ? settings.conditions.map(String) : [];
  const trialsPerBlock = Math.max(1, Number(settings.trial_per_block ?? settings.trials_per_block ?? source.length));
  if (source.length === 0) return [];
  const result: string[] = [];
  while (result.length < trialsPerBlock) {
    result.push(...source);
  }
  return result.slice(0, trialsPerBlock);
}

function buildTrials(settings: TaskSettingsView, stimBank: StimBank): CompiledTrial[] {
  reset_trial_counter();
  const totalBlocks = Math.max(1, Number(settings.total_blocks ?? 1));
  const conditions = sequentialConditions(settings);
  const trials: CompiledTrial[] = [textTrial(stimBank, "instruction", "instruction_text")];
  for (let blockIdx = 0; blockIdx < totalBlocks; blockIdx += 1) {
    const blockId = `block_${blockIdx}`;
    trials.push(...count_down({ seconds: 3, block_id: blockId, condition: "countdown", trial_id_prefix: `countdown_${blockId}`, unit_label: "countdown", duration_s: 1, stim: { color: "black", height: 42, alignment: "center" } }));
    for (const [trialIndex, condition] of conditions.entries()) {
      const trial = new TrialBuilder({ trial_id: next_trial_id(), block_id: blockId, trial_index: trialIndex, condition });
      runTrial(trial, condition, { settings, stimBank, blockIdx });
      trials.push(trial.build());
    }
    trials.push(blockBreakTrial(stimBank, blockId, blockIdx, totalBlocks));
  }
  trials.push(goodbyeTrial(stimBank));
  return trials;
}

export async function main(root: HTMLElement): Promise<unknown> {
  const parsed = await loadConfig();
  const settings = TaskSettings.from_dict(parsed.task_config) as TaskSettingsView;
  settings.triggers = parsed.trigger_config;
  const subInfo = new SubInfo(parsed.subform_config);
  const stimBank = new StimBank(parsed.stim_config);
  if (Boolean(settings.voice_enabled)) {
    stimBank.convert_to_voice("instruction_text", { voice: String(settings.voice_name ?? "en-US-AriaNeural"), fallbackToSpeech: true });
  }
  return mountTaskApp({ root, task_id: TASK_ID, task_name: TASK_NAME, task_description: TASK_DESCRIPTION, settings, subInfo, stimBank, buildTrials: () => buildTrials(settings, stimBank) });
}

export default main;
