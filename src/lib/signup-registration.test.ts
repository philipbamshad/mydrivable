import { describe, expect, it } from "vitest";
import { registrationDecision } from "./signup-registration";

describe("CompleteRegistration deduplication", () => {
  it("shares one new event between browser and permitted server delivery", () => {
    expect(registrationDecision(null, "event-1", true)).toEqual({ registered: true, browserEvent: true, shouldSend: true, blocked: false });
  });

  it("does not fire either copy again after confirmed delivery", () => {
    expect(registrationDecision({ signup_event_id: "event-1", signup_event_status: "sent" }, "event-1", true)).toEqual({ registered: true, browserEvent: false, shouldSend: false, blocked: false });
  });

  it("retries only the server copy after a failed send", () => {
    expect(registrationDecision({ signup_event_id: "event-1", signup_event_status: "pending" }, "event-1", true)).toEqual({ registered: true, browserEvent: false, shouldSend: true, blocked: false });
  });

  it("never sends or later replays a signup blocked by consent", () => {
    expect(registrationDecision(null, "event-1", false)).toEqual({ registered: true, browserEvent: true, shouldSend: false, blocked: true });
    expect(registrationDecision({ signup_event_id: "event-1", signup_event_status: "consent_blocked" }, "event-1", true)).toEqual({ registered: true, browserEvent: false, shouldSend: false, blocked: true });
  });

  it("does not replace an account's existing registration event", () => {


    expect(registrationDecision({ signup_event_id: "event-1", signup_event_status: "sent" }, "event-2", true).registered).toBe(false);
  });
});
