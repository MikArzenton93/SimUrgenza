import { ECG_SECONDS, ecgBeatTimes, ecgProfile, type EcgProfile } from "./ecg-trace";

/** Curve didattiche del monitor (pletismografia e capnografia), costruite solo dai valori rivelati. */

const WIDTH = 600;
const POINTS = 601;
const REGULAR: EcgProfile = { rhythm: "sinus", wide: false, st: 0, invertedT: false, irregular: false };

function toPath(valueAt: (seconds: number) => number): string {
  return Array.from({ length: POINTS }, (_, index) => {
    const x = (index / (POINTS - 1)) * WIDTH;
    const value = Math.min(1, Math.max(0, valueAt((index / (POINTS - 1)) * ECG_SECONDS)));
    return `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${(62 - value * 54).toFixed(2)}`;
  }).join(" ");
}

/** Onda pletismografica: un polso per battito; piatta senza circolo. Null se la FC non è nota. */
export function buildPlethTrace(rhythm: string | undefined, heartRate: number | undefined): string | null {
  if (heartRate === undefined || !Number.isFinite(heartRate)) return null;
  const profile = ecgProfile(rhythm) ?? REGULAR;
  const beats = heartRate > 0 ? ecgBeatTimes(profile, heartRate) : [];
  return toPath((time) => {
    let value = 0.08;
    for (const beat of beats) {
      const t = time - beat - 0.18;
      if (t < 0 || t > 0.9) continue;
      // Salita rapida, discesa lenta con incisura dicrota.
      value += 0.8 * Math.exp(-0.5 * ((t - 0.1) / 0.06) ** 2) + 0.3 * Math.exp(-0.5 * ((t - 0.32) / 0.09) ** 2);
    }
    return value;
  });
}

/** Capnogramma: un plateau espiratorio per atto, alto in proporzione all'etCO₂ (scala 0-60 mmHg). */
export function buildCapnogram(respiratoryRate: number | undefined, etco2: number | undefined): string | null {
  if (respiratoryRate === undefined || etco2 === undefined) return null;
  if (!Number.isFinite(respiratoryRate) || !Number.isFinite(etco2)) return null;
  const height = Math.min(1, Math.max(0, etco2 / 60));
  if (respiratoryRate <= 0 || height === 0) return toPath(() => 0);
  const period = 60 / Math.min(60, respiratoryRate);
  return toPath((time) => {
    const phase = ((time + period * 0.2) % period) / period;
    if (phase < 0.08) return height * (phase / 0.08) * 0.9;
    if (phase < 0.45) return height * (0.9 + 0.1 * ((phase - 0.08) / 0.37));
    if (phase < 0.52) return height * (1 - (phase - 0.45) / 0.07);
    return 0;
  });
}
