import { describe, expect, it } from "vitest";
import { actionValue, attributionLabel, cost, dateWindow, metricsFromInsight, parseAdsRange, rate, totalMetrics } from "./ads-dashboard";

const insight = {
  impressions: "1000",
  reach: "800",
  clicks: "80",
  inline_link_clicks: "40",
  spend: "24.50",
  actions: [
    { action_type: "landing_page_view", value: "30" },
    { action_type: "offsite_conversion.fb_pixel_complete_registration", value: "4" },
    { action_type: "complete_registration", value: "4" },
    { action_type: "offsite_conversion.fb_pixel_purchase", value: "1" },
  ],
};

describe("ads dashboard reporting rules", () => {
  it("defaults to seven days and accepts only supported ranges", () => {
    expect(parseAdsRange(undefined)).toBe(7);
    expect(parseAdsRange(30)).toBe(30);
    expect(parseAdsRange(90)).toBe(90);
    expect(parseAdsRange(365)).toBe(7);
  });

  it("uses inclusive account-local calendar dates", () => {
    expect(dateWindow(7, new Date("2026-12-02T02:14:52Z"), "America/Los_Angeles"))
      .toEqual({ start: "2026-11-25", end: "2026-12-01" });
    expect(dateWindow(30, new Date("2026-12-02T02:14:52Z"), "America/Los_Angeles"))
      .toEqual({ start: "2026-11-02", end: "2026-12-01" });
  });

  it("selects the pixel signup action without double-counting aliases", () => {
    expect(actionValue(insight.actions, ["offsite_conversion.fb_pixel_complete_registration", "complete_registration"])).toBe(4);
    expect(metricsFromInsight(insight).signups).toBe(4);
  });

  it("keeps conversions unavailable when the campaign goal is not verified", () => {
    expect(metricsFromInsight(insight, false).signups).toBeNull();
    expect(metricsFromInsight(insight, false).purchases).toBeNull();
  });

  it("treats a complete empty report as no recorded delivery", () => {
    expect(totalMetrics([])).toEqual({ impressions: 0, reach: 0, allClicks: 0, clicks: 0, landingPageViews: 0, signups: 0, purchases: 0, spend: 0 });
  });

  it("calculates journey rates and avoids divide-by-zero results", () => {
    expect(rate(40, 1000)).toBe(4);
    expect(rate(4, 40)).toBe(10);
    expect(rate(0, 0)).toBeNull();
    expect(cost(24, 4)).toBe(6);
    expect(cost(24, 0)).toBeNull();
  });

  it("labels only known attribution windows", () => {
    expect(attributionLabel([{ event_type: "CLICK_THROUGH", window_days: 7 }, { event_type: "VIEW_THROUGH", window_days: 1 }, { event_type: "ENGAGED_VIDEO_VIEW", window_days: 1 }]))
      .toBe("7-day click · 1-day view");
  });
});
