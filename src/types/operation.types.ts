export type OperationType = "deposit" | "withdraw" | "transfer";

export type Currency =
  | "USD"
  | "EUR"
  | "BRL"
  | "GBP"
  | "JPY"
  | "CAD"
  | "AUD"
  | "CHF"
  | "CNY"
  | "MXN";

export interface OperationData {
  external_id: string;
  user_id: string;
  amount: number;
  currency: Currency;
  type: OperationType;
}

export interface Operation extends OperationData {
  id: string;
  createdAt: string;
  updatedAt: string;
}

export interface OperationRow {
  id: string;
  external_id: string;
  user_id: string;
  amount: number;
  currency: string;
  type: string;
  created_at: Date;
  updated_at: Date;
}

