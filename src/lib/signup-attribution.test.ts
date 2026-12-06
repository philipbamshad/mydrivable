import { describe, expect, it } from "vitest";
import { attributionFromSearch, metaFbcFromClick, safeSignupSourceUrl } from "./signup-attribution";

describe("signup attribution", () => {
  it("captures every requested campaign parameter from the landing URL", () => {
    expect(attributionFromSearch(
      "?utm_source=facebook&utm_medium=paid&utm_campaign=teen_permit&utm_content=video_a&fbclid=click-123",
      "https://mydrivable.com/?utm_source=facebook&email=private@example.com",
    )).toEqual({
      utmSource: "facebook",
      utmMedium: "paid",
      utmCampaign: "teen_permit",
      utmContent: "video_a",
      fbclid: "click-123",
      landingUrl: "https://mydrivable.com/",
    });
  });

  it("builds Meta fbc from the saved click and signup timestamp", () => {
    expect(metaFbcFromClick("click-123", 1760000000)).toBe("fb.1.1760000000.click-123");
    expect(metaFbcFromClick(null, 1760000000)).toBeNull();
  });

  it("removes query strings and fragments from the event source URL", () => {
    expect(safeSignupSourceUrl("https://mydrivable.com/auth?email=teen@example.com#signup")).toBe("https://mydrivable.com/auth");
    expect(safeSignupSourceUrl("javascript:alert(1)")).toBeNull();
  });
});
