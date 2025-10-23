// src/services/AppwriteService.js
const logger = require("../utils/logger");
const DatabaseManager = require("./DatabaseManager");
const CollectionManager = require("./CollectionManager");

class AppwriteService {
  constructor(client) {
    this.databaseManager = new DatabaseManager(client);
    this.collectionManager = new CollectionManager(this.databaseManager);
  }

  async initialize(databaseName) {
    try {
      logger.info(
        `Initializing Appwrite service with database: ${databaseName}`
      );

      await this.databaseManager.initialize(databaseName);

      const result = await this.collectionManager.setup();

      return {
        databaseId: this.databaseManager.databaseId,
        collections: result.collections,
      };
    } catch (error) {
      logger.error("Initialization failed:", error);
      throw error;
    }
  }

  getDatabaseInfo() {
    return this.databaseManager.getDatabaseInfo();
  }

  getCollectionIds() {
    return this.collectionManager.collections;
  }
}

module.exports = AppwriteService;
