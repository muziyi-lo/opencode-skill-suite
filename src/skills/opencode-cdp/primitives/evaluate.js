import { session } from '../core/session.js';

export async function evaluate(expression, opts = {}) {
  const client = session.current();
  const { awaitPromise = true, returnByValue = true } = opts;

  let expr;
  if (typeof expression === 'function') {
    expr = `(${expression.toString()})()`;
  } else {
    expr = expression;
  }

  const result = await client.send('Runtime.evaluate', {
    expression: expr,
    returnByValue,
    awaitPromise,
  });

  if (result.exceptionDetails) {
    const details = result.exceptionDetails;
    const text = details.text || details.exception?.description || 'Unknown error';
    throw new Error(`evaluate execution error: ${text}`);
  }

  return result.result?.value;
}
