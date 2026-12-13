export const CURRENCY = "INR";

export const PRODUCTS = [
  { id: 1, name: "Lenovo IdeaPad", category: "laptop", price: 45000, stock: 8, ram: "8GB" },
  { id: 2, name: "ASUS Vivobook", category: "laptop", price: 55000, stock: 5, ram: "16GB" },
  { id: 3, name: "MacBook Air", category: "laptop", price: 90000, stock: 3, ram: "16GB" },
  { id: 4, name: "Dell Inspiron", category: "laptop", price: 60000, stock: 0, ram: "16GB" },
  { id: 5, name: "Logitech Mouse", category: "accessories", price: 1500, stock: 20 },
  { id: 6, name: "Mechanical Keyboard", category: "accessories", price: 3500, stock: 12 }
];

/**
 * Safely parses RAM strings like "16GB" or "8 GB" into numeric GB. Returns null if absent/invalid.
 */
export function parseRamGB(ramString) {
  if (typeof ramString !== "string") return null;
  const match = ramString.trim().match(/^(\d+(?:\.\d+)?)\s*gb$/i);
  return match ? Number(match[1]) : null;
}

/**
 * Searches the store catalog by exact or partial normalized product name.
 */
export function searchProductByName(productName) {
  if (typeof productName !== "string" || !productName.trim()) {
    return { found: false, matches: [], message: "Product name must be a non-empty string." };
  }

  const query = productName.trim().toLowerCase();
  const exact = PRODUCTS.filter((p) => p.name.toLowerCase() === query);
  const matches =
    exact.length > 0
      ? exact
      : PRODUCTS.filter((p) => p.name.toLowerCase().includes(query));

  if (matches.length === 0) {
    return {
      found: false,
      currency: CURRENCY,
      query: productName.trim(),
      matches: [],
      message: `No product found matching "${productName.trim()}".`
    };
  }

  return {
    found: true,
    currency: CURRENCY,
    count: matches.length,
    matches: matches.map((p) => ({
      ...p,
      inStock: p.stock > 0
    }))
  };
}

/**
 * Filters products deterministically by category, inclusive maxPrice, and optional minRamGB.
 */
export function filterCatalogProducts({ category, maxPrice, minRamGB }) {
  const normalizedCategory =
    typeof category === "string" ? category.trim().toLowerCase() : "";

  const matches = PRODUCTS.filter((product) => {
    const matchesCategory =
      !normalizedCategory ||
      product.category.toLowerCase() === normalizedCategory ||
      // Tolerate singular "accessory" for "accessories"
      (normalizedCategory === "accessory" && product.category === "accessories") ||
      (normalizedCategory === "laptops" && product.category === "laptop");

    const matchesPrice = maxPrice === undefined || product.price <= maxPrice;

    let matchesRam = true;
    if (minRamGB !== undefined) {
      const productRam = parseRamGB(product.ram);
      matchesRam = productRam !== null && productRam >= minRamGB;
    }

    return matchesCategory && matchesPrice && matchesRam;
  }).map((p) => ({
    ...p,
    inStock: p.stock > 0
  }));

  return {
    currency: CURRENCY,
    count: matches.length,
    inStockCount: matches.filter((p) => p.inStock).length,
    outOfStockCount: matches.filter((p) => !p.inStock).length,
    products: matches
  };
}

/**
 * Checks stock availability for a product by name.
 */
export function checkProductStock(productName) {
  const searchResult = searchProductByName(productName);
  if (!searchResult.found) {
    return {
      found: false,
      inStock: false,
      stock: 0,
      status: "not_found",
      message: searchResult.message
    };
  }

  const results = searchResult.matches.map((p) => ({
    id: p.id,
    name: p.name,
    category: p.category,
    price: p.price,
    currency: CURRENCY,
    stock: p.stock,
    inStock: p.stock > 0,
    status: p.stock > 0 ? "in_stock" : "out_of_stock"
  }));

  return {
    found: true,
    count: results.length,
    results
  };
}

/**
 * Bonus: Calculates combined bundle price in INR and checks stock + optional budget.
 */
export function calculateBundlePrice(items, maxBudget) {
  if (!Array.isArray(items) || items.length === 0) {
    return { valid: false, error: "At least one item is required for bundle calculation." };
  }

  const lineItems = [];
  const missingProducts = [];
  const stockIssues = [];
  let totalPrice = 0;

  for (const item of items) {
    const search = searchProductByName(item.productName);
    if (!search.found) {
      missingProducts.push(item.productName);
      continue;
    }

    const product = search.matches[0];
    const lineTotal = product.price * item.quantity;
    totalPrice += lineTotal;

    const sufficientStock = product.stock >= item.quantity;
    if (!sufficientStock) {
      stockIssues.push({
        name: product.name,
        requestedQuantity: item.quantity,
        availableStock: product.stock
      });
    }

    lineItems.push({
      name: product.name,
      unitPrice: product.price,
      quantity: item.quantity,
      lineTotal,
      availableStock: product.stock,
      sufficientStock
    });
  }

  const result = {
    valid: missingProducts.length === 0,
    currency: CURRENCY,
    lineItems,
    totalPrice,
    allItemsInStock: stockIssues.length === 0,
    stockIssues,
    missingProducts
  };

  if (maxBudget !== undefined) {
    result.maxBudget = maxBudget;
    result.withinBudget = totalPrice <= maxBudget;
    result.remainingBudget = maxBudget - totalPrice;
  }

  return result;
}
