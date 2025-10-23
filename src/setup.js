const { Client } = require("node-appwrite");
const { config, validateConfig } = require("./utils/config");
const AppwriteService = require("./services/AppwriteService");
const logger = require("./utils/logger");
const { writeFileSync } = require("fs");

async function saveConfiguration(result) {
  const configData = {
    VITE_APPWRITE_ENDPOINT: config.appwrite.endpoint,
    VITE_APPWRITE_PROJECT_ID: config.appwrite.projectId,
    VITE_APPWRITE_DATABASE_ID: result.databaseId,
    ...Object.entries(result.collections).reduce((acc, [name, id]) => {
      acc[
        `VITE_APPWRITE_${name.split(" ").join("_").toUpperCase()}_COLLECTION_ID`
      ] = id;
      return acc;
    }, {}),
  };

  logger.info(
    "Configuration saved to .env.local: ",
    JSON.stringify(configData, null, 2)
  );

  writeFileSync(
    "../.env.local",
    Object.entries(configData)
      .map(([key, value]) => `${key}=${value}`)
      .join("\n")
  );
}

async function setup() {
  try {
    validateConfig();

    const client = new Client()
      .setEndpoint(config.appwrite.endpoint)
      .setProject(config.appwrite.projectId)
      .setKey(config.appwrite.apiKey);

    const appwriteService = new AppwriteService(client);
    const result = await appwriteService.initialize(config.database.name);

    await saveConfiguration(result);

    logger.info("Setup completed successfully.");

    const databaseInfo = await appwriteService.getDatabaseInfo();
    logger.info("Database details:", databaseInfo);
  } catch (error) {
    logger.error("Setup failed:", error);
    process.exit(1);
  }
}

if (require.main === module) {
  setup();
}

module.exports = setup;
