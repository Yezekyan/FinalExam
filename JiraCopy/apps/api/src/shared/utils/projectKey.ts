const KEY_PATTERN = /^[A-Z][A-Z0-9]{1,9}$/;

export function isValidProjectKey(key: string): boolean {
  return KEY_PATTERN.test(key);
}

export function generateProjectKey(name: string): string {
  const words = name
    .toUpperCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .split(/[^A-Z0-9]+/)
    .filter(Boolean);

  let key =
    words.length >= 2 ? words.map((w) => w[0]).join("").slice(0, 10) : (words[0] ?? "").slice(0, 4);

  if (!/^[A-Z]/.test(key)) {
    key = `P${key}`.slice(0, 10);
  }
  if (key.length < 2) {
    key = "PROJ";
  }
  return key;
}

export function withKeySuffix(key: string, attempt: number): string {
  const suffix = String(attempt + 1);
  return `${key.slice(0, 10 - suffix.length)}${suffix}`;
}
