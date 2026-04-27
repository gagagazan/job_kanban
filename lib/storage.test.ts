import { beforeEach, describe, expect, it } from "vitest";

import { getDefaultState } from "@/lib/defaults";
import {
  createExportBundle,
  loadAppState,
  parseImportText,
  replacePersistedState,
} from "@/lib/storage";

describe("storage", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("returns defaults when browser storage is empty", () => {
    const state = loadAppState();
    const defaults = getDefaultState();

    expect(state.cards).toHaveLength(defaults.cards.length);
    expect(state.providers[0]?.name).toBe(defaults.providers[0]?.name);
  });

  it("uses ChatGPT, Gemini, Claude as the default provider order", () => {
    expect(getDefaultState().providers.map((provider) => provider.name)).toEqual([
      "ChatGPT",
      "Gemini",
      "Claude",
    ]);
  });

  it("uses ChatGPT for every default stage provider", () => {
    expect(getDefaultState().stages.every((stage) => stage.defaultProviderId === "chatgpt")).toBe(
      true,
    );
  });

  it("does not include takeaways placeholders in default prompt templates", () => {
    expect(
      getDefaultState().stages.every((stage) => !stage.promptTemplate.includes("{{takeaways}}")),
    ).toBe(true);
  });

  it("restores a previously exported snapshot", () => {
    const defaults = getDefaultState();
    const bundle = createExportBundle(defaults);
    replacePersistedState(bundle);

    const restored = loadAppState();
    expect(restored.cards[0]?.company).toBe(defaults.cards[0]?.company);
    expect(restored.preferences.theme).toBe(defaults.preferences.theme);
  });

  it("strips legacy stage enabled flags from storage and exports", () => {
    const defaults = getDefaultState();

    window.localStorage.setItem(
      "job-kanban.stages",
      JSON.stringify(
        defaults.stages.map((stage) => ({
          ...stage,
          enabled: false,
        })),
      ),
    );

    const restored = loadAppState();
    const bundle = createExportBundle(restored);

    expect(restored.stages.some((stage) => "enabled" in stage)).toBe(false);
    expect(bundle.stages.some((stage) => "enabled" in stage)).toBe(false);
  });

  it("imports legacy snapshots that still contain stage enabled flags", () => {
    const defaults = getDefaultState();
    const legacyBundle = createExportBundle(defaults);
    const parsed = parseImportText(
      JSON.stringify({
        ...legacyBundle,
        stages: legacyBundle.stages.map((stage) => ({
          ...stage,
          enabled: false,
        })),
      }),
    );

    expect(parsed.stages.some((stage) => "enabled" in stage)).toBe(false);
  });

  it("validates imported JSON and throws on incompatible shape", () => {
    expect(() => parseImportText('{"meta":{"version":"2"}}')).toThrow();
  });
});
