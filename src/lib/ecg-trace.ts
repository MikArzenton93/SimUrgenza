/** Educational single-lead reconstruction, never digitisation of a diagnostic ECG image.
 * Morphology references: https://litfl.com/ecg-rhythm-evaluation/ and its rhythm library.
 * Only the explicitly revealed rhythm and heart rate may be passed by trainee UI.
 */
export type EcgRhythm = "sinus" | "af" | "flutter" | "svt" | "vt" | "vf" | "asystole";
export interface EcgProfile {
  rhythm: EcgRhythm;
  wide: boolean;
  st: number;
  invertedT: boolean;
  irregular: boolean;
}

export function ecgProfile(description: string | undefined): EcgProfile | null {
  if (!description?.trim()) return null;
  // Negated clauses must not select an arrhythmia or invent ST/T findings.
  const text = description.toLowerCase().replace(/\b(?:senza|assenza di|non presenta|non evidenza di|no)\s+[^,;.]+/g, "");
  let rhythm: EcgRhythm;
  if (/asistoli|asystol/.test(text)) rhythm = "asystole";
  else if (/fibrillazione ventricolare|ventricular fibrillation|\bfv\b|\bvf\b/.test(text)) rhythm = "vf";
  else if (/torsione|polimorf|blocco.*(?:iii|3|terzo|completo)|pacemaker|stimolat/.test(text)) return null;
  else if (/tachicardia ventricolare|ventricular tachycardia|\btv\b|\bvt\b/.test(text)) rhythm = "vt";
  else if (/fibrillazione atriale|atrial fibrillation|\bfa\b|\baf\b/.test(text)) rhythm = "af";
  else if (/flutter/.test(text)) rhythm = "flutter";
  else if (/sopraventricolare|supraventricular|\btsv\b|\bsvt\b|avnrt|avrt/.test(text)) rhythm = "svt";
  else if (/sinusal|sinus rhythm/.test(text)) rhythm = "sinus";
  else return null;
  // Ignore negated findings; never infer ST changes from a diagnosis such as STEMI.
  const positive = text;
  return {
    rhythm,
    wide: rhythm === "vt" || /qrs (?:largo|larghi|ampio|ampi)|blocco di branca|bundle branch/.test(positive),
    st: /sopraslivell|st elevation/.test(positive) ? 0.18 : /sottoslivell|st depression/.test(positive) ? -0.12 : 0,
    invertedT: /(?:t|onde t) (?:invertit|negativ)|inversione (?:delle )?onde t|inverted t/.test(positive),
    irregular: rhythm === "af" || /irregolar|variable conduction/.test(positive),
  };
}

export const ECG_SECONDS = 6;
const irregularIntervals = [0.72, 1.28, 0.87, 1.15, 0.63, 1.35] as const;
const gaussian = (t: number, center: number, width: number) => Math.exp(-0.5 * ((t - center) / width) ** 2);

export function ecgBeatTimes(profile: EcgProfile, heartRate: number): number[] {
  if (!Number.isFinite(heartRate) || heartRate <= 0 || profile.rhythm === "vf" || profile.rhythm === "asystole") return [];
  const interval = 60 / Math.min(300, Math.max(10, heartRate));
  const beats: number[] = [];
  let time = 0.4;
  for (let index = 0; time < ECG_SECONDS; index++) {
    beats.push(time);
    time += interval * (profile.irregular ? (irregularIntervals[index % irregularIntervals.length] ?? 1) : 1);
  }
  return beats;
}

export function ecgAmplitude(profile: EcgProfile, beats: number[], time: number): number {
  if (profile.rhythm === "asystole") return 0;
  if (profile.rhythm === "vf") return (0.24 + 0.12 * Math.sin(time * 2.7)) * (Math.sin(time * 31) + 0.45 * Math.sin(time * 53 + 0.7) + 0.28 * Math.sin(time * 79));
  let value = profile.rhythm === "af" ? 0.025 * (Math.sin(time * 43) + Math.sin(time * 67)) : 0;
  if (profile.rhythm === "flutter") value = -0.12 * (2 * ((time * 5) % 1) - 1);
  for (const beat of beats) {
    const t = time - beat;
    const width = profile.wide ? 0.035 : 0.011;
    if (profile.rhythm === "sinus") value += 0.12 * gaussian(t, -0.16, 0.025);
    value += -0.13 * gaussian(t, -width * 1.8, width * 0.65) + 0.9 * gaussian(t, 0, width) - 0.25 * gaussian(t, width * 2, width * 0.8);
    if (t > 0.07 && t < 0.22) value += profile.st * Math.sin(Math.PI * (t - 0.07) / 0.15);
    value += (profile.invertedT || profile.rhythm === "vt" ? -0.22 : 0.24) * gaussian(t, 0.27, 0.055);
  }
  return value;
}

export function buildEcgTrace(description: string | undefined, heartRate: number | undefined): string | null {
  const profile = ecgProfile(description);
  if (!profile) return null;
  // A hidden/zero rate must not silently become a normal sinus rhythm.
  if (profile.rhythm !== "vf" && profile.rhythm !== "asystole" && (heartRate === undefined || !Number.isFinite(heartRate) || heartRate <= 0)) return null;
  const beats = ecgBeatTimes(profile, heartRate ?? 0);
  return Array.from({ length: 1201 }, (_, index) => {
    const x = index / 2;
    const y = 35 - ecgAmplitude(profile, beats, x / 100) * 26;
    return `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(2)}`;
  }).join(" ");
}