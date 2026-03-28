import { defaultBankLinks, defaultTradeTickets } from "@/mock/mockData";
import { readStorageValue, writeStorageValue } from "@/lib/storage";
import type { SouthAfricanBankLink, TradeTicket } from "@/types/app";

const BANK_LINKS_STORAGE_KEY = "sct-bank-links";
const TRADE_TICKETS_STORAGE_KEY = "sct-trade-tickets";

export function loadBankLinks() {
  return readStorageValue<SouthAfricanBankLink[]>(BANK_LINKS_STORAGE_KEY) ?? defaultBankLinks;
}

export function saveBankLinks(bankLinks: SouthAfricanBankLink[]) {
  writeStorageValue(BANK_LINKS_STORAGE_KEY, bankLinks);
  return bankLinks;
}

export function updateBankLinkStatus(
  bankLinkId: string,
  status: SouthAfricanBankLink["status"]
) {
  const next = loadBankLinks().map((bankLink) =>
    bankLink.id === bankLinkId
      ? {
          ...bankLink,
          status,
          lastSyncedAt:
            status === "connected" ? new Date().toISOString() : bankLink.lastSyncedAt
        }
      : bankLink
  );

  return saveBankLinks(next);
}

export function loadTradeTickets() {
  return readStorageValue<TradeTicket[]>(TRADE_TICKETS_STORAGE_KEY) ?? defaultTradeTickets;
}

export function saveTradeTickets(tradeTickets: TradeTicket[]) {
  writeStorageValue(TRADE_TICKETS_STORAGE_KEY, tradeTickets);
  return tradeTickets;
}

export function stageTradeTicket(
  input: Omit<TradeTicket, "id" | "createdAt" | "status"> & {
    status?: TradeTicket["status"];
  }
) {
  const tradeTicket: TradeTicket = {
    ...input,
    id:
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? `trade-${crypto.randomUUID()}`
        : `trade-${Math.random().toString(16).slice(2)}`,
    createdAt: new Date().toISOString(),
    status: input.status ?? "staged"
  };

  const next = [tradeTicket, ...loadTradeTickets()].slice(0, 12);
  saveTradeTickets(next);
  return tradeTicket;
}
