import { describe, expect, it } from "vitest";
import { createSimulationSession } from "./simulation-session";
import { SIMULATION_CLIPS } from "./simulation-clips";

describe("simulation session rules", () => {
  it("contains only the requested scenarios", () => {
    expect(SIMULATION_CLIPS.map((clip) => clip.id)).toEqual([
      "right-turn-on-green", "left-turn-green-arrow", "right-turn-on-red",
      "stop-sign-approach", "stop-sign-right-of-way", "lane-change",
      "pedestrian-crosswalk",
      "left-turn-solid-green",
      "flashing-red-light",
      "no-turn-on-red",
      "sim-flashing-yellow-arrow",
      "sim-school-bus",
      "sim-school-zone-crossing-guard",
      "sim-roundabout",
      "sim-ambulance-behind",
      "sim-dark-traffic-signal",
      "sim-yellow-light-far-back",
      "sim-bicyclist-bike-lane",
      "sim-pedestrian-crosswalk",
      "sim-blocked-intersection",
    ]);
  });

  it("shuffles clip order at each start without losing clips", () => {
    const first = createSimulationSession(SIMULATION_CLIPS, () => 0);
    const second = createSimulationSession(SIMULATION_CLIPS, () => 0.999);
    expect(first.map((clip) => clip.id)).not.toEqual(second.map((clip) => clip.id));
    expect(first.map((clip) => clip.id).sort()).toEqual(SIMULATION_CLIPS.map((clip) => clip.id).sort());
  });

  it("includes every authored scenario, including later additions, without a fixed limit", () => {
    const expanded = [...SIMULATION_CLIPS, { ...SIMULATION_CLIPS[0], id: "future-scenario" }];
    const session = createSimulationSession(expanded, () => 0.5);
    expect(session).toHaveLength(expanded.length);
    expect(session.map(clip => clip.id).sort()).toEqual(expanded.map(clip => clip.id).sort());
  });

  it("keeps the specified action order and original indices across starts", () => {
    for (const clip of createSimulationSession(SIMULATION_CLIPS, () => 0)) {
      const original = SIMULATION_CLIPS.find((source) => source.id === clip.id);
      expect(original).toBeDefined();
      expect(clip.actions.map((action) => action.id)).toEqual(original?.actions.map((action) => action.id));
      const correct = clip.actions.find((action) => action.id === clip.correctAction);
      expect(correct?.originalIndex).toBe(original?.actions.findIndex((action) => action.id === original.correctAction));
      expect(clip.actions.map((action) => action.originalIndex)).toEqual(clip.actions.map((_, index) => index));
    }
  });

  it("does not mutate the authored clips or choices", () => {
    const before = structuredClone(SIMULATION_CLIPS);
    createSimulationSession(SIMULATION_CLIPS, () => 0);
    expect(SIMULATION_CLIPS).toEqual(before);
  });

  it("uses the requested freeze points", () => {
    expect(SIMULATION_CLIPS.map((clip) => clip.pauseAt)).toEqual([3.5, 1.5, 2, 4.5, 4.5, 1.5, 1.0, 0.75, 1.3, 3, 1.6, 4.0, 3.6, 2.2, 3.0, 1.5, 1.7, 2.0, 4.0, 2.5]);
  });

  it.each([
    ["right-turn-on-green", ["go", "yield", "stop"], "go"],
    ["left-turn-green-arrow", ["go", "yield", "stop"], "go"],
    ["right-turn-on-red", ["go", "yield", "stop"], "stop"],
    ["stop-sign-approach", ["go", "yield", "stop"], "stop"],
    ["stop-sign-right-of-way", ["go", "yield", "stop"], "stop"],
    ["lane-change", ["go", "yield", "stop"], "yield"],
    ["pedestrian-crosswalk", ["go", "yield", "stop"], "stop"],
    ["left-turn-solid-green", ["go", "yield", "stop"], "yield"],
  ])("preserves authored actions and scoring for %s", (id, actions, correct) => {
    const clip = SIMULATION_CLIPS.find((source) => source.id === id);
    expect(clip?.actions.map((action) => action.id)).toEqual(actions);
    expect(clip?.correctAction).toBe(correct);
  });

  it("offers exactly three fixed actions with a valid correct action", () => {
    SIMULATION_CLIPS.forEach((clip) => {
      expect(clip.pauseAt).toBeGreaterThan(0);
      expect(clip.actions.length).toBe(3);
      expect(clip.actions.some((action) => action.id === clip.correctAction)).toBe(true);
    });
  });
  it.each([
    ["stop-sign-approach", ["stop", "yield"]],
    ["stop-sign-right-of-way", ["stop", "yield"]],
    ["right-turn-on-red", ["stop", "yield"]],
    ["lane-change", ["yield", "go"]],
    ["left-turn-green-arrow", ["go"]],
    ["right-turn-on-green", ["go"]],
    ["pedestrian-crosswalk", ["stop"]],
    ["left-turn-solid-green", ["yield"]],
    ["flashing-red-light", ["stop", "go"]],
    ["no-turn-on-red", ["stop"]],
    ["sim-flashing-yellow-arrow", ["yield"]],
    ["sim-school-bus", ["stop"]],
    ["sim-school-zone-crossing-guard", ["stop"]],
    ["sim-roundabout", ["yield"]],
    ["sim-ambulance-behind", ["yield"]],
    ["sim-dark-traffic-signal", ["stop"]],
    ["sim-yellow-light-far-back", ["stop"]],
    ["sim-bicyclist-bike-lane", ["yield"]],
    ["sim-pedestrian-crosswalk", ["stop"]],
    ["sim-blocked-intersection", ["stop"]],
  ])("uses the required steps for %s", (id, steps) => {
    expect(SIMULATION_CLIPS.find(clip => clip.id === id)?.steps).toEqual(steps);
  });
});