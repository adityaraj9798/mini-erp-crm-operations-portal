export type StockLine = {
  productId: number;
  quantity: number;
  currentStock: number;
};

export function validateChallanStock(lines: StockLine[]) {
  const errors: { productId: number; message: string }[] = [];

  for (const line of lines) {
    if (line.quantity > line.currentStock) {
      errors.push({
        productId: line.productId,
        message: `Insufficient stock for product ${line.productId}. Available: ${line.currentStock}, requested: ${line.quantity}.`
      });
    }
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

export function buildChallanNumber(counter: number, dateString: string) {
  const date = dateString.replace(/-/g, '');
  return `CH-${date}-${String(counter).padStart(6, '0')}`;
}
