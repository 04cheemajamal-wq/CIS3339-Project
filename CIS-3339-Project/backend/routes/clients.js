// This file stores all the API endpoints for making calls to the "clients" collection in the MongoDB database

// Import functionalities
const express = require('express');
const router = express.Router();

// Middleware for authorization and error handling
const requireAuth = require('../auth/requireAuth');
const requireRole = require('../auth/requireRole');
const withOrg = require('../utils/withOrg');
const HttpError = require('../utils/HttpError');

// importing data model schemas
const { clients, events } = require('../models/models');

// API Endpoint to Get all clients
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const cli = await clients.find(withOrg(req, {}, 'orgs'));
    res.json(cli);
  } catch (err) {
    next(err);
  }
});

// API endpoint to GET single client by ID
router.get('/id/:id', requireAuth, (req, res, next) => {
  clients.findOne(withOrg(req, { _id: req.params.id }, 'orgs'), (error, data) => {
    if (error) {
      return next(error);
    } else if (!data) {
      return next(new HttpError(404, 'Client not found'));
    } else {
      res.json(data);
    }
  });
});

// API endpoint to GET entries based on search query
// Ex: '...?firstName=Bob&lastName=&searchBy=name'
router.get('/search', requireAuth, (req, res, next) => {
  const dbQuery = withOrg(req, {}, 'orgs');
  let queryArray = [];
  let regexOptions = 'i';

  switch (req.query.searchBy) {
    case "name":
      if (req.query.firstName) {
        const firstNameRegex = new RegExp(
          `.*${req.query.firstName}.*`,
          regexOptions
        );
        queryArray.push({ firstName: { $regex: firstNameRegex } });
      }
      if (req.query.lastName) {
        const lastNameRegex = new RegExp(
          `.*${req.query.lastName}.*`,
          regexOptions
        );
        queryArray.push({ lastName: { $regex: lastNameRegex } });
      }
      break;
    case "number":
      if (req.query.phoneNumber) {
        const phoneNumberRegex = new RegExp(
          `.*${req.query.phoneNumber}.*`,
          regexOptions
        );
        queryArray.push({
          "phoneNumber.primary": { $regex: phoneNumberRegex },
        });
      }
      break;
    default:
      return next(new HttpError(400, "invalid searchBy"));
  }

  if (queryArray.length > 0) {
    dbQuery["$and"] = queryArray;
  }

  clients.find(dbQuery, (error, data) => {
    if (error) {
      return next(error);
    } else {
      res.json(data);
    }
  });
});

// POST create new client
router.post('/', requireAuth, requireRole('editor'), (req, res, next) => {
  const newClient = { ...req.body };
  delete newClient.orgs; // Prevent unauthenticated org injection
  newClient.orgs = [req.user.orgId];

  clients.create(newClient, (error, data) => {
    if (error) {
      return next(error);
    } else {
      res.status(200).send("New client created successfully");
    }
  });
});

// API endpoint to PUT update client
router.put("/update/:id", requireAuth, requireRole('editor'), (req, res, next) => {
  const { firstName, middleName, lastName, email, phoneNumber, address } = req.body;
  const updateData = { firstName, middleName, lastName, email, phoneNumber, address };

  clients.findOneAndUpdate(
    withOrg(req, { _id: req.params.id }, 'orgs'),
    updateData,
    { new: true },
    (error, data) => {
      if (error) {
        return next(error);
      } else if (!data) {
        return next(new HttpError(404, "Client not found."));
      } else {
        res.status(201).send("Client updated successfully");
      }
    }
  );
});

// API endpoint to hard delete client by ID, can only be done if client is not signed up for events
router.delete("/:id", requireAuth, requireRole('editor'), (req, res, next) => {
  clients.findOne(withOrg(req, { _id: req.params.id }, 'orgs'), (error, data) => {
    if (error) {
      return next(error);
    } else if (!data) {
      return next(new HttpError(404, "Client not found"));
    } else {
      events.find({ attendees: req.params.id, org: req.user.orgId }, (error, eventData) => {
        if (error) {
          return next(error);
        } else {
          // only delete client if client is not signed up for any event
          if (eventData.length === 0)
            clients.findOneAndDelete(withOrg(req, { _id: req.params.id }, 'orgs'), (error, deleted) => {
              if (error) {
                return next(error);
              } else if (!deleted) {
                return next(new HttpError(404, 'Client not found'));
              } else {
                res.status(200).send("Client deleted successfully");
              }
            });
          else
            return next(new HttpError(400, "Client is signed up for events and can't be deleted."));
        }
      });
    }
  });
});

// GET clients by zip code for dashboard
router.get('/byzip', requireAuth, (req, res, next) => {
  clients.aggregate(
    [
      {
        $match: {
          orgs: new mongoose.Types.ObjectId(req.user.orgId),
          "address.zip": { $exists: true, $ne: "" }
        }
      },
      {
        $group: {
          _id: "$address.zip",
          count: { $sum: 1 }
        }
      }
    ],
    (error, data) => {
      if (error) {
        return next(error);
      } else {
        return res.json(data);
      }
    }
  );
});

module.exports = router;
