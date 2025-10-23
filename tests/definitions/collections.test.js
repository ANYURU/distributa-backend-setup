const { Permission, Role } = require("node-appwrite");
const {
  getCollectionDefinitions,
} = require("../../src/definitions/collections");

describe("Collection Definitions", () => {
  let collections;

  beforeEach(() => {
    collections = getCollectionDefinitions();
  });

  it("Should have all collections", () => {
    expect(collections).toHaveProperty("invoices");
    expect(collections).toHaveProperty("billing addresses");
    expect(collections).toHaveProperty("items");
    expect(collections).toHaveProperty("account summaries");
    expect(collections).toHaveProperty("categories");
    expect(collections).toHaveProperty("monthly statements");
    expect(collections).toHaveProperty("monthly category totals");
    expect(collections).toHaveProperty("shared invoice links");
    expect(collections).toHaveProperty("profile"),
      expect(collections).toHaveProperty("organisations");
    expect(collections).toHaveProperty("transactions");
    expect(collections).toHaveProperty("parties");
    expect(collections).toHaveProperty("currency preferences");
  });
});
