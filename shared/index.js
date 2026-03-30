const db = require('./db');
const auth = require('./auth');
const serviceRegistry = require('./service-registry');
const serviceClient = require('./service-client');

module.exports = {
  db,
  auth,
  serviceRegistry,
  serviceClient
};
