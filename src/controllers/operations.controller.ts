import { Router, Request, Response } from "express";
import { randomUUID } from "crypto";
import { OperationsService } from "../services/operations.service";

const router = Router();
const operationsService = new OperationsService();

router.post("/operations", async (req: Request, res: Response) => {
  try {
    const operation = await operationsService.create(req.body);
    return res.status(201).json(operation);
  } catch (error: any) {
    if (
      error.message.includes("is required") ||
      error.message.includes("Invalid")
    ) {
      return res.status(400).json({ error: error.message });
    }
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/operations", async (_req: Request, res: Response) => {
  try {
    const operations = await operationsService.findAll();
    return res.json(operations);
  } catch (error) {
    return res.status(500).json({ error: "Internal server error" });
  }
});
// used only to generate a unique external_id for the operation
router.get("/operations/external-id", (_req: Request, res: Response) => {
  try {
    const uuid = randomUUID();
    return res.json({ external_id: uuid });
  } catch (error) {
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;

