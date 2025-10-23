// src/services/CollectionManager.js
const { ID } = require("node-appwrite");
const logger = require("../utils/logger");
const { getCollectionDefinitions } = require("../definitions/collections");
const { getRelationshipDefinitions } = require("../definitions/relationships");

class CollectionManager {
  constructor(databaseManager) {
    if (!databaseManager) {
      throw new Error("DatabaseManager instance is required");
    }
    this.databaseManager = databaseManager;
    this.databases = databaseManager.databases;
    this.collections = new Map();
  }

  async createCollection(definition) {
    try {
      logger.info(`Creating collection: ${definition.name}`);

      const collection = await this.databases.createCollection(
        this.databaseManager.databaseId,
        ID.unique(),
        definition.name,
        definition.permissions,
        true,
        true
      );

      this.collections.set(definition.name, collection.$id);

      for (const attr of definition.attributes) {
        await this.createAttribute(collection.$id, attr);
      }

      return collection;
    } catch (error) {
      logger.error(`Failed to create collection ${definition.name}:`, error);
      throw error;
    }
  }

  async createAttribute(collectionId, attribute) {
    try {
      logger.info(`Creating attribute: ${attribute.key}`);
      await this._createAttributeByType(collectionId, attribute);
      await this.waitForAttribute(collectionId, attribute.key);
    } catch (error) {
      logger.error(`Failed to create attribute ${attribute.key}:`, error);
      throw error;
    }
  }

  async _createAttributeByType(collectionId, attribute) {
    const databaseId = this.databaseManager.databaseId;
    const baseAttributeParams = {
      databaseId,
      collectionId,
      key: attribute.key,
      required: attribute.required,
      default: attribute.default,
      array: attribute.array || false,
    };

    const attributeHandlers = {
      string: () =>
        this._createStringBasedAttribute(baseAttributeParams, attribute),
      double: () => this._createFloatAttribute(baseAttributeParams, attribute),
      integer: () =>
        this._createIntegerAttribute(baseAttributeParams, attribute),
      boolean: () =>
        this._createBooleanAttribute(baseAttributeParams, attribute),
      datetime: () =>
        this._createDatetimeAttribute(baseAttributeParams, attribute),
    };

    const handler = attributeHandlers[attribute.type];
    if (!handler) {
      throw new Error(`Unsupported attribute type: ${attribute.type}`);
    }

    return handler();
  }

  async _createStringBasedAttribute(baseParams, attribute) {
    const stringFormatHandlers = {
      enum: () =>
        this.databases.createEnumAttribute(
          baseParams.databaseId,
          baseParams.collectionId,
          baseParams.key,
          attribute.elements,
          baseParams.required,
          baseParams.default,
          baseParams.array
        ),
      email: () =>
        this.databases.createEmailAttribute(
          baseParams.databaseId,
          baseParams.collectionId,
          baseParams.key,
          baseParams.required,
          baseParams.default,
          baseParams.array
        ),
      url: () =>
        this.databases.createUrlAttribute(
          baseParams.databaseId,
          baseParams.collectionId,
          baseParams.key,
          baseParams.required,
          baseParams.default,
          baseParams.array
        ),
      default: () =>
        this.databases.createStringAttribute(
          baseParams.databaseId,
          baseParams.collectionId,
          baseParams.key,
          attribute.size || 255,
          baseParams.required,
          baseParams.default,
          baseParams.array
        ),
    };

    const handler =
      stringFormatHandlers[attribute.format] || stringFormatHandlers.default;
    return handler();
  }

  async _createFloatAttribute(baseParams, attribute) {
    return this.databases.createFloatAttribute(
      baseParams.databaseId,
      baseParams.collectionId,
      baseParams.key,
      baseParams.required,
      attribute.min,
      attribute.max,
      baseParams.default,
      baseParams.array
    );
  }

  async _createIntegerAttribute(baseParams, attribute) {
    return this.databases.createIntegerAttribute(
      baseParams.databaseId,
      baseParams.collectionId,
      baseParams.key,
      baseParams.required,
      attribute.min,
      attribute.max,
      baseParams.default,
      baseParams.array
    );
  }

  async _createBooleanAttribute(baseParams) {
    return this.databases.createBooleanAttribute(
      baseParams.databaseId,
      baseParams.collectionId,
      baseParams.key,
      baseParams.required,
      baseParams.default,
      baseParams.array
    );
  }

  async _createDatetimeAttribute(baseParams) {
    return this.databases.createDatetimeAttribute(
      baseParams.databaseId,
      baseParams.collectionId,
      baseParams.key,
      baseParams.required,
      baseParams.default,
      baseParams.array
    );
  }

  async createRelationships() {
    const relationships = getRelationshipDefinitions();

    for (const rel of relationships) {
      const sourceCollectionId = this.collections.get(rel.collection);
      if (!sourceCollectionId) {
        throw new Error(`Source collection ${rel.collection} not found`);
      }

      for (const attr of rel.attributes) {
        await this._createRelationshipAttribute(
          sourceCollectionId,
          rel.collection,
          attr
        );
      }
    }
  }

  async _createRelationshipAttribute(
    sourceCollectionId,
    sourceCollectionName,
    attr
  ) {
    const targetCollectionId = this.collections.get(attr.relatedCollection);

    if (!targetCollectionId) {
      throw new Error(`Target collection ${attr.relatedCollection} not found`);
    }

    logger.info(
      `Creating relationship: ${sourceCollectionName}.${attr.key} -> ${attr.relatedCollection}`
    );

    const relationshipOptions = {
      databaseId: this.databaseManager.databaseId,
      collectionId: sourceCollectionId,
      relatedCollectionId: targetCollectionId,
      relationType: attr.relationType,
      twoWay: attr.twoWay || false,
      key: attr.key,
      twoWayKey: attr.twoWayKey || null,
      onDelete: attr.onDelete || null,
    };

    await this._storeAttributeDetails(sourceCollectionId, attr.key, {
      type: "relationship",
      key: attr.key,
      relatedCollection: targetCollectionId,
    });

    console.log(
      `
        databaseId: ${relationshipOptions.databaseId}
        collectionId: ${relationshipOptions.collectionId}
        relatedCollectionId: ${relationshipOptions.relatedCollectionId}
        relationType: ${relationshipOptions.relationType}
        twoWay: ${relationshipOptions.twoWay}
        key: ${relationshipOptions.key}
        twoWayKey: ${relationshipOptions.twoWayKey}
        onDelete: ${relationshipOptions.onDelete}
      `
    );

    try {
      await this.databases.createRelationshipAttribute(
        relationshipOptions.databaseId,
        relationshipOptions.collectionId,
        relationshipOptions.relatedCollectionId,
        relationshipOptions.relationType,
        relationshipOptions.twoWay,
        relationshipOptions.key,
        relationshipOptions.twoWayKey,
        relationshipOptions.onDelete
      );

      await this.waitForAttribute(sourceCollectionId, attr.key);
    } catch (error) {
      logger.error(
        `Failed to create relationship attribute ${attr.key} for collection ${sourceCollectionName}:`,
        error
      );
    }
  }

  async _storeAttributeDetails(collectionId, attributeKey, details) {
    if (!this._attributeRegistry) {
      this._attributeRegistry = new Map();
    }

    const collectionAttributes =
      this._attributeRegistry.get(collectionId) || new Map();
    collectionAttributes.set(attributeKey, details);
    this._attributeRegistry.set(collectionId, collectionAttributes);
  }

  async getAttributeDetails(collectionId, attributeKey) {
    const collectionAttributes = this._attributeRegistry?.get(collectionId);
    return collectionAttributes?.get(attributeKey);
  }

  async resolveRelationshipReference(relationships) {
    for (const rel of relationships) {
      const sourceCollectionId = this.collections.get(rel.collection);

      if (!sourceCollectionId) {
        throw new Error(`Source collection ${rel.collection} not found`);
      }

      for (const attr of rel.attributes) {
        if (attr.twoWayKey && attr.twoWay) {
          const referencedAttr = await this._resolveAttributeReference(
            attr.twoWayKey,
            attr.relatedCollection
          );

          if (!referencedAttr) {
            throw new Error(`Referenced attribute ${attr.twoWayKey} not found`);
          }

          attr.twoWayKey = referencedAttr.key;
        }
      }
    }

    return relationships;
  }

  async _resolveAttributeReference(attributeId, collectionName) {
    const collectionId = this.collections.get(collectionName);
    if (!collectionId) {
      throw new Error(`Collection ${collectionName} not found`);
    }

    try {
      const { attributes } = await this.databases.listAttributes(
        this.databaseManager.databaseId,
        collectionId
      );

      return attributes.find((attr) => attr.$id === attributeId);
    } catch (error) {
      logger.error(
        `Failed to resolve attribute reference: ${attributeId}`,
        error
      );
      throw error;
    }
  }

  async setup() {
    try {
      const definitions = getCollectionDefinitions();

      // Create collections with their attributes
      for (const definition of Object.values(definitions)) {
        await this.createCollection(definition);
      }

      const relationships = getRelationshipDefinitions();
      const resolvedRelationships = await this.resolveRelationshipReference(
        relationships
      );

      for (const rel of resolvedRelationships) {
        const sourceCollectionId = this.collections.get(rel.collection);

        if (!sourceCollectionId) {
          throw new Error(`Source collection ${rel.collection} not found`);
        }

        for (const attr of rel.attributes) {
          await this._createRelationshipAttribute(
            sourceCollectionId,
            rel.collection,
            attr
          );
        }
      }

      return {
        collections: Object.fromEntries(this.collections),
      };
    } catch (error) {
      logger.error("Collection setup failed:", error);
      throw error;
    }
  }

  async waitForAttribute(collectionId, attributeKey, maxAttempts = 10) {
    for (let i = 0; i < maxAttempts; i++) {
      const collection = await this.databases.getCollection(
        this.databaseManager.databaseId,
        collectionId
      );

      const attribute = collection.attributes.find(
        (attr) => attr.key === attributeKey
      );

      if (attribute && attribute.status === "available") {
        return;
      }

      await new Promise((resolve) => setTimeout(resolve, 1000));
    }

    throw new Error(`Attribute ${attributeKey} failed to become available`);
  }
}

module.exports = CollectionManager;
