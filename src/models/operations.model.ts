import { Pool, QueryResult } from "pg";
import { Operation, OperationData, OperationRow } from "../types/operation.types";

export class Operations {
  private pool: Pool;

  constructor() {
    this.pool = new Pool({
      connectionString:
        process.env.DATABASE_URL ||
        "postgresql://postgres:postgres@localhost:5433/idempotence_db",
    });
  }

  async create(data: OperationData): Promise<Operation> {
    const { external_id, user_id, amount, currency, type } = data;

    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");

      const existingOperation: QueryResult<OperationRow> = await client.query(
        "SELECT * FROM operations WHERE external_id = $1",
        [external_id]
      );

      if (existingOperation.rows.length > 0) {
        await client.query("COMMIT");
        return this.mapRowToOperation(existingOperation.rows[0]);
      }

      const result: QueryResult<OperationRow> = await client.query(
        `INSERT INTO operations (external_id, user_id, amount, currency, type)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [external_id, user_id, amount, currency, type]
      );

      await client.query("COMMIT");
      return this.mapRowToOperation(result.rows[0]);
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async findById(id: string): Promise<Operation | null> {
    const result: QueryResult<OperationRow> = await this.pool.query(
      "SELECT * FROM operations WHERE id = $1",
      [id]
    );

    if (result.rows.length === 0) {
      return null;
    }

    return this.mapRowToOperation(result.rows[0]);
  }

  async findByExternalId(external_id: string): Promise<Operation | null> {
    const result: QueryResult<OperationRow> = await this.pool.query(
      "SELECT * FROM operations WHERE external_id = $1",
      [external_id]
    );

    if (result.rows.length === 0) {
      return null;
    }

    return this.mapRowToOperation(result.rows[0]);
  }

  async findAll(): Promise<Operation[]> {
    const result: QueryResult<OperationRow> = await this.pool.query(
      "SELECT * FROM operations ORDER BY created_at DESC"
    );

    return result.rows.map((row) => this.mapRowToOperation(row));
  }

  async findByUserId(user_id: string): Promise<Operation[]> {
    const result: QueryResult<OperationRow> = await this.pool.query(
      "SELECT * FROM operations WHERE user_id = $1 ORDER BY created_at DESC",
      [user_id]
    );

    return result.rows.map((row) => this.mapRowToOperation(row));
  }

  private mapRowToOperation(row: OperationRow): Operation {
    return {
      id: row.id,
      external_id: row.external_id,
      user_id: row.user_id,
      amount: row.amount,
      currency: row.currency as Operation["currency"],
      type: row.type as Operation["type"],
      createdAt: row.created_at.toISOString(),
      updatedAt: row.updated_at.toISOString(),
    };
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}

