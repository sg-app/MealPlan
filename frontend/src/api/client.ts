import axios from 'axios';

export const api = axios.create({
  baseURL: '/api',
  timeout: 15_000,
});

export function apiErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const msg = (err.response?.data as { message?: string } | undefined)?.message;
    if (msg) return msg;
    return err.message;
  }
  return err instanceof Error ? err.message : 'Unbekannter Fehler';
}
