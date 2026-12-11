export class HttpError extends Error {
  constructor(public status: number, message: string, public code = 'error') {
    super(message);
  }
}
export const notFound = (what = 'Не найдено') => new HttpError(404, what, 'not_found');
