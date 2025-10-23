const { ID } = require("node-appwrite");

const getRelationshipDefinitions = () => [
  {
    collection: "invoices",
    attributes: [
      {
        key: "items",
        type: "relationship",
        required: false,
        array: false,
        relatedCollection: "items",
        relationType: "oneToMany",
        twoWay: false,
        twoWayKey: ID.unique(),
        onDelete: "cascade",
      },
      {
        key: "billed_from",
        type: "relationship",
        required: false,
        array: false,
        relatedCollection: "billing addresses",
        relationType: "oneToOne",
        twoWay: false,
        twoWayKey: ID.unique(),
        onDelete: "cascade",
      },
      {
        key: "billed_to",
        type: "relationship",
        required: false,
        array: false,
        relatedCollection: "billing addresses",
        relationType: "oneToOne",
        twoWay: false,
        twoWayKey: ID.unique(),
        onDelete: "cascade",
      },
    ],
  },
  {
    collection: "transactions",
    attributes: [
      {
        key: "category",
        type: "relationship",
        required: false,
        array: false,
        relatedCollection: "categories",
        relationType: "manyToOne",
        twoWay: false,
        twoWayKey: ID.unique(),
        onDelete: "restrict",
      },
      {
        key: "payer_payee",
        type: "relationship",
        required: false,
        array: false,
        relatedCollection: "parties",
        relationType: "manyToOne",
        twoWay: false,
        twoWayKey: ID.unique(),
        onDelete: "restrict",
      },
    ],
  },
];

module.exports = { getRelationshipDefinitions };
