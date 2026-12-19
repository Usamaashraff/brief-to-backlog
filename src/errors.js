/**
 * Errors returned to the Rovo agent. Every action returns either
 *   { ok: true, ... }  or  { ok: false, error: { code, message, hint } }
 * so the agent can explain the problem and suggest a fix instead of failing silently.
 */
export class ActionError extends Error {
  constructor(code, message, hint) {
    super(message);
    this.code = code;
    this.hint = hint;
  }
}

export const fail = (code, message, hint) => {
  throw new ActionError(code, message, hint);
};

export const toResult = (err) => {
  if (err instanceof ActionError) {
    return { ok: false, error: { code: err.code, message: err.message, hint: err.hint } };
  }
  console.error('Unexpected error', err);
  return {
    ok: false,
    error: {
      code: 'UNEXPECTED_ERROR',
      message: `Something went wrong talking to Jira: ${err?.message ?? String(err)}`,
      hint: 'Try again in a moment. If it keeps failing, check the app logs with `forge logs`.',
    },
  };
};

/** Wraps an action handler so it always returns a structured result. */
export const action = (fn) => async (payload, context) => {
  try {
    return await fn(payload ?? {}, context);
  } catch (err) {
    return toResult(err);
  }
};

/** Flattens Jira's { errorMessages: [], errors: {field: msg} } body into one string. */
export const jiraErrorText = (body) => {
  if (!body || typeof body !== 'object') return body ? String(body) : '';
  const parts = [...(body.errorMessages ?? [])];
  for (const [field, msg] of Object.entries(body.errors ?? {})) parts.push(`${field}: ${msg}`);
  return parts.join('; ');
};
