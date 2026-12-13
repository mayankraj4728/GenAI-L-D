import { tool } from "@langchain/core/tools";
import { z } from "zod";
import {
  calculateBundlePrice,
  checkProductStock,
  filterCatalogProducts,
  searchProductByName
} from "../data/catalogData.js";

/**
 * Builds the three required internal store tools plus the bonus bundle calculator tool.
 */
export function createCatalogTools() {
  const searchProductTool = tool(
    async ({ productName }) => {
      console.log(`[Shopping Tool Called] search_product(productName="${productName}")`);
      return JSON.stringify(searchProductByName(productName));
    },
    {
      name: "search_product",
      description:
        "Searches the internal store catalog for a product by exact or partial name and returns its price (INR), category, RAM (if applicable), and stock count.",
      schema: z.object({
        productName: z
          .string()
          .trim()
          .min(1, "productName cannot be empty")
          .describe("Exact or partial product name, e.g., 'MacBook Air' or 'ASUS Vivobook'.")
      })
    }
  );

  const filterProductsTool = tool(
    async ({ category, maxPrice, minRamGB }) => {
      console.log(
        `[Shopping Tool Called] filter_products(${JSON.stringify({ category, maxPrice, minRamGB })})`
      );
      return JSON.stringify(filterCatalogProducts({ category, maxPrice, minRamGB }));
    },
    {
      name: "filter_products",
      description:
        "Filters internal store products by category ('laptop' or 'accessories'), optional inclusive maxPrice in INR, and optional minRamGB (numeric GB, e.g., 16). Returns matching products along with stock availability.",
      schema: z.object({
        category: z
          .string()
          .trim()
          .min(1, "category cannot be empty")
          .describe("Product category, such as 'laptop' or 'accessories'."),
        maxPrice: z
          .number()
          .finite()
          .nonnegative()
          .optional()
          .describe("Maximum inclusive price in INR."),
        minRamGB: z
          .number()
          .finite()
          .positive()
          .optional()
          .describe("Minimum RAM capacity in GB (e.g., 8 or 16). Products without RAM are excluded.")
      })
    }
  );

  const checkStockTool = tool(
    async ({ productName }) => {
      console.log(`[Shopping Tool Called] check_stock(productName="${productName}")`);
      return JSON.stringify(checkProductStock(productName));
    },
    {
      name: "check_stock",
      description:
        "Checks internal store stock availability for a product by name and reports whether it is in stock or out of stock.",
      schema: z.object({
        productName: z
          .string()
          .trim()
          .min(1, "productName cannot be empty")
          .describe("Product name to check availability for.")
      })
    }
  );

  const calculateBundleTool = tool(
    async ({ items, maxBudget }) => {
      console.log(
        `[Shopping Tool Called] calculate_bundle_price(${JSON.stringify({ items, maxBudget })})`
      );
      return JSON.stringify(calculateBundlePrice(items, maxBudget));
    },
    {
      name: "calculate_bundle_price",
      description:
        "Calculates the combined INR price of multiple selected store products, verifies stock for requested quantities, and checks an optional maxBudget.",
      schema: z.object({
        items: z
          .array(
            z.object({
              productName: z.string().trim().min(1),
              quantity: z.number().int().positive()
            })
          )
          .min(1)
          .describe("List of store products and integer quantities."),
        maxBudget: z
          .number()
          .finite()
          .nonnegative()
          .optional()
          .describe("Optional maximum combined budget in INR.")
      })
    }
  );

  return [searchProductTool, filterProductsTool, checkStockTool, calculateBundleTool];
}
