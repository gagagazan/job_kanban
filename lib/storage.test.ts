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

  it("restores a previously exported snapshot", () => {
    const defaults = getDefaultState();
    const bundle = createExportBundle(defaults);
    replacePersistedState(bundle);

    const restored = loadAppState();
    expect(restored.cards[0]?.company).toBe(defaults.cards[0]?.company);
    expect(restored.preferences.theme).toBe(defaults.preferences.theme);
  });

  it("validates imported JSON and throws on incompatible shape", () => {
    expect(() => parseImportText('{"meta":{"version":"2"}}')).toThrow();
  });
});
