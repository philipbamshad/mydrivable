import { expect, it } from "vitest";
import { buildMetaEvent } from "./meta-capi.server";

it("sends only technical fields, the shared event ID and Pro purchase values", () => {
  const e = buildMetaEvent("Purchase", "cs_test_123", { ip: "1.2.3.4", userAgent: "UA", fbp: "fb.1.1.2" }, { value: 24, currency: "USD", content_name: "Drivable Pro" }, 1700000000);
  expect(e.event_id).toBe("cs_test_123");
  expect(Object.keys(e.user_data).sort()).toEqual(["client_ip_address", "client_user_agent", "fbp"]);
  expect(e.custom_data).toEqual({ value: 24, currency: "USD", content_name: "Drivable Pro" });
});

it("sends a deduplicated registration with technical fields only", () => {
  const e = buildMetaEvent("CompleteRegistration", "signup-event-1", {
    ip: "1.2.3.4", userAgent: "UA", fbp: "fb.1.1.2", fbc: "fb.1.1700000000.click-1", sourceUrl: "https://mydrivable.com/",
  }, { content_name: "signup", status: true }, 1700000000);
  expect(e).toMatchObject({ event_name: "CompleteRegistration", event_id: "signup-event-1", event_time: 1700000000, action_source: "website", event_source_url: "https://mydrivable.com/" });
  expect(Object.keys(e.user_data).sort()).toEqual(["client_ip_address", "client_user_agent", "fbc", "fbp"]);
  expect(e.custom_data).toEqual({ content_name: "signup", status: true });
  expect(e.user_data).not.toHaveProperty("em");
  expect(e.user_data).not.toHaveProperty("ph");
  expect(e.user_data).not.toHaveProperty("external_id");
  expect(e.user_data).not.toHaveProperty("age");
});
