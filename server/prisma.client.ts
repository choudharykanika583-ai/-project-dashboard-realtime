import pg from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/prisma";

const pool = new pg.Pool({
  connectionString: "postgresql://postgres:kanika28@localhost:5432/project_dashboard",
});

const adapter = new PrismaPg(pool);

export const prisma = new PrismaClient({ adapter });