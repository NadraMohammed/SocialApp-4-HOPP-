export interface IResponse<T = unknown> {
  message?: string | boolean;
  status?: number;
  data?: T;
  meta?: unknown;
}