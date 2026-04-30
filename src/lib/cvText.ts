export function canReadCvInBrowser(fileName: string) {
  return /\.(txt|md)$/i.test(fileName);
}
