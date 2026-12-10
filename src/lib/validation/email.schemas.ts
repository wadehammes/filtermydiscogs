import { z } from "zod";

export const trimmedUserEmailSchema = z
  .string()
  .trim()
  .max(320, { message: "email must be 320 characters or fewer" })
  .email({ message: "email must be a valid email address" });
