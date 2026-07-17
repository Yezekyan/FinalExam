import { randomBytes } from "node:crypto";

export function slugify(input: string): string {
  const slug = input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "");
  return slug || "workspace";
}

export function withRandomSuffix(slug: string): string {
  return `${slug}-${randomBytes(3).toString("hex")}`;
}
