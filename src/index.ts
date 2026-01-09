import express from "express";
import operationsController from "./controllers/operations.controller";

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(operationsController);

app.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}`);
});

