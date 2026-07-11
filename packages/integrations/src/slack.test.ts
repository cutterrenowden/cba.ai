import { describe, expect, it } from "vitest";
import { getProvider } from "./providers";

describe("slack mock provider", () => {
  it("connects, notifies, and disconnects", async () => {
    const slack = getProvider("slack");
    const connected = await slack.connect({
      credentials: { botToken: "xoxb-mock", channel: "#cba" },
    });
    expect(connected.status).toBe("connected");

    const note = await slack.notify?.({
      eventType: "analysis_completed",
      title: "Analysis complete",
      summary: "Review required",
      deepLink: "http://localhost:3000/recommendations/abc",
    });
    expect(note?.success).toBe(true);
    expect(note?.payload.redacted).toBe(true);

    const disconnected = await slack.disconnect();
    expect(disconnected.status).toBe("disconnected");
  });
});
