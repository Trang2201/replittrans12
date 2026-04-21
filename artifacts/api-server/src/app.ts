import express, { type Express } from "express";
import compression from "compression";
import cors from "cors";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";
import { seedAdmin } from "./lib/seed-admin.js";
import { seedPhanKhuc } from "./lib/seed-phankhuc.js";
import { startScheduler } from "./lib/scheduler.js";

const app: Express = express();

app.use(compression());

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api", router);

seedAdmin().catch((err) => logger.error({ err }, "Seed admin failed"));
seedPhanKhuc().catch((err) => logger.error({ err }, "Seed phan khuc failed"));
startScheduler();

export default app;
