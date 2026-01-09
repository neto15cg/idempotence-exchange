import { Operations } from "../models/operations.model";
import { Operation, OperationData } from "../types/operation.types";
import { Currency, OperationType } from "../types/operation.types";

export class OperationsService {
  private operations: Operations;

  constructor() {
    this.operations = new Operations();
  }

  async create(data: OperationData): Promise<Operation> {
    this.validateCreateData(data);

    const existingOperation = await this.operations.findByExternalId(
      data.external_id
    );

    if (existingOperation) {
      return existingOperation;
    }

    try {
      const operation = await this.operations.create(data);
      return operation;
    } catch (error: any) {
      if (error.code === "23505") {
        const existingOperation = await this.operations.findByExternalId(
          data.external_id
        );
        if (existingOperation) {
          return existingOperation;
        }
      }
      throw error;
    }
  }

  private validateCreateData(data: any): void {
    if (!data.external_id) {
      throw new Error("external_id is required");
    }

    if (!data.user_id) {
      throw new Error("user_id is required");
    }

    if (!data.amount || typeof data.amount !== "number") {
      throw new Error("amount is required and must be a number");
    }

    if (data.amount === 0) {
      throw new Error("amount cannot be zero");
    }

    if (!data.currency) {
      throw new Error("currency is required");
    }

    const validCurrencies: Currency[] = [
      "USD",
      "EUR",
      "BRL",
      "GBP",
      "JPY",
      "CAD",
      "AUD",
      "CHF",
      "CNY",
      "MXN",
    ];
    if (!validCurrencies.includes(data.currency.toUpperCase() as Currency)) {
      throw new Error(
        `Invalid currency. Allowed values: ${validCurrencies.join(", ")}`
      );
    }

    if (!data.type) {
      throw new Error("type is required");
    }

    const validTypes: OperationType[] = ["deposit", "withdraw", "transfer"];
    if (!validTypes.includes(data.type.toLowerCase() as OperationType)) {
      throw new Error(`Invalid type. Allowed values: ${validTypes.join(", ")}`);
    }
  }

  async findById(id: string): Promise<Operation | null> {
    return await this.operations.findById(id);
  }

  async findAll(): Promise<Operation[]> {
    return await this.operations.findAll();
  }

  async findByExternalId(external_id: string): Promise<Operation | null> {
    return await this.operations.findByExternalId(external_id);
  }

  async findByUserId(user_id: string): Promise<Operation[]> {
    return await this.operations.findByUserId(user_id);
  }

  async close(): Promise<void> {
    await this.operations.close();
  }
}

