const DatabaseManager = require("../../src/services/DatabaseManager");
const { Databases, ID, Query } = require("node-appwrite");
const logger = require("../../src/utils/logger");

// Mock the logger
jest.mock("../../src/utils/logger", () => ({
  error: jest.fn(),
  info: jest.fn(),
}));

// Mock node-appwrite
jest.mock("node-appwrite", () => {
  return {
    Databases: jest.fn(),
    ID: {
      unique: jest.fn(),
    },
    Query: {
      equal: jest.fn(),
      limit: jest.fn(),
    },
  };
});

describe("DatabaseManager", () => {
  let mockClient;
  let databaseManager;
  let mockDatabaseInstance;

  beforeEach(() => {
    // Reset the singleton instance
    DatabaseManager.resetInstance();

    // Create mock client
    mockClient = {};

    // Create mock database instance
    mockDatabaseInstance = {
      list: jest.fn(),
      create: jest.fn(),
      get: jest.fn(),
    };

    // Mock Databases constructor
    Databases.mockImplementation(() => mockDatabaseInstance);

    // Mock ID.unique
    ID.unique.mockImplementation(() => {
      const timestamp = Date.now().toString(16);
      const randomPart = Math.random().toString(16).slice(2, 8);
      return `${timestamp}${randomPart}`;
    });

    // Mock Query methods
    Query.equal.mockReturnValue(["equal", "name", "test-database"]);
    Query.limit.mockReturnValue(["limit", 1]);

    // Set up default mock responses
    mockDatabaseInstance.list.mockResolvedValue({
      total: 0,
      databases: [],
    });

    mockDatabaseInstance.create.mockImplementation((id, name) => {
      return Promise.resolve({
        $id: id,
        name: name,
        $createdAt: new Date().toISOString(),
        $updatedAt: new Date().toISOString(),
      });
    });

    mockDatabaseInstance.get.mockImplementation((id) => {
      return Promise.resolve({
        $id: id,
        name: "test-database",
        $createdAt: new Date().toISOString(),
        $updatedAt: new Date().toISOString(),
      });
    });

    // Create database manager instance
    databaseManager = new DatabaseManager(mockClient);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe("Constructor", () => {
    it("should create a singleton instance", () => {
      const instance1 = new DatabaseManager(mockClient);
      const instance2 = new DatabaseManager(mockClient);
      expect(instance1).toBe(instance2);
    });
  });

  describe("Database Operations", () => {
    describe("initialize", () => {
      it("should initialize a new database when none exists", async () => {
        const dbName = "test-database";
        const dbId = ID.unique();

        mockDatabaseInstance.create.mockResolvedValueOnce({
          $id: dbId,
          name: dbName,
          $createdAt: new Date().toISOString(),
          $updatedAt: new Date().toISOString(),
        });

        const result = await databaseManager.initialize(dbName);

        expect(result.$id).toBe(dbId);
        expect(result.name).toBe(dbName);
        expect(mockDatabaseInstance.list).toHaveBeenCalled();
        expect(mockDatabaseInstance.create).toHaveBeenCalled();
      });

      it("should return existing database when found", async () => {
        const existingDb = {
          $id: ID.unique(),
          name: "test-database",
          $createdAt: new Date().toISOString(),
          $updatedAt: new Date().toISOString(),
        };

        mockDatabaseInstance.list.mockResolvedValueOnce({
          total: 1,
          databases: [existingDb],
        });

        const result = await databaseManager.initialize("test-database");

        expect(result).toEqual(existingDb);
        expect(mockDatabaseInstance.create).not.toHaveBeenCalled();
      });
    });

    describe("getDatabaseInfo", () => {
      let loggerSpy;

      beforeEach(() => {
        loggerSpy = jest.spyOn(logger, "error");
      });

      afterEach(() => {
        loggerSpy.mockRestore();
      });

      it("should return database info when initialized", async () => {
        const dbId = ID.unique();
        const dbName = "test-database";

        // Initialize database first
        mockDatabaseInstance.create.mockResolvedValueOnce({
          $id: dbId,
          name: dbName,
          $createdAt: "2023-01-01T00:00:00.000Z",
          $updatedAt: "2023-01-01T00:00:00.000Z",
        });

        await databaseManager.initialize(dbName);

        // Mock get response
        mockDatabaseInstance.get.mockResolvedValueOnce({
          $id: dbId,
          name: dbName,
          $createdAt: "2023-01-01T00:00:00.000Z",
          $updatedAt: "2023-01-01T00:00:00.000Z",
        });

        const info = await databaseManager.getDatabaseInfo();

        expect(info).toEqual({
          id: dbId,
          name: dbName,
          createdAt: "2023-01-01T00:00:00.000Z",
          updatedAt: "2023-01-01T00:00:00.000Z",
        });
      });

      it("should throw error when database not initialized", async () => {
        await expect(databaseManager.getDatabaseInfo()).rejects.toThrow(
          "Database not initialized"
        );
      });

      it("should log an error when the retrieval of database info fails", async () => {
        const dbName = "test-database";
        const dbId = ID.unique();

        const expectedError = new Error("Failed to get database info");

        // Initialize database
        mockDatabaseInstance.create.mockResolvedValueOnce({
          $id: dbId,
          name: dbName,
          $createdAt: new Date().toISOString(),
          $updatedAt: new Date().toISOString(),
        });

        await databaseManager.initialize(dbName);

        mockDatabaseInstance.get.mockRejectedValueOnce(expectedError);

        await expect(databaseManager.getDatabaseInfo()).rejects.toThrow(
          "Failed to get database info",
          expectedError
        );
      });
    });
  });

  describe("Getters", () => {
    it("should throw error when accessing databaseId before initialization", () => {
      expect(() => databaseManager.databaseId).toThrow(
        "Database not initialized"
      );
    });

    it("should return null for databaseName before initialization", () => {
      expect(databaseManager.databaseName).toBeNull();
    });

    it("should return database instance after initialization", async () => {
      await databaseManager.initialize("test-database");
      expect(databaseManager.database).toBeTruthy();
    });

    it("should return database Id when initialized", async () => {
      const databaseName = "test-database";
      const databaseId = ID.unique();

      mockDatabaseInstance.create.mockResolvedValueOnce({
        $id: databaseId,
        name: databaseName,
        $createdAt: new Date().toISOString(),
        $updatedAt: new Date().toISOString(),
      });

      await databaseManager.initialize(databaseName);

      expect(databaseManager.databaseId).toBe(databaseId);
    });
  });

  describe("Error Handling", () => {
    it("should handle database creation errors", async () => {
      mockDatabaseInstance.create.mockRejectedValueOnce(
        new Error("Creation failed")
      );

      await expect(databaseManager.initialize("test-database")).rejects.toThrow(
        "Database initialization failed: Creation failed"
      );
    });

    it("should handle database list errors", async () => {
      mockDatabaseInstance.list.mockRejectedValueOnce(new Error("List failed"));

      await expect(databaseManager.initialize("test-database")).rejects.toThrow(
        "Database initialization failed: List failed"
      );
    });

    it("Should throw an error when creating a Database with an existing database ID", async () => {
      const existingDbId = ID.unique();
      const dbName = "Test Database";

      mockDatabaseInstance.list.mockResolvedValueOnce({
        total: 1,
        databases: [
          {
            $id: existingDbId,
            name: dbName,
            $createdAt: new Date().toISOString(),
            $updatedAt: new Date().toISOString(),
          },
        ],
      });

      mockDatabaseInstance.create.mockRejectedValueOnce({
        code: 409,
        message: "Database with ID already exists",
        type: "conflict",
      });

      // The first call should pass
      await databaseManager.initialize(dbName);

      // The second call should throw an error
      await expect(databaseManager.initialize(dbName)).rejects.toThrow(
        "Database initialization failed: Database with ID already exists"
      );
    });
  });

  describe("Singleton Behavior", () => {
    it("should return the same instance on subsequent calls", () => {
      const instance1 = new DatabaseManager(mockClient);
      const instance2 = new DatabaseManager(mockClient);
      expect(instance1).toBe(instance2);
    });
  });

  describe("Reset Instance", () => {
    it("should reset the singleton instance", () => {
      const instance1 = new DatabaseManager(mockClient);
      DatabaseManager.resetInstance();
      const instance2 = new DatabaseManager(mockClient);
      expect(instance1).not.toBe(instance2);
    });
  });
});
