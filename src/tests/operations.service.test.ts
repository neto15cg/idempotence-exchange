jest.mock("../models/operations.model");

import { OperationsService } from "../services/operations.service";
import { Operations } from "../models/operations.model";
import {
  OperationData,
  Currency,
  OperationType,
} from "../types/operation.types";

describe("OperationsService", () => {
  let operations: OperationsService;
  let mockOperationsModel: any;
  let operationsStore: any[];

  beforeEach(() => {
    operationsStore = [];
    mockOperationsModel = {
      create: jest.fn(),
      findById: jest.fn(),
      findByExternalId: jest.fn(),
      findAll: jest.fn(),
      findByUserId: jest.fn(),
      close: jest.fn(),
    };

    // @ts-ignore
    Operations.mockImplementation(() => mockOperationsModel);

    mockOperationsModel.create.mockImplementation(async (data: any) => {
      const existing = operationsStore.find(
        (op) => op.external_id === data.external_id
      );
      if (existing) {
        return existing;
      }

      const newOperation = {
        id: `id-${Date.now()}-${Math.random()}`,
        external_id: data.external_id,
        user_id: data.user_id,
        amount: data.amount,
        currency: data.currency,
        type: data.type,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      operationsStore.push(newOperation);
      return newOperation;
    });

    mockOperationsModel.findById.mockImplementation(async (id: string) => {
      const found = operationsStore.find((op) => op.id === id);
      return found || null;
    });

    mockOperationsModel.findByExternalId.mockImplementation(
      async (external_id: string) => {
        const found = operationsStore.find(
          (op) => op.external_id === external_id
        );
        return found || null;
      }
    );

    mockOperationsModel.findAll.mockImplementation(async () => {
      return [...operationsStore].reverse();
    });

    mockOperationsModel.findByUserId.mockImplementation(async (user_id: string) => {
      return operationsStore.filter((op) => op.user_id === user_id).reverse();
    });

    operations = new OperationsService();
  });

  afterEach(() => {
    operationsStore = [];
    jest.clearAllMocks();
  });

  test("should create an operation", async () => {
    const data: OperationData = {
      external_id: "123e4567-e89b-12d3-a456-426614174000",
      user_id: "123e4567-e89b-12d3-a456-426614174001",
      amount: 1000,
      currency: "USD" as Currency,
      type: "deposit" as OperationType,
    };

    const operation = await operations.create(data);

    expect(operation).toHaveProperty("id");
    expect(operation).toHaveProperty("createdAt");
    expect(operation).toHaveProperty("updatedAt");
    expect(operation.external_id).toBe(data.external_id);
    expect(operation.user_id).toBe(data.user_id);
    expect(operation.amount).toBe(data.amount);
    expect(operation.currency).toBe(data.currency);
    expect(operation.type).toBe(data.type);
  });

  describe("Idempotency", () => {
    test("should return the same operation when creating with the same external_id", async () => {
      const operationData: OperationData = {
        external_id: "123e4567-e89b-12d3-a456-426614174000",
        user_id: "123e4567-e89b-12d3-a456-426614174001",
        amount: 1000,
        currency: "USD" as Currency,
        type: "deposit" as OperationType,
      };

      const firstOperation = await operations.create(operationData);
      const secondOperation = await operations.create(operationData);

      expect(firstOperation.id).toBe(secondOperation.id);
      expect(firstOperation.external_id).toBe(secondOperation.external_id);
      expect(firstOperation.user_id).toBe(secondOperation.user_id);
      expect(firstOperation.amount).toBe(secondOperation.amount);
      expect(firstOperation.currency).toBe(secondOperation.currency);
      expect(firstOperation.type).toBe(secondOperation.type);
    });

    test("should not create duplicate operations with the same external_id", async () => {
      const operationData: OperationData = {
        external_id: "123e4567-e89b-12d3-a456-426614174000",
        user_id: "123e4567-e89b-12d3-a456-426614174001",
        amount: 1000,
        currency: "USD" as Currency,
        type: "deposit" as OperationType,
      };

      await operations.create(operationData);
      await operations.create(operationData);
      await operations.create(operationData);

      const allOperations = await operations.findAll();
      const operationsWithSameExternalId = allOperations.filter(
        (op) => op.external_id === operationData.external_id
      );

      expect(operationsWithSameExternalId.length).toBe(1);
    });

    test("should maintain idempotency for deposit operations", async () => {
      const depositData: OperationData = {
        external_id: "123e4567-e89b-12d3-a456-426614174000",
        user_id: "123e4567-e89b-12d3-a456-426614174001",
        amount: 5000,
        currency: "USD" as Currency,
        type: "deposit" as OperationType,
      };

      const firstDeposit = await operations.create(depositData);
      const secondDeposit = await operations.create(depositData);
      const thirdDeposit = await operations.create(depositData);

      expect(firstDeposit.id).toBe(secondDeposit.id);
      expect(secondDeposit.id).toBe(thirdDeposit.id);
      expect(firstDeposit.amount).toBe(secondDeposit.amount);
      expect(secondDeposit.amount).toBe(thirdDeposit.amount);
    });

    test("should maintain idempotency for withdraw operations", async () => {
      const withdrawData: OperationData = {
        external_id: "123e4567-e89b-12d3-a456-426614174001",
        user_id: "123e4567-e89b-12d3-a456-426614174001",
        amount: 2000,
        currency: "USD" as Currency,
        type: "withdraw" as OperationType,
      };

      const firstWithdraw = await operations.create(withdrawData);
      const secondWithdraw = await operations.create(withdrawData);
      const thirdWithdraw = await operations.create(withdrawData);

      expect(firstWithdraw.id).toBe(secondWithdraw.id);
      expect(secondWithdraw.id).toBe(thirdWithdraw.id);
      expect(firstWithdraw.amount).toBe(secondWithdraw.amount);
      expect(secondWithdraw.amount).toBe(thirdWithdraw.amount);
    });

    test("should allow different operations with different external_ids", async () => {
      const operation1 = {
        external_id: "123e4567-e89b-12d3-a456-426614174000",
        user_id: "123e4567-e89b-12d3-a456-426614174001",
        amount: 1000,
        currency: "USD" as Currency,
        type: "deposit" as OperationType,
      };

      const operation2 = {
        external_id: "123e4567-e89b-12d3-a456-426614174002",
        user_id: "123e4567-e89b-12d3-a456-426614174001",
        amount: 2000,
        currency: "USD" as Currency,
        type: "deposit" as OperationType,
      };

      const op1 = await operations.create(operation1);
      const op2 = await operations.create(operation2);

      expect(op1.external_id).not.toBe(op2.external_id);
      expect(op1.amount).not.toBe(op2.amount);

      const all = await operations.findAll();
      expect(all).toHaveLength(2);
    });

    test("should maintain idempotency even with different user_ids but same external_id", async () => {
      const operationData1: OperationData = {
        external_id: "123e4567-e89b-12d3-a456-426614174000",
        user_id: "123e4567-e89b-12d3-a456-426614174001",
        amount: 1000,
        currency: "USD" as Currency,
        type: "deposit" as OperationType,
      };

      const operationData2: OperationData = {
        external_id: "123e4567-e89b-12d3-a456-426614174000",
        user_id: "123e4567-e89b-12d3-a456-426614174002",
        amount: 1000,
        currency: "USD" as Currency,
        type: "deposit" as OperationType,
      };

      const op1 = await operations.create(operationData1);
      const op2 = await operations.create(operationData2);

      expect(op1.id).toBe(op2.id);
      expect(op1.external_id).toBe(op2.external_id);
    });

    test("should ensure idempotency across multiple calls with identical data", async () => {
      const operationData: OperationData = {
        external_id: "123e4567-e89b-12d3-a456-426614174000",
        user_id: "123e4567-e89b-12d3-a456-426614174001",
        amount: 1000,
        currency: "USD" as Currency,
        type: "deposit" as OperationType,
      };

      const results = [];
      for (let i = 0; i < 5; i++) {
        results.push(await operations.create(operationData));
      }

      const firstResult = results[0];
      results.forEach((result) => {
        expect(result.id).toBe(firstResult.id);
        expect(result.external_id).toBe(operationData.external_id);
        expect(result.amount).toBe(operationData.amount);
        expect(result.currency).toBe(operationData.currency);
        expect(result.type).toBe(operationData.type);
      });
    });
  });
});
