export interface RawApiProductRating {
  rate?: unknown;
  count?: unknown;
}

export interface RawApiProduct {
  id?: unknown;
  title?: unknown;
  price?: unknown;
  description?: unknown;
  category?: unknown;
  image?: unknown;
  rating?: RawApiProductRating | unknown;
}

export class ApiError extends Error {
  public readonly status?: number;
  public readonly code: 'NETWORK' | 'HTTP' | 'INVALID_RESPONSE' | 'EMPTY_RESPONSE' | 'ABORTED';

  constructor(
    message: string,
    code: 'NETWORK' | 'HTTP' | 'INVALID_RESPONSE' | 'EMPTY_RESPONSE' | 'ABORTED',
    status?: number,
  ) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}
