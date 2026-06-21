import { TrialBuilder, set_trial_context, type StimBank, type TaskSettings } from "psyflow-web";

import { OPTION_KEY_ORDER, buildMatrixScene, getTrialSpec, parseCondition, selectedLabel } from "./utils";

type MatrixSettings = TaskSettings & Record<string, unknown>;

type RunTrialOptions = {
  settings: MatrixSettings;
  stimBank: StimBank;
  blockIdx: number;
};

function duration(settings: MatrixSettings, name: string, fallback: number): number {
  const value = Number(settings[name] ?? fallback);
  if (!Number.isFinite(value)) return fallback;
  return name === "response_open_duration" || name === "response_warning_duration"
    ? value > 100 ? value / 1000 : value
    : value;
}

export function runTrial(trial: TrialBuilder, condition: string, options: RunTrialOptions): TrialBuilder {
  const conditionLabel = parseCondition(condition);
  const blockId = trial.block_id ?? "block_0";
  const blockIdx = Number.isFinite(options.blockIdx) ? options.blockIdx : 0;
  const trialId = Number(trial.trial_id);
  const spec = getTrialSpec(options.settings, conditionLabel);
  const fixationDuration = duration(options.settings, "fixation_duration", 0.5);
  const blankDuration = duration(options.settings, "blank_duration", 0.1);
  const openDuration = duration(options.settings, "response_open_duration", 25);
  const warningDuration = duration(options.settings, "response_warning_duration", 5);
  const feedbackDuration = duration(options.settings, "feedback_duration", 0.8);
  const itiDuration = duration(options.settings, "iti_duration", 0.6);
  const responseKeys = Array.isArray(options.settings.response_keys)
    ? options.settings.response_keys.map(String)
    : OPTION_KEY_ORDER;
  const sceneOpen = buildMatrixScene({ settings: options.settings, trialId, blockIdx, trialSpec: spec, showNumbers: true });
  const sceneWarning = buildMatrixScene({ settings: options.settings, trialId, blockIdx, trialSpec: spec, showNumbers: true });
  const correctKey = sceneOpen.correct_key;
  const conditionId = `${conditionLabel}_${blockIdx}_${trial.trial_id}`;

  trial.setTrialState("block_id", blockId);
  trial.setTrialState("block_idx", blockIdx);
  trial.setTrialState("condition", conditionLabel);
  trial.setTrialState("condition_id", conditionId);
  trial.setTrialState("practice", sceneOpen.practice);
  trial.setTrialState("category", sceneOpen.category);
  trial.setTrialState("template", sceneOpen.template);
  trial.setTrialState("correct_key", correctKey);
  trial.setTrialState("correct_position", sceneOpen.correct_position);
  trial.setTrialState("correct_label", sceneOpen.correct_label);

  const fixation = trial.unit("fixation").addStim(options.stimBank.get("fixation"));
  set_trial_context(fixation, {
    trial_id: trial.trial_id,
    phase: "fixation",
    deadline_s: fixationDuration,
    valid_keys: [],
    block_id: blockId,
    condition_id: conditionId,
    task_factors: { stage: "fixation", condition: conditionLabel, practice: sceneOpen.practice, category: sceneOpen.category, block_idx: blockIdx },
    stim_id: "fixation"
  });
  fixation.show({ duration: fixationDuration });

  const blank = trial.unit("blank_screen").addStim(options.stimBank.get("blank_screen"));
  set_trial_context(blank, {
    trial_id: trial.trial_id,
    phase: "blank_screen",
    deadline_s: blankDuration,
    valid_keys: [],
    block_id: blockId,
    condition_id: conditionId,
    task_factors: { stage: "blank_screen", condition: conditionLabel, practice: sceneOpen.practice, category: sceneOpen.category, block_idx: blockIdx },
    stim_id: "blank_screen"
  });
  blank.show({ duration: blankDuration });

  const open = trial.unit("matrix_response_open").addStim(...sceneOpen.stimuli, options.stimBank.get("response_prompt"));
  set_trial_context(open, {
    trial_id: trial.trial_id,
    phase: "matrix_response_open",
    deadline_s: openDuration,
    valid_keys: responseKeys,
    block_id: blockId,
    condition_id: conditionId,
    task_factors: { stage: "matrix_response_open", condition: conditionLabel, practice: sceneOpen.practice, category: sceneOpen.category, template: sceneOpen.template, correct_key: correctKey, correct_position: sceneOpen.correct_position, block_idx: blockIdx },
    stim_id: "matrix_and_options"
  });
  open.captureResponse({ keys: responseKeys, correct_keys: [correctKey], duration: openDuration, terminate_on_response: true });

  const warning = trial
    .unit("matrix_response_warning")
    .when((snapshot) => !responseKeys.includes(String(snapshot.units.matrix_response_open?.response ?? "")))
    .addStim(...sceneWarning.stimuli, options.stimBank.get("response_prompt"), options.stimBank.get("clock_warning"));
  set_trial_context(warning, {
    trial_id: trial.trial_id,
    phase: "matrix_response_warning",
    deadline_s: warningDuration,
    valid_keys: responseKeys,
    block_id: blockId,
    condition_id: conditionId,
    task_factors: { stage: "matrix_response_warning", condition: conditionLabel, practice: sceneOpen.practice, category: sceneOpen.category, template: sceneOpen.template, correct_key: correctKey, correct_position: sceneOpen.correct_position, block_idx: blockIdx, time_remaining_s: warningDuration },
    stim_id: "matrix_and_options+clock_warning"
  });
  warning.captureResponse({ keys: responseKeys, correct_keys: [correctKey], duration: warningDuration, terminate_on_response: true });

  if (sceneOpen.practice) {
    const feedback = trial.unit("practice_feedback").addStim((snapshot) => {
      const openResponse = String(snapshot.units.matrix_response_open?.response ?? "");
      const warningResponse = String(snapshot.units.matrix_response_warning?.response ?? "");
      const responseKey = responseKeys.includes(openResponse) ? openResponse : responseKeys.includes(warningResponse) ? warningResponse : "";
      const stimName = responseKey === ""
        ? "practice_feedback_timeout"
        : responseKey === correctKey
          ? "practice_feedback_correct"
          : "practice_feedback_incorrect";
      return options.stimBank.get_and_format(stimName, {
        correct_label: sceneOpen.correct_label,
        correct_key: correctKey,
        selected_label: selectedLabel(sceneOpen.options, responseKey),
        response_key: responseKey
      });
    });
    set_trial_context(feedback, {
      trial_id: trial.trial_id,
      phase: "practice_feedback",
      deadline_s: feedbackDuration,
      valid_keys: [],
      block_id: blockId,
      condition_id: conditionId,
      task_factors: { stage: "practice_feedback", condition: conditionLabel, practice: true, category: sceneOpen.category, correct_key: correctKey, block_idx: blockIdx },
      stim_id: "practice_feedback"
    });
    feedback.show({ duration: feedbackDuration });
  }

  const iti = trial.unit("iti").addStim(options.stimBank.get("fixation"));
  set_trial_context(iti, {
    trial_id: trial.trial_id,
    phase: "iti",
    deadline_s: itiDuration,
    valid_keys: [],
    block_id: blockId,
    condition_id: conditionId,
    task_factors: { stage: "iti", condition: conditionLabel, practice: sceneOpen.practice, category: sceneOpen.category, block_idx: blockIdx },
    stim_id: "fixation"
  });
  iti.show({ duration: itiDuration });

  trial.finalize((snapshot, _runtime, helpers) => {
    const openResponse = String(snapshot.units.matrix_response_open?.response ?? "");
    const warningResponse = String(snapshot.units.matrix_response_warning?.response ?? "");
    const usedOpen = responseKeys.includes(openResponse);
    const usedWarning = !usedOpen && responseKeys.includes(warningResponse);
    const responseKey = usedOpen ? openResponse : usedWarning ? warningResponse : "";
    const openRt = snapshot.units.matrix_response_open?.rt;
    const warningRt = snapshot.units.matrix_response_warning?.rt;
    const responseRt = usedOpen
      ? typeof openRt === "number" ? openRt : null
      : usedWarning
        ? openDuration + (typeof warningRt === "number" ? warningRt : 0)
        : null;
    helpers.setTrialState("responded", responseKey !== "");
    helpers.setTrialState("response_key", responseKey);
    helpers.setTrialState("selected_label", selectedLabel(sceneOpen.options, responseKey));
    helpers.setTrialState("response_phase", usedOpen ? "open" : usedWarning ? "warning" : "timeout");
    helpers.setTrialState("response_rt", responseRt);
    helpers.setTrialState("response_correct", responseKey === correctKey);
    helpers.setTrialState("timed_out", responseKey === "");
  });

  return trial;
}

export { runTrial as run_trial };

export default runTrial;
