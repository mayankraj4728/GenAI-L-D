import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";
import {
  calculateBundlePrice,
  checkProductStock,
  filterCatalogProducts,
  parseRamGB,
  searchProductByName
} from "../src/data/catalogData.js";
import { createCatalogTools } from "../src/tools/catalogTools.js";

async function startTestServer(mockAgent) {
  const app = createApp({ agent: mockAgent });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const { port } = server.address();
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    close: () => new Promise((resolve) => server.close(resolve))
  };
}

test("deterministic catalog functions handle search, inclusive maxPrice, RAM parsing, and stock", () => {
  assert.equal(parseRamGB("16GB"), 16);
  assert.equal(parseRamGB(undefined), null);

  const mac = searchProductByName("macbook air");
  assert.equal(mac.found, true);
  assert.equal(mac.matches[0].price, 90000);

  // Inclusive maxPrice 60000 returns Lenovo (45000), ASUS (55000), Dell (60000)
  const under60k = filterCatalogProducts({ category: "laptop", maxPrice: 60000 });
  assert.equal(under60k.count, 3);
  assert.equal(under60k.inStockCount, 2);
  assert.equal(under60k.outOfStockCount, 1);

  // 16GB RAM within 60000 includes ASUS (inStock=true) and Dell (inStock=false)
  const ram16Under60k = filterCatalogProducts({
    category: "laptop",
    maxPrice: 60000,
    minRamGB: 16
  });
  assert.equal(ram16Under60k.count, 2);
  assert.equal(ram16Under60k.products.find((p) => p.name === "ASUS Vivobook").inStock, true);
  assert.equal(ram16Under60k.products.find((p) => p.name === "Dell Inspiron").inStock, false);

  const dellStock = checkProductStock("Dell Inspiron");
  assert.equal(dellStock.results[0].status, "out_of_stock");
  assert.equal(dellStock.results[0].stock, 0);
});

test("calculateBundlePrice computes combined cost and checks stock and budget", () => {
  const bundle = calculateBundlePrice(
    [
      { productName: "ASUS Vivobook", quantity: 1 },
      { productName: "Mechanical Keyboard", quantity: 1 },
      { productName: "Logitech Mouse", quantity: 1 }
    ],
    60000
  );
  assert.equal(bundle.totalPrice, 60000);
  assert.equal(bundle.withinBudget, true);
  assert.equal(bundle.remainingBudget, 0);
  assert.equal(bundle.allItemsInStock, true);

  const outOfStockBundle = calculateBundlePrice([{ productName: "Dell Inspiron", quantity: 1 }]);
  assert.equal(outOfStockBundle.allItemsInStock, false);
});

test("custom Zod tools validate schemas and execute catalog operations", async () => {
  const [searchTool, filterTool, stockTool, bundleTool] = createCatalogTools();

  const s = JSON.parse(await searchTool.invoke({ productName: "MacBook Air" }));
  assert.equal(s.matches[0].price, 90000);

  const f = JSON.parse(
    await filterTool.invoke({ category: "laptop", maxPrice: 60000, minRamGB: 16 })
  );
  assert.equal(f.count, 2);

  const st = JSON.parse(await stockTool.invoke({ productName: "Dell Inspiron" }));
  assert.equal(st.results[0].inStock, false);

  const b = JSON.parse(
    await bundleTool.invoke({
      items: [
        { productName: "ASUS Vivobook", quantity: 1 },
        { productName: "Logitech Mouse", quantity: 1 }
      ],
      maxBudget: 60000
    })
  );
  assert.equal(b.totalPrice, 56500);
  assert.equal(b.withinBudget, true);

  await assert.rejects(() => filterTool.invoke({ category: "laptop", maxPrice: -500 }));
  await assert.rejects(() =>
    bundleTool.invoke({ items: [{ productName: "ASUS Vivobook", quantity: 0 }] })
  );
});

test("POST /shopping/chat validates input and returns final response", async () => {
  const mockAgent = {
    invoke: async ({ messages }) => ({
      messages: [
        { role: "user", content: messages[0].content },
        { role: "tool", content: "{\"count\":2}" },
        {
          role: "assistant",
          content:
            "The ASUS Vivobook (INR 55,000, 16GB RAM) is in stock. The Dell Inspiron (INR 60,000, 16GB RAM) is currently out of stock."
        }
      ]
    })
  };

  const { baseUrl, close } = await startTestServer(mockAgent);
  try {
    const badRes = await fetch(`${baseUrl}/shopping/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: "   " })
    });
    assert.equal(badRes.status, 400);

    const okRes = await fetch(`${baseUrl}/shopping/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt:
          "I am a software engineering student looking for a laptop within 60000 with at least 16GB RAM. What should I buy from your store?"
      })
    });
    assert.equal(okRes.status, 200);
    const body = await okRes.json();
    assert.deepEqual(Object.keys(body), ["response"]);
    assert.match(body.response, /ASUS Vivobook/);
  } finally {
    await close();
  }
});
