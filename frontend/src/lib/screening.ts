import type { ComplianceTone } from "@/types/app";
import type { ScreeningCheck, ScreeningRunRecord } from "@/types/shariah";

export function getComplianceTone(run: ScreeningRunRecord): ComplianceTone {
  if (!run.result.compliant || run.reviewDecision.status === "rejected") {
    return "non_compliant";
  }

  if (
    run.reviewDecision.status === "pending" ||
    !run.result.sourceCoverage.complete ||
    run.review.reviewDue
  ) {
    return "doubtful";
  }

  return "halal";
}

export function getComplianceLabel(tone: ComplianceTone) {
  switch (tone) {
    case "halal":
      return "Halal";
    case "doubtful":
      return "Doubtful";
    default:
      return "Non-Compliant";
  }
}

export function getScreeningHeadline(run: ScreeningRunRecord) {
  const tone = getComplianceTone(run);

  if (tone === "halal") {
    return "The issuer clears the current benchmark checks with complete evidence coverage.";
  }

  if (tone === "doubtful") {
    return "The issuer is provisionally acceptable, but the record still needs stronger review confidence.";
  }

  return "One or more business activity or financial ratio checks breach the benchmark threshold.";
}

export function getCheckCategory(checks: ScreeningCheck[], area: ScreeningCheck["area"]) {
  return checks.filter((check) => check.area === area);
}
