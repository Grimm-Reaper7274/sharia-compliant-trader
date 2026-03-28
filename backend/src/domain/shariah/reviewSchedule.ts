import { SHARIAH_RULESET } from "./ruleset.ts";
import type {
  ScreeningRunReviewMetadata,
  ScreeningRunReviewState
} from "./repository.ts";

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

export function buildScreeningReviewMetadata(
  asOfDate: string,
  now: Date
): ScreeningRunReviewMetadata {
  const asOfUtcDate = parseIsoDate(asOfDate);
  const nextReviewUtcDate = addUtcMonths(
    asOfUtcDate,
    SHARIAH_RULESET.reviewPolicy.intervalMonths
  );
  const todayUtcDate = startOfUtcDay(now);
  const nextReviewDay = startOfUtcDay(nextReviewUtcDate);
  const daysUntilReviewDate = Math.ceil(
    (nextReviewDay.getTime() - todayUtcDate.getTime()) / MILLISECONDS_PER_DAY
  );
  const reviewDue = todayUtcDate.getTime() >= nextReviewDay.getTime();
  const reviewState: ScreeningRunReviewState = reviewDue ? "due" : "scheduled";

  return {
    cadence: SHARIAH_RULESET.reviewPolicy.cadence,
    asOfDate: formatUtcDate(asOfUtcDate),
    nextReviewDate: formatUtcDate(nextReviewUtcDate),
    reviewState,
    reviewDue,
    daysUntilReviewDate
  };
}

function parseIsoDate(rawDate: string): Date {
  const datePart = rawDate.slice(0, 10);
  const [year, month, day] = datePart.split("-").map(Number);

  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day)
  ) {
    throw new Error(`Invalid ISO date: ${rawDate}`);
  }

  return new Date(Date.UTC(year, month - 1, day));
}

function addUtcMonths(date: Date, monthsToAdd: number): Date {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const day = date.getUTCDate();
  const targetMonthIndex = month + monthsToAdd;
  const targetYear = year + Math.floor(targetMonthIndex / 12);
  const normalizedTargetMonth = ((targetMonthIndex % 12) + 12) % 12;
  const lastDayOfTargetMonth = getLastDayOfUtcMonth(
    targetYear,
    normalizedTargetMonth
  );

  return new Date(
    Date.UTC(targetYear, normalizedTargetMonth, Math.min(day, lastDayOfTargetMonth))
  );
}

function getLastDayOfUtcMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
}

function startOfUtcDay(date: Date): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  );
}

function formatUtcDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}
