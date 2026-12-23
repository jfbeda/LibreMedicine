/**
 * ABG (arterial blood gas) interpreter and practice cases for /resources/abg (task 43.1).
 *
 * Status: draft-needs-clinical-review. The rules below are the usual teaching rules of thumb
 * (normal ranges, Winter's formula and the other expected-compensation rules, the anion gap
 * and delta ratio); labs and textbooks differ slightly, and none of it is for patient care.
 * References: needs-reference (to be added by a clinical reviewer).
 *
 * Everything is worked in mmHg internally, since that's what the compensation rules are
 * written in; kPa (used in the UK) is converted on the way in and out.
 */

export const ABG_STATUS = "draft-needs-clinical-review";

export const KPA_TO_MMHG = 7.50062;
export type PressureUnit = "kPa" | "mmHg";

export const toMmHg = (value: number, unit: PressureUnit) => (unit === "kPa" ? value * KPA_TO_MMHG : value);
export const fromMmHg = (mmHg: number, unit: PressureUnit) => (unit === "kPa" ? mmHg / KPA_TO_MMHG : mmHg);

/** A pressure as people write it: kPa to 1 decimal place, mmHg to a whole number. */
export function formatPressure(mmHg: number, unit: PressureUnit): string {
  return unit === "kPa" ? `${fromMmHg(mmHg, unit).toFixed(1)} kPa` : `${Math.round(mmHg)} mmHg`;
}

/** Normal ranges used here (in mmHg and mmol/L). */
export const NORMAL = {
  pH: [7.35, 7.45],
  paco2: [35, 45], // 4.7 to 6.0 kPa
  hco3: [22, 26],
  /** Anion gap without potassium. Labs differ: check the local range. */
  anionGapHigh: 12,
  /** Typical PaO2 breathing air, about 10 to 13 kPa. */
  pao2Low: 75,
  /** Respiratory failure: PaO2 under 8 kPa. */
  pao2Failure: 60,
} as const;

/** How far a measured value may sit from the expected compensation and still count as "as expected". */
export const COMPENSATION_MARGIN = 2;

export type AbgInput = {
  pH: number;
  /** PaCO2 in mmHg. */
  paco2: number;
  /** Bicarbonate in mmol/L. */
  hco3: number;
  /** PaO2 in mmHg. */
  pao2?: number;
  /** Inspired oxygen as a fraction, 0.21 to 1. */
  fio2?: number;
  na?: number;
  cl?: number;
  /** Albumin in g/L. */
  albumin?: number;
};

/**
 * What the gas shows, as one answer. "mixed-x-y" is two primary processes at once;
 * "inconsistent" means the numbers can't all be right (a typing error, or not arterial).
 */
export type AbgLabel =
  | "normal"
  | "metabolic-acidosis"
  | "metabolic-alkalosis"
  | "respiratory-acidosis-acute"
  | "respiratory-acidosis-chronic"
  | "respiratory-alkalosis-acute"
  | "respiratory-alkalosis-chronic"
  | "mixed-metabolic-acidosis-respiratory-acidosis"
  | "mixed-metabolic-acidosis-respiratory-alkalosis"
  | "mixed-metabolic-alkalosis-respiratory-acidosis"
  | "mixed-metabolic-alkalosis-respiratory-alkalosis"
  | "inconsistent";

export const LABEL_TEXT: Record<AbgLabel, string> = {
  normal: "Normal acid–base balance",
  "metabolic-acidosis": "Metabolic acidosis, with the expected respiratory compensation",
  "metabolic-alkalosis": "Metabolic alkalosis, with the expected respiratory compensation",
  "respiratory-acidosis-acute": "Acute respiratory acidosis",
  "respiratory-acidosis-chronic": "Chronic (compensated) respiratory acidosis",
  "respiratory-alkalosis-acute": "Acute respiratory alkalosis",
  "respiratory-alkalosis-chronic": "Chronic (compensated) respiratory alkalosis",
  "mixed-metabolic-acidosis-respiratory-acidosis": "Mixed: metabolic acidosis and respiratory acidosis",
  "mixed-metabolic-acidosis-respiratory-alkalosis": "Mixed: metabolic acidosis and respiratory alkalosis",
  "mixed-metabolic-alkalosis-respiratory-acidosis": "Mixed: metabolic alkalosis and respiratory acidosis",
  "mixed-metabolic-alkalosis-respiratory-alkalosis": "Mixed: metabolic alkalosis and respiratory alkalosis",
  inconsistent: "The values don't fit together",
};

/** The answers offered in practice, in the order shown. */
export const PRACTICE_LABELS: AbgLabel[] = [
  "normal",
  "metabolic-acidosis",
  "metabolic-alkalosis",
  "respiratory-acidosis-acute",
  "respiratory-acidosis-chronic",
  "respiratory-alkalosis-acute",
  "respiratory-alkalosis-chronic",
  "mixed-metabolic-acidosis-respiratory-acidosis",
  "mixed-metabolic-acidosis-respiratory-alkalosis",
  "mixed-metabolic-alkalosis-respiratory-acidosis",
  "mixed-metabolic-alkalosis-respiratory-alkalosis",
];

export type AbgStep = { title: string; text: string };

export type AbgInterpretation = {
  label: AbgLabel;
  steps: AbgStep[];
  anionGap?: { gap: number; corrected?: number; high: boolean; deltaRatio?: number };
  /** Extra notes, e.g. on oxygenation. */
  oxygen?: AbgStep;
};

const one = (n: number) => (Math.round(n * 10) / 10).toString();
const two = (n: number) => n.toFixed(2);

/** pH from bicarbonate and PaCO2 (Henderson–Hasselbalch). */
export function hendersonPH(hco3: number, paco2: number): number {
  return 6.1 + Math.log10(hco3 / (0.03 * paco2));
}

export const expectedPaco2MetabolicAcidosis = (hco3: number) => 1.5 * hco3 + 8; // Winter's formula
export const expectedPaco2MetabolicAlkalosis = (hco3: number) => 0.7 * hco3 + 21;
/** Expected bicarbonate for a respiratory disorder, acute and chronic. */
export function expectedHco3Respiratory(paco2: number): { acute: number; chronic: number } {
  const tens = (paco2 - 40) / 10;
  return tens >= 0
    ? { acute: 24 + 1 * tens, chronic: 24 + 3.5 * tens }
    : { acute: 24 + 2 * tens, chronic: 24 + 5 * tens };
}

/** The anion gap, with an albumin-corrected value when albumin is known. */
export function anionGap(na: number, cl: number, hco3: number, albumin?: number) {
  const gap = na - (cl + hco3);
  const corrected = albumin === undefined ? undefined : gap + 0.25 * (40 - albumin);
  return { gap, corrected };
}

/** Whether a set of values is in a range a person could have, to catch typing errors. */
export function abgInputProblems(input: AbgInput): string[] {
  const problems: string[] = [];
  const check = (ok: boolean, text: string) => ok || problems.push(text);
  check(Number.isFinite(input.pH) && input.pH >= 6.5 && input.pH <= 8, "pH should be between 6.5 and 8.0.");
  check(
    Number.isFinite(input.paco2) && input.paco2 >= 5 && input.paco2 <= 200,
    "PaCO2 should be between 0.7 and 26 kPa (5 and 200 mmHg).",
  );
  check(Number.isFinite(input.hco3) && input.hco3 >= 1 && input.hco3 <= 80, "Bicarbonate should be between 1 and 80 mmol/L.");
  if (input.pao2 !== undefined)
    check(input.pao2 > 0 && input.pao2 <= 800, "PaO2 should be between 0 and 107 kPa (0 and 800 mmHg).");
  if (input.fio2 !== undefined) check(input.fio2 >= 0.21 && input.fio2 <= 1, "FiO2 should be between 21% and 100%.");
  if (input.na !== undefined) check(input.na >= 90 && input.na <= 200, "Sodium should be between 90 and 200 mmol/L.");
  if (input.cl !== undefined) check(input.cl >= 50 && input.cl <= 160, "Chloride should be between 50 and 160 mmol/L.");
  if (input.albumin !== undefined)
    check(input.albumin >= 5 && input.albumin <= 70, "Albumin should be between 5 and 70 g/L.");
  return problems;
}

type Side = "acid" | "alkali";

function compensationForMetabolic(kind: "acidosis" | "alkalosis", input: AbgInput, unit: PressureUnit) {
  const expected =
    kind === "acidosis" ? expectedPaco2MetabolicAcidosis(input.hco3) : expectedPaco2MetabolicAlkalosis(input.hco3);
  const low = expected - COMPENSATION_MARGIN;
  const high = expected + COMPENSATION_MARGIN;
  const rule =
    kind === "acidosis"
      ? "Winter's formula: expected PaCO2 = 1.5 × HCO3 + 8 (± 2) mmHg"
      : "expected PaCO2 = 0.7 × HCO3 + 21 (± 2) mmHg";
  const range = `${formatPressure(low, unit)} to ${formatPressure(high, unit)}`;
  const measured = formatPressure(input.paco2, unit);
  let extra: "respiratory-acidosis" | "respiratory-alkalosis" | null = null;
  let verdict: string;
  if (input.paco2 > high) {
    extra = "respiratory-acidosis";
    verdict = `The PaCO2 (${measured}) is higher than expected (${range}), so there's a respiratory acidosis too.`;
  } else if (input.paco2 < low) {
    extra = "respiratory-alkalosis";
    verdict = `The PaCO2 (${measured}) is lower than expected (${range}), so there's a respiratory alkalosis too.`;
  } else {
    verdict = `The PaCO2 (${measured}) is within the expected ${range}: the lungs are compensating as expected.`;
  }
  return { extra, step: { title: "Is it compensated as expected?", text: `By ${rule}. ${verdict}` } };
}

function compensationForRespiratory(kind: "acidosis" | "alkalosis", input: AbgInput) {
  const { acute, chronic } = expectedHco3Respiratory(input.paco2);
  const rule =
    kind === "acidosis"
      ? "For every 10 mmHg (1.3 kPa) the PaCO2 is above 40, bicarbonate rises by about 1 if acute and 3.5 if chronic"
      : "For every 10 mmHg (1.3 kPa) the PaCO2 is below 40, bicarbonate falls by about 2 if acute and 5 if chronic";
  const lo = Math.min(acute, chronic) - COMPENSATION_MARGIN;
  const hi = Math.max(acute, chronic) + COMPENSATION_MARGIN;
  const expected = `expected bicarbonate about ${one(acute)} if acute, ${one(chronic)} if chronic`;
  let extra: "metabolic-acidosis" | "metabolic-alkalosis" | null = null;
  let timing: "acute" | "chronic" = "acute";
  let verdict: string;
  if (input.hco3 > hi) {
    extra = "metabolic-alkalosis";
    verdict = `The bicarbonate (${one(input.hco3)}) is higher than even chronic compensation explains, so there's a metabolic alkalosis too.`;
  } else if (input.hco3 < lo) {
    extra = "metabolic-acidosis";
    verdict = `The bicarbonate (${one(input.hco3)}) is lower than even acute compensation explains, so there's a metabolic acidosis too.`;
  } else {
    const distAcute = Math.abs(input.hco3 - acute);
    const distChronic = Math.abs(input.hco3 - chronic);
    timing = distAcute <= distChronic ? "acute" : "chronic";
    const between = Math.abs(distAcute - distChronic) < Math.abs(acute - chronic) / 3;
    verdict =
      `The bicarbonate (${one(input.hco3)}) is closest to the ${timing} value, so this looks ${timing}.` +
      (between ? " It sits between the two, so it could also be acute-on-chronic, or still compensating." : "");
  }
  return {
    extra,
    timing,
    step: { title: "Is it acute or chronic?", text: `${rule} (${expected}). ${verdict}` },
  };
}

/** Interpret a gas step by step. Values must be in mmHg and mmol/L; `unit` is only how pressures are written. */
export function interpretAbg(input: AbgInput, unit: PressureUnit = "kPa"): AbgInterpretation {
  const steps: AbgStep[] = [];
  const { pH, paco2, hco3 } = input;

  // 1. pH
  const pHState = pH < NORMAL.pH[0] ? "acidaemia" : pH > NORMAL.pH[1] ? "alkalaemia" : "normal";
  steps.push({
    title: "Look at the pH",
    text:
      pHState === "acidaemia"
        ? `pH ${two(pH)} is below ${NORMAL.pH[0]}: acidaemia.`
        : pHState === "alkalaemia"
          ? `pH ${two(pH)} is above ${NORMAL.pH[1]}: alkalaemia.`
          : `pH ${two(pH)} is within ${NORMAL.pH[0]} to ${NORMAL.pH[1]}.` +
            (pH === 7.4 ? "" : ` It's on the ${pH < 7.4 ? "acid" : "alkaline"} side of 7.40.`),
  });

  // 2. Which values are abnormal, and in which direction
  const respAcid = paco2 > NORMAL.paco2[1];
  const respAlk = paco2 < NORMAL.paco2[0];
  const metAcid = hco3 < NORMAL.hco3[0];
  const metAlk = hco3 > NORMAL.hco3[1];
  const co2Text = respAcid ? "high (respiratory acidosis)" : respAlk ? "low (respiratory alkalosis)" : "normal";
  const hco3Text = metAcid ? "low (metabolic acidosis)" : metAlk ? "high (metabolic alkalosis)" : "normal";
  steps.push({
    title: "Look at the PaCO2 and bicarbonate",
    text:
      `PaCO2 ${formatPressure(paco2, unit)} is ${co2Text} (normal ${formatPressure(NORMAL.paco2[0], unit)} to ` +
      `${formatPressure(NORMAL.paco2[1], unit)}). Bicarbonate ${one(hco3)} mmol/L is ${hco3Text} ` +
      `(normal ${NORMAL.hco3[0]} to ${NORMAL.hco3[1]}).`,
  });

  // Check the numbers agree with each other.
  const calculated = hendersonPH(hco3, paco2);
  const fits = Math.abs(calculated - pH) <= 0.05;
  if (!fits) {
    steps.push({
      title: "Check the numbers fit together",
      text:
        `From the PaCO2 and bicarbonate the pH should be about ${two(calculated)}, not ${two(pH)}. ` +
        "Check for a typing error, or a mix-up of units (kPa and mmHg). A venous sample also won't fit.",
    });
  }

  const finish = (label: AbgLabel): AbgInterpretation => {
    steps.push({ title: "Conclusion", text: `${LABEL_TEXT[label]}.` });
    const result: AbgInterpretation = { label, steps };
    addAnionGap(result, input, label);
    addOxygen(result, input, unit);
    return result;
  };

  if (!fits) return finish("inconsistent");
  if (pHState === "normal" && !respAcid && !respAlk && !metAcid && !metAlk) return finish("normal");

  // 3. The primary process: the abnormality that matches the side the pH is on.
  const side: Side = pHState === "acidaemia" ? "acid" : pHState === "alkalaemia" ? "alkali" : pH < 7.4 ? "acid" : "alkali";
  const resp = side === "acid" ? respAcid : respAlk;
  const met = side === "acid" ? metAcid : metAlk;
  if (resp && met) {
    steps.push({
      title: "Find the primary problem",
      text:
        side === "acid"
          ? "Both the PaCO2 and the bicarbonate are pushing the pH down, so both are primary problems."
          : "Both the PaCO2 and the bicarbonate are pushing the pH up, so both are primary problems.",
    });
    return finish(
      side === "acid" ? "mixed-metabolic-acidosis-respiratory-acidosis" : "mixed-metabolic-alkalosis-respiratory-alkalosis",
    );
  }
  if (!resp && !met) {
    steps.push({
      title: "Find the primary problem",
      text: `Nothing explains a pH on the ${side === "acid" ? "acid" : "alkaline"} side, so the values don't add up.`,
    });
    return finish("inconsistent");
  }

  if (met) {
    const kind = side === "acid" ? "acidosis" : "alkalosis";
    steps.push({
      title: "Find the primary problem",
      text: `The bicarbonate explains the pH, so the primary problem is a metabolic ${kind}.`,
    });
    const { extra, step } = compensationForMetabolic(kind, input, unit);
    steps.push(step);
    if (!extra) return finish(kind === "acidosis" ? "metabolic-acidosis" : "metabolic-alkalosis");
    return finish(`mixed-metabolic-${kind}-${extra}` as AbgLabel);
  }

  const kind = side === "acid" ? "acidosis" : "alkalosis";
  steps.push({
    title: "Find the primary problem",
    text: `The PaCO2 explains the pH, so the primary problem is a respiratory ${kind}.`,
  });
  const { extra, timing, step } = compensationForRespiratory(kind, input);
  steps.push(step);
  if (!extra) return finish(`respiratory-${kind}-${timing}` as AbgLabel);
  return finish(`mixed-${extra}-respiratory-${kind}` as AbgLabel);
}

function addAnionGap(result: AbgInterpretation, input: AbgInput, label: AbgLabel) {
  if (input.na === undefined || input.cl === undefined) return;
  const { gap, corrected } = anionGap(input.na, input.cl, input.hco3, input.albumin);
  const used = corrected ?? gap;
  const high = used > NORMAL.anionGapHigh;
  const hasMetAcid = label === "metabolic-acidosis" || label.startsWith("mixed-metabolic-acidosis");
  let text =
    `Anion gap = Na − (Cl + HCO3) = ${one(input.na)} − (${one(input.cl)} + ${one(input.hco3)}) = ${one(gap)} mmol/L.` +
    (corrected === undefined
      ? ""
      : ` Corrected for albumin (add 0.25 for every g/L below 40): ${one(corrected)} mmol/L.`) +
    ` Above about ${NORMAL.anionGapHigh} is high (without potassium; labs differ).`;
  let deltaRatio: number | undefined;
  if (hasMetAcid) {
    if (high && input.hco3 < 24) {
      deltaRatio = (used - NORMAL.anionGapHigh) / (24 - input.hco3);
      const meaning =
        deltaRatio < 0.4
          ? "under 0.4 suggests mostly a normal anion gap (hyperchloraemic) acidosis"
          : deltaRatio < 0.8
            ? "0.4 to 0.8 suggests a high and a normal anion gap acidosis together"
            : deltaRatio <= 2
              ? "0.8 to 2 fits a high anion gap acidosis on its own"
              : "over 2 suggests a metabolic alkalosis as well (or an existing raised bicarbonate)";
      text +=
        ` This is a high anion gap metabolic acidosis. Delta ratio = (gap − ${NORMAL.anionGapHigh}) ÷ (24 − HCO3) = ` +
        `${two(deltaRatio)}: ${meaning}.`;
    } else {
      text += high
        ? " The gap is high."
        : " This is a normal anion gap (hyperchloraemic) metabolic acidosis.";
    }
  } else if (high) {
    text += " A high gap without an acidosis can still mean a hidden metabolic acidosis.";
  }
  result.anionGap = { gap, corrected, high, deltaRatio };
  result.steps.push({ title: "Anion gap", text });
}

function addOxygen(result: AbgInterpretation, input: AbgInput, unit: PressureUnit) {
  if (input.pao2 === undefined) return;
  const pao2 = input.pao2;
  const fio2 = input.fio2;
  const onAir = fio2 === undefined || Math.abs(fio2 - 0.21) < 0.005;
  const parts: string[] = [];
  if (pao2 < NORMAL.pao2Failure) {
    const type = input.paco2 > NORMAL.paco2[1] ? "type 2 (with a high PaCO2)" : "type 1 (PaCO2 not raised)";
    parts.push(
      `PaO2 ${formatPressure(pao2, unit)} is below ${formatPressure(NORMAL.pao2Failure, unit)}: respiratory failure, ${type}.`,
    );
  } else if (onAir && pao2 < NORMAL.pao2Low) {
    parts.push(`PaO2 ${formatPressure(pao2, unit)} is low for someone breathing air (hypoxaemia).`);
  } else if (onAir) {
    parts.push(`PaO2 ${formatPressure(pao2, unit)} is fine for someone breathing air.`);
  } else {
    parts.push(`PaO2 ${formatPressure(pao2, unit)} on ${Math.round((fio2 ?? 0.21) * 100)}% oxygen.`);
  }
  if (fio2 !== undefined) {
    const alveolar = fio2 * (760 - 47) - input.paco2 / 0.8;
    const gradient = alveolar - pao2;
    const pf = pao2 / fio2;
    parts.push(
      `A–a gradient = PAO2 − PaO2 = ${formatPressure(alveolar, unit)} − ${formatPressure(pao2, unit)} = ` +
        `${formatPressure(gradient, unit)} (PAO2 = FiO2 × (760 − 47) − PaCO2 ÷ 0.8, at sea level). ` +
        "In a young adult breathing air it's normally under about 2 kPa (15 mmHg), and it rises with age and with more oxygen.",
    );
    parts.push(
      `PaO2/FiO2 ratio = ${formatPressure(pf, unit)}. Under 40 kPa (300 mmHg) shows a real problem getting oxygen into the blood.`,
    );
  } else if (!onAir) {
    parts.push("Enter the FiO2 to see the A–a gradient.");
  }
  result.oxygen = { title: "Oxygen", text: parts.join(" ") };
  result.steps.push(result.oxygen);
}

// ---------- Practice cases ----------

/** A small seeded random number generator (mulberry32), so cases can be tested and replayed. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type AbgCase = { input: AbgInput; answer: AbgLabel; scenario: string };

/** The kinds of case practice makes, each with how to make its numbers (mmHg, mmol/L). */
const MAKERS: { label: AbgLabel; make: (r: () => number) => { paco2: number; hco3: number } }[] = [
  { label: "normal", make: (r) => ({ hco3: between(r, 23, 25), paco2: between(r, 38, 42) }) },
  {
    label: "metabolic-acidosis",
    make: (r) => {
      const hco3 = between(r, 6, 18);
      return { hco3, paco2: expectedPaco2MetabolicAcidosis(hco3) + between(r, -1, 1) };
    },
  },
  {
    label: "metabolic-alkalosis",
    make: (r) => {
      const hco3 = between(r, 30, 42);
      return { hco3, paco2: expectedPaco2MetabolicAlkalosis(hco3) + between(r, -1, 1) };
    },
  },
  {
    label: "respiratory-acidosis-acute",
    make: (r) => {
      const paco2 = between(r, 55, 85);
      return { paco2, hco3: expectedHco3Respiratory(paco2).acute + between(r, -0.5, 0.5) };
    },
  },
  {
    label: "respiratory-acidosis-chronic",
    make: (r) => {
      const paco2 = between(r, 55, 80);
      return { paco2, hco3: expectedHco3Respiratory(paco2).chronic + between(r, -1, 1) };
    },
  },
  {
    label: "respiratory-alkalosis-acute",
    make: (r) => {
      const paco2 = between(r, 20, 30);
      return { paco2, hco3: expectedHco3Respiratory(paco2).acute + between(r, -0.5, 0.5) };
    },
  },
  {
    label: "respiratory-alkalosis-chronic",
    make: (r) => {
      const paco2 = between(r, 20, 30);
      return { paco2, hco3: expectedHco3Respiratory(paco2).chronic + between(r, -1, 1) };
    },
  },
  {
    label: "mixed-metabolic-acidosis-respiratory-acidosis",
    make: (r) => {
      const hco3 = between(r, 10, 19);
      return { hco3, paco2: expectedPaco2MetabolicAcidosis(hco3) + between(r, 6, 20) };
    },
  },
  {
    label: "mixed-metabolic-acidosis-respiratory-alkalosis",
    make: (r) => {
      const hco3 = between(r, 8, 16);
      return { hco3, paco2: expectedPaco2MetabolicAcidosis(hco3) - between(r, 4, 8) };
    },
  },
  {
    label: "mixed-metabolic-alkalosis-respiratory-acidosis",
    make: (r) => {
      const paco2 = between(r, 55, 75);
      return { paco2, hco3: expectedHco3Respiratory(paco2).chronic + between(r, 5, 10) };
    },
  },
  {
    label: "mixed-metabolic-alkalosis-respiratory-alkalosis",
    make: (r) => {
      const paco2 = between(r, 25, 32);
      return { paco2, hco3: between(r, 29, 34) };
    },
  },
];

const SCENARIOS: Partial<Record<AbgLabel, string[]>> = {
  normal: ["A healthy volunteer having a routine sample taken for teaching."],
  "metabolic-acidosis": [
    "A 19-year-old with type 1 diabetes, vomiting and breathing deeply.",
    "A 70-year-old with severe diarrhoea for five days.",
    "A 55-year-old in septic shock.",
  ],
  "metabolic-alkalosis": ["A 30-year-old who has been vomiting for several days.", "A 75-year-old recently started on a loop diuretic."],
  "respiratory-acidosis-acute": ["A 22-year-old found drowsy after an opioid overdose.", "A 60-year-old just after a long anaesthetic, slow to wake."],
  "respiratory-acidosis-chronic": ["A 68-year-old with long-standing severe COPD, seen in clinic and well."],
  "respiratory-alkalosis-acute": ["A 25-year-old having a panic attack.", "A 40-year-old with sudden chest pain and breathlessness."],
  "respiratory-alkalosis-chronic": ["A 35-year-old who has lived at high altitude for several months."],
  "mixed-metabolic-acidosis-respiratory-acidosis": ["A 65-year-old brought in after a cardiac arrest."],
  "mixed-metabolic-acidosis-respiratory-alkalosis": ["A 45-year-old who took a large overdose of aspirin some hours ago."],
  "mixed-metabolic-alkalosis-respiratory-acidosis": ["A 72-year-old with COPD, now on high-dose diuretics for heart failure."],
  "mixed-metabolic-alkalosis-respiratory-alkalosis": ["A 50-year-old with liver cirrhosis who has been vomiting."],
};

function between(r: () => number, lo: number, hi: number) {
  return lo + (hi - lo) * r();
}
function pick<T>(r: () => number, list: T[]): T {
  return list[Math.floor(r() * list.length)];
}

/**
 * Make a practice case. The numbers are rounded as a lab would print them (in the chosen
 * unit) and kept only if the interpreter, reading those printed numbers, gives the
 * intended answer, so the answer always matches the worked explanation.
 */
export function makeAbgCase(seed: number, unit: PressureUnit = "kPa", only?: AbgLabel): AbgCase {
  const r = seededRandom(seed);
  for (let attempt = 0; attempt < 200; attempt++) {
    const maker = only ? MAKERS.find((m) => m.label === only)! : pick(r, MAKERS);
    const raw = maker.make(r);
    const paco2 = unit === "kPa" ? toMmHg(Math.round(fromMmHg(raw.paco2, "kPa") * 10) / 10, "kPa") : Math.round(raw.paco2);
    const hco3 = Math.round(raw.hco3 * 10) / 10;
    const pH = Math.round(hendersonPH(hco3, paco2) * 100) / 100;
    const na = Math.round(between(r, 134, 145));
    const isMetAcid = maker.label === "metabolic-acidosis" || maker.label.startsWith("mixed-metabolic-acidosis");
    const gap = isMetAcid && r() < 0.6 ? Math.round(between(r, 18, 30)) : Math.round(between(r, 8, 12));
    const input: AbgInput = { pH, paco2, hco3, na, cl: Math.round(na - hco3 - gap) };
    if (interpretAbg(input, unit).label === maker.label) {
      return { input, answer: maker.label, scenario: pick(r, SCENARIOS[maker.label] ?? [""]) };
    }
  }
  // Practically unreachable (the tests check every kind); fall back to a plain normal gas.
  return { input: { pH: 7.4, paco2: 40, hco3: 24, na: 140, cl: 106 }, answer: "normal", scenario: SCENARIOS.normal![0] };
}

/** A number typed into a box, or undefined if the box was left empty. NaN means unreadable. */
export function parseNumberField(raw: string): number | undefined {
  const t = raw.trim().replace(",", ".");
  if (t === "") return undefined;
  return /^-?\d*\.?\d+$/.test(t) ? Number(t) : Number.NaN;
}
