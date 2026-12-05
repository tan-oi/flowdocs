// A small parser for + - * / and brackets, so the agent's arithmetic is exact.
// No eval: the expression comes from the model.
export function evaluate(expression: string): number {
  const tokens = expression.match(/\d+(?:\.\d+)?|[-+*/()]|\S/g) ?? [];
  let index = 0;

  const peek = () => tokens[index];
  const take = () => tokens[index++];

  function sum(): number {
    let value = product();
    while (peek() === "+" || peek() === "-")
      value = take() === "+" ? value + product() : value - product();
    return value;
  }

  function product(): number {
    let value = unary();
    while (peek() === "*" || peek() === "/") {
      if (take() === "*") {
        value *= unary();
        continue;
      }
      const divisor = unary();
      if (divisor === 0) throw new Error("Division by zero.");
      value /= divisor;
    }
    return value;
  }

  function unary(): number {
    if (peek() === "-") {
      take();
      return -unary();
    }
    if (peek() === "+") take();
    return atom();
  }

  function atom(): number {
    const token = take();
    if (token === "(") {
      const value = sum();
      if (take() !== ")") throw new Error("A bracket is not closed.");
      return value;
    }
    if (token !== undefined && /^\d/.test(token)) return Number(token);
    throw new Error(
      token === undefined
        ? "The expression ends too early."
        : `Unexpected "${token}".`,
    );
  }

  if (tokens.length === 0) throw new Error("The expression is empty.");
  const value = sum();
  if (index < tokens.length) throw new Error(`Unexpected "${peek()}".`);
  return Math.round(value * 1e9) / 1e9;
}
