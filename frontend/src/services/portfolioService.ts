import { mockPortfolio } from "@/mock/mockData";
import { readStorageValue, writeStorageValue } from "@/lib/storage";
import type { PortfolioHolding } from "@/types/app";

const STORAGE_KEY = "sct-portfolio";

export function loadPortfolio() {
  return readStorageValue<PortfolioHolding[]>(STORAGE_KEY) ?? mockPortfolio;
}

export function savePortfolio(holdings: PortfolioHolding[]) {
  writeStorageValue(STORAGE_KEY, holdings);
}

export function upsertHolding(holding: PortfolioHolding) {
  const holdings = loadPortfolio();
  const next = holdings.some((item) => item.id === holding.id)
    ? holdings.map((item) => (item.id === holding.id ? holding : item))
    : [holding, ...holdings];

  savePortfolio(next);
  return next;
}

export function removeHolding(holdingId: string) {
  const next = loadPortfolio().filter((holding) => holding.id !== holdingId);
  savePortfolio(next);
  return next;
}
