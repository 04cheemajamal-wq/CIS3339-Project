/// This file contains API endpoints for interacting with "org" collection in MongoDB database
const express = require('express');
const router = express.Router();
require('dotenv').config();

const { orgs } = require('../models/models');
const HttpError = require('../utils/HttpError');

// API endpoint to get org
router.get('/', (req, res, next) => {
  orgs.findOne({ _id: process.env.ORG_ID }, (error, data) => {
    if (error) {
      return next(error);
    } else if (!data) {
      return next(new HttpError(400, 'Organization not found'));
    } else {
      res.json(data.name);
    }
  });
});

module.exports = router;
