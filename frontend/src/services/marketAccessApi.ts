import { apiClient } from "@/services/apiClient";
import type { SouthAfricanBankLink, TradeTicket } from "@/types/app";

export interface CreateTradeTicketInput {
  symbol: string;
  companyName: string;
  side: TradeTicket["side"];
  orderType: TradeTicket["orderType"];
  quantity: number;
  route: TradeTicket["route"];
  venue: string;
  currency: string;
  limitPrice?: number;
  note?: string;
}

export const marketAccessApi = {
  async listBankLinks() {
    const payload = await apiClient.get<{ bankLinks: SouthAfricanBankLink[] }>(
      "/api/market-access/bank-links"
    );
    return payload.bankLinks;
  },
  async saveBankLinks(bankLinks: SouthAfricanBankLink[]) {
    const payload = await apiClient.post<{ bankLinks: SouthAfricanBankLink[] }>(
      "/api/market-access/bank-links",
      { bankLinks }
    );
    return payload.bankLinks;
  },
  async listTradeTickets() {
    const payload = await apiClient.get<{ tradeTickets: TradeTicket[] }>(
      "/api/market-access/trade-tickets"
    );
    return payload.tradeTickets;
  },
  async createTradeTicket(input: CreateTradeTicketInput) {
    const payload = await apiClient.post<{ tradeTicket: TradeTicket }>(
      "/api/market-access/trade-tickets",
      input
    );
    return payload.tradeTicket;
  }
};
