// Minimal stand-in for @forge/api: records requests and answers them from a
// handler the test installs with setJira((method, path, body) => [status, body]).
export const calls = [];
let handler = () => [500, { errorMessages: ['no handler'] }];

export const setJira = (fn) => {
  handler = fn;
  calls.length = 0;
};

export const route = (strings, ...values) =>
  strings.reduce((acc, s, i) => acc + s + (i < values.length ? encodeURIComponent(values[i]) : ''), '');

const requestJira = async (path, opts = {}) => {
  const method = opts.method ?? 'GET';
  const body = opts.body ? JSON.parse(opts.body) : undefined;
  calls.push({ method, path, body });
  const [status, resBody] = handler(method, path, body);
  const raw = resBody === undefined ? '' : JSON.stringify(resBody);
  return { status, ok: status >= 200 && status < 300, text: async () => raw };
};

export default { asUser: () => ({ requestJira }), asApp: () => ({ requestJira }) };
