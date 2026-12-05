import "dotenv/config";
import { definePrismaConfig } from "@prisma/cli-engine";
import {
  defineConfig as ormConfig,
  postgres18,
  postgresDriver,
} from "@prisma/orm-postgres/config";

const databaseUrl = process.env.DATABASE_URL;

export default definePrismaConfig({
  orm: ormConfig({
    contract: {
      path: "./src/prisma/contract.prisma",
      requiredCapabilities: [...postgres18, ...postgresDriver],
    },
    ...(databaseUrl ? { db: { connection: databaseUrl } } : {}),
  }),
});
