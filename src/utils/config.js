require("dotenv").config();

const config = {
  appwrite: {
    endpoint: process.env.APPWRITE_ENDPOINT,
    projectId: process.env.APPWRITE_PROJECT_ID,
    apiKey: process.env.APPWRITE_API_KEY,
  },
  database: {
    name: process.env.APPWRITE_DATABASE_NAME,
  },
};

const validateConfig = () => {
  const required = ["endpoint", "projectId", "apiKey"];
  const missing = required.filter((key) => !config.appwrite[key]);

  if (missing.length > 0) {
    throw new Error(`Missing required config: ${missing.join(", ")}`);
  }
};

module.exports = { config, validateConfig };
