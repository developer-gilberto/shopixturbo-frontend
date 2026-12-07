// O cursor da Shopee é opaco e pode conter caracteres especiais, então o
// histórico de páginas anteriores vai na URL como JSON em base64url.
export function encodeCursorHistory(cursors: string[]): string {
  return Buffer.from(JSON.stringify(cursors)).toString('base64url');
}

export function decodeCursorHistory(value: string | undefined): string[] {
  if (!value) return [];

  try {
    const parsed: unknown = JSON.parse(
      Buffer.from(value, 'base64url').toString('utf8'),
    );

    return Array.isArray(parsed) &&
      parsed.every((item) => typeof item === 'string')
      ? parsed
      : [];
  } catch {
    return [];
  }
}
