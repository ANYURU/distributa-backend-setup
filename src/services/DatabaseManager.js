const { Databases, ID, Query } = require("node-appwrite");
const logger = require("../../src/utils/logger");

class DatabaseManager {
  static instance = null;

  constructor(client) {
    if (DatabaseManager.instance) {
      return DatabaseManager.instance;
    }

    this.client = client;
    this.databases = new Databases(client);
    this._databaseId = null;
    this._databaseName = null;
    this._database = null;
    DatabaseManager.instance = this;
  }

  get databaseId() {
    if (!this._databaseId) {
      throw new Error("Database not initialized");
    }
    return this._databaseId;
  }

  get databaseName() {
    return this._databaseName;
  }

  get database() {
    return this._database;
  }

  async initialize(name) {
    try {
      this._databaseName = name;

      const existingDatabase = await this._findExistingDatabase(name);
      if (existingDatabase) {
        return this._setDatabaseDetails(existingDatabase);
      }

      return await this._createNewDatabase(name);
    } catch (error) {
      logger.error("Failed to initialize database", error);
      throw new Error(`Database initialization failed: ${error.message}`);
    }
  }

  async _findExistingDatabase(name) {
    try {
      const {
        databases: [database = null],
      } = await this.databases.list([
        Query.equal("name", name),
        Query.limit(1),
      ]);

      return database;
    } catch (error) {
      logger.error("Error checking existing database", error);
      throw error;
    }
  }

  async _createNewDatabase(name) {
    try {
      logger.info(`Creating database: ${name}`);

      const database = await this.databases.create(ID.unique(), name);

      logger.info(`Database created with ID: ${database.$id}`);

      return this._setDatabaseDetails(database);
    } catch (error) {
      logger.error(
        `Database ${name} already exists, fetching existing database`
      );
      throw error;
    }
  }

  _setDatabaseDetails(database) {
    this._database = database;
    this._databaseId = database.$id;
    this._databaseName = database.name;
    return database;
  }

  async getDatabaseInfo() {
    if (!this._databaseId) {
      throw new Error("Database not initialized");
    }

    try {
      const database = await this.databases.get(this._databaseId);
      return {
        id: database.$id,
        name: database.name,
        createdAt: database.$createdAt,
        updatedAt: database.$updatedAt,
      };
    } catch (error) {
      logger.error("Failed to get database info", error);
      throw error;
    }
  }

  static resetInstance() {
    DatabaseManager.instance = null;
  }
}

module.exports = DatabaseManager;
