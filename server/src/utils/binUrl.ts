export function buildBinUrl(id: string): string {
  const baseUrl = process.env.PUBLIC_BASE_URL || `http://localhost:${process.env.PORT || 3000}`;
  const url = `${baseUrl}/capture/${id}`;
  return url;
}
