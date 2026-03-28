export const SHARIAH_RULESET = {
  version: "0.1.0",
  status: "draft",
  assetClass: "listed_equities",
  notes: [
    "This is an initial contract for the screening engine, not a final compliance standard.",
    "Rule thresholds and interpretations must be finalized before real trading."
  ],
  screeningAreas: [
    {
      id: "business-activity",
      status: "planned",
      description: "Exclude issuers with prohibited primary business activities or revenue exposure."
    },
    {
      id: "financial-ratios",
      status: "planned",
      description: "Apply financial screening ratios to debt, cash, and receivables."
    },
    {
      id: "purification",
      status: "planned",
      description: "Track non-compliant income components for future purification workflows."
    }
  ]
};

