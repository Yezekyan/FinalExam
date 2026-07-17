import { Prisma } from "../generated/prisma";

const SOFT_DELETE_MODELS = new Set(["User", "Issue", "Comment"]);

const READ_OPERATIONS = new Set([
  "findUnique",
  "findUniqueOrThrow",
  "findFirst",
  "findFirstOrThrow",
  "findMany",
  "count",
  "aggregate",
  "groupBy",
]);

function uncapitalize(model: string): string {
  return model.charAt(0).toLowerCase() + model.slice(1);
}

export const softDeleteExtension = Prisma.defineExtension((client) =>
  client.$extends({
    name: "soft-delete",
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          if (!SOFT_DELETE_MODELS.has(model)) {
            return query(args);
          }

          if (operation === "delete") {
            const { where } = args as { where: Record<string, unknown> };
            return (client as any)[uncapitalize(model)].update({
              where,
              data: { deletedAt: new Date() },
            });
          }

          if (operation === "deleteMany") {
            const { where } = args as { where?: Record<string, unknown> };
            return (client as any)[uncapitalize(model)].updateMany({
              where,
              data: { deletedAt: new Date() },
            });
          }

          if (READ_OPERATIONS.has(operation)) {
            const nextArgs = args as { where?: Record<string, unknown> };
            nextArgs.where = { ...nextArgs.where, deletedAt: null };
            return query(nextArgs);
          }

          return query(args);
        },
      },
    },
  })
);
