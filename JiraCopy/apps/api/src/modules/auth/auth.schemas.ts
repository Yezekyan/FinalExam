import {
  loginRequestSchema,
  registerRequestSchema,
  updateProfileRequestSchema,
} from "@flowboard/contracts";

export const registerBodySchema = registerRequestSchema;
export const loginBodySchema = loginRequestSchema;
export const updateProfileBodySchema = updateProfileRequestSchema;
