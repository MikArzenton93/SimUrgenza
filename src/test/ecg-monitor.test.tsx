import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { VitalsMonitor } from "../components/simulation/vitals-monitor";
import { buildEcgTrace } from "../lib/ecg-trace";

const sinusWaves = { ecg: buildEcgTrace("Sinusale", 80), pleth: null };

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("Controllo della traccia ECG", () => {
  it("non parte automaticamente con preferenza per movimento ridotto", () => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    vi.spyOn(window, "matchMedia").mockReturnValue({ ...media, matches: true });
    render(<VitalsMonitor vitals={{ heartRate: 80 }} waves={sinusWaves} minutes={0} />);
    expect(screen.getByRole("button", { name: "Avvia traccia" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Avvia traccia" }));
    expect(screen.getByRole("button", { name: "Ferma traccia" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Ferma traccia" }));
    expect(screen.getByRole("button", { name: "Avvia traccia" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Traccia ECG simulata" }).querySelector("path")).toHaveStyle({ animationName: "none", strokeDashoffset: "0" });
  });

  it("togliere la traccia ECG la rimuove dal monitor", () => {
    const { rerender } = render(<VitalsMonitor vitals={{ heartRate: 80 }} waves={sinusWaves} minutes={0} />);
    expect(screen.getByRole("img", { name: "Traccia ECG simulata" })).toBeInTheDocument();
    rerender(<VitalsMonitor vitals={{ heartRate: 80 }} waves={{ ecg: null, pleth: null }} minutes={0} />);
    expect(screen.queryByRole("img", { name: "Traccia ECG simulata" })).not.toBeInTheDocument();
  });
});