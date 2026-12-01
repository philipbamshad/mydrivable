import { expect, it } from "vitest";
import { buildMetaEvent } from "./meta-capi.server";

it("sends only technical fields, the shared event ID and Pro purchase values", () => {
  const e = buildMetaEvent("Purchase", "cs_test_123", { ip: "1.2.3.4", userAgent: "UA", fbp: "fb.1.1.2" }, { value: 24, currency: "USD", content_name: "Drivable Pro" }, 1700000000);
  expect(e.event_id).toBe("cs_test_123");
  expect(Object.keys(e.user_data).sort()).toEqual(["client_ip_address", "client_user_agent", "fbp"]);
  expect(e.custom_data).toEqual({ value: 24, currency: "USD", content_name: "Drivable Pro" });
});
