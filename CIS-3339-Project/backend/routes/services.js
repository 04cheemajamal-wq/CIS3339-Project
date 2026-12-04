// This file contains API endpoints for interacting with the "services" collection of the MongoDB database
const express = require('express');
const router = express.Router();

// import services schema
const { services, events } = require('../models/models');

// Middleware for authorization and error handling
const requireAuth = require('../auth/requireAuth');
const requireRole = require('../auth/requireRole');
const HttpError = require('../utils/HttpError');

// org id from environment
const org = process.env.ORG_ID;

// API endpoint to get all services for org
router.get('/', requireAuth, (req, res, next) => {
  services
    .find({ org: org }, (error, data) => {
      if (error) {
        return next(error);
      } else {
        res.json(data);
      }
    })
    .sort({ updatedAt: -1 });
});

// API endpoint to GET single service by ID
router.get('/id/:id', requireAuth, (req, res, next) => {
  services.findOne({ _id: req.params.id, org: org }, (error, data) => {
    if (error) {
      return next(error);
    } else if (!data) {
      return next(new HttpError(404, 'Service not found'));
    } else {
      res.json(data);
    }
  });
});

// API endpoint to GET entries based on search query
router.get('/search', requireAuth, (req, res, next) => {
  const dbQuery = { org: org };
  switch (req.query.searchBy) {
    case 'name':
      dbQuery.name = { $regex: `${req.query.name}`, $options: "i" };
      break;
    case 'description':
      dbQuery.description = {
        $regex: `${req.query.description}`,
        $options: "i",
      };
      break;
    default:
      return next(new HttpError(400, 'invalid searchBy'));
  }
  services.find(dbQuery, (error, data) => {
    if (error) {
      return next(error);
    } else {
      res.json(data);
    }
  });
});

// API endpoint to POST new service
router.post('/', requireAuth, requireRole('editor'), (req, res, next) => {
  const newService = req.body;
  newService.org = org;
  services.create(newService, (error, data) => {
    if (error) {
      return next(error);
    } else {
      return res.status(200).send('New service created successfully');
    }
  });
});

// API endpoint to PUT -> update service
router.put('/update/:id', requireAuth, requireRole('editor'), (req, res, next) => {
  services.findOneAndUpdate(
    { _id: req.params.id, org: org },
    req.body,
    (error, data) => {
      if (error) {
        return next(error);
      } else if (!data) {
        return next(new HttpError(404, "Service not found."));
      } else {
        res.status(201).send('Service updated successfully');
      }
    }
  );
});

// API endpoint to hard DELETE service by ID
router.delete('/:id', requireAuth, requireRole('editor'), async (req, res, next) => {
  try {
    // only delete service if no events are using that service
    const serviceEvents = await events.find({ services: req.params.id, org: org });

    if (serviceEvents.length !== 0) {
      return next(new HttpError(400, 'Service can not be deleted since it is being used by events.'));
    }

    const deletedService = await services.findOneAndDelete({ _id: req.params.id, org: org });
    if (!deletedService) {
      return next(new HttpError(404, 'Service not found'));
    }

    res.status(200).send('Service deleted successfully');
  } catch (error) {
    next(error);
  }
});

module.exports = router;
