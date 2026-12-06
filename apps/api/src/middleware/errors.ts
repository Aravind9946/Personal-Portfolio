/** The one error shape every API error uses (docs/PLAN.md §5). */
export interface ErrorBody {
  error: { code: string; message: string; fields?: Record<string, string[]> };
}

export function errorBody(
  code: string,
  message: string,
  fields?: Record<string, string[]>,
): ErrorBody {
  return { error: fields ? { code, message, fields } : { code, message } };
}
