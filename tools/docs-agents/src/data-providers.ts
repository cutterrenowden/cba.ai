/**
 * Data providers produce deterministic context blocks that the runner appends
 * to an agent's prompt. Registry entries opt in via their `dataProvider` id.
 * A provider failure must not kill the run; the agent falls back to its
 * source URLs and is told the snapshot was unavailable.
 */
import { fetchPricingSnapshot, renderSnapshotForPrompt } from "./pricing.js";

const providers: Record<string, () => Promise<string>> = {
  "openrouter-pricing": async () => renderSnapshotForPrompt(await fetchPricingSnapshot()),
};

export async function dataProviderOutput(id: string): Promise<string> {
  const provider = providers[id];
  if (!provider) throw new Error(`Unknown data provider "${id}". Known: ${Object.keys(providers).join(", ")}`);
  try {
    return await provider();
  } catch (err) {
    return [
      "# Normalized pricing snapshot",
      `The deterministic data fetch failed this run: ${err instanceof Error ? err.message : String(err)}.`,
      "Fall back to the source URLs listed below, and lower `confidence` for any value you cannot verify.",
    ].join("\n\n");
  }
}
