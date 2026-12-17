// Bai lam: ham giai thua
function factorial(n) {
  if (!Number.isInteger(n) || n < 0) return null;
  let result = 1;
  for (let i = 2; i <= n; i++) result *= i;
  return result;
}

module.exports = { factorial };
