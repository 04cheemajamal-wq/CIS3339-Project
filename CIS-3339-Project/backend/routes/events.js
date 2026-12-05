// This file contains API endpoints for interacting with the "events" collection in the MongoDB database
const express = require("express");
const router = express.Router();

// Authentication, authorization, organization access, and error-handling utilities
const requireAuth = require('../auth/requireAuth');
const requireRole = require('../auth/requireRole');
const withOrg = require('../utils/withOrg');
const HttpError = require('../utils/HttpError');

// importing data model schemas
const { events, clients, services } = require("../models/models");

// API endpoint to get all events for org
router.get("/", requireAuth, (req, res, next) => {
  events
    .find(withOrg(req))
    .sort({ date: -1 })
    .exec((error, data) => {
      if (error) {
        return next(error);
      } else {
        return res.json(data);
      }
    });
});

// API endpoint to GET single event by ID
router.get("/id/:id", requireAuth, (req, res, next) => {
  events.findOne(withOrg(req, { _id: req.params.id }), (error, data) => {
    if (error) {
      return next(error);
    } else if (!data) {
      return next(new HttpError(404, "Event not found"));
    } else {
      res.json(data);
    }
  });
});

// API endpoint to GET events based on search query
router.get("/search/", requireAuth, (req, res, next) => {
  const dbQuery = withOrg(req);
  switch (req.query.searchBy) {
    case "name":
      dbQuery.name = { $regex: `${req.query.name}`, $options: "i" };
      break;
    case "date":
      dbQuery.date = req.query.eventDate;
      break;
    default:
      return next(new HttpError(400, "invalid searchBy"));
  }
  events.find(dbQuery, (error, data) => {
    if (error) {
      return next(error);
    } else {
      res.json(data);
    }
  });
});

// API endpoint to GET events for which a client is signed up
router.get("/client/:id", requireAuth, (req, res, next) => {
  events.find(withOrg(req, { attendees: req.params.id }), (error, data) => {
    if (error) {
      return next(error);
    } else {
      res.json(data);
    }
  });
});

// API endpoint to GET events for which a client is not signed up
router.get(
  "/client/:id/not-registered",
  requireAuth,
  async (req, res, next) => {
    try {
      const eventsNotRegistered = await events.find(
        withOrg(req, { attendees: { $nin: [req.params.id] } })
      );
      res.json(eventsNotRegistered);
    } catch (error) {
      next(error);
    }
  }
);

// API endpoint to GET attendee details for an event
router.get("/attendees/:id", requireAuth, (req, res, next) => {
  events.findOne(withOrg(req, { _id: req.params.id }), (error, event) => {
    if (error) {
      return next(error);
    } else {
      if (!event)
        return next(new HttpError(404, "Event not found"))
      else {
        const attendeeIds = event.attendees.map((attendee) =>
          attendee.toString()
        );
        clients.find(withOrg(req, { _id: { $in: attendeeIds } }, 'orgs'), (error, clientList) => {
          if (error) {
            return next(error);
          } else {
            res.json(clientList);
          }
        });
      }
    };
  });
});

// API endpoint to GET all events for a given service
router.get("/service/:id", requireAuth, async (req, res, next) => {
  try {
    const eventsWithService = await events
      .find(withOrg(req, { services: { $in: [req.params.id] } }))
      .select({ _id: 1, name: 1, date: 1, address: { line1: 1 } })
      .lean();
    res.json(eventsWithService);
  } catch (error) {
    next(error);
  }
});

// API endpoint to POST new event
router.post("/", requireAuth, requireRole('editor'), async (req, res, next) => {
  try {
    const { name, services: serviceIds, date, address, description, attendees: attendeeIds } = req.body;

    // Verify services belong to user's org using withOrg
    if (serviceIds && serviceIds.length > 0) {
      const validServices = await services.find(withOrg(req, { _id: { $in: serviceIds } }));
      if (validServices.length !== serviceIds.length) {
        return next(new HttpError(400, "One or more services do not belong to your organization"));
      }
    }

    // Verify attendees belong to user's org using withOrg
    if (attendeeIds && attendeeIds.length > 0) {
      const validClients = await clients.find(withOrg(req, { _id: { $in: attendeeIds } }, 'orgs'));
      if (validClients.length !== attendeeIds.length) {
        return next(new HttpError(400, "One or more attendees do not belong to your organization"));
      }
    }

    const newEvent = {
      org: req.user.orgId,
      name,
      services: serviceIds,
      date,
      address,
      description,
      attendees: attendeeIds || []
    };

    events.create(newEvent, (error, data) => {
      if (error) {
        return next(error);
      } else {
        res.status(200).send("New event created successfully");
      }
    });
  } catch (error) {
    next(error);
  }
});

// API endpoint to PUT -> update event (Explicit allow-listing)
router.put("/update/:id", requireAuth, requireRole('editor'), async (req, res, next) => {
  try {
    const { name, services: serviceIds, date, address, description, attendees: attendeeIds } = req.body;

    if (serviceIds && serviceIds.length > 0) {
      const validServices = await services.find(withOrg(req, { _id: { $in: serviceIds } }));
      if (validServices.length !== serviceIds.length) {
        return next(new HttpError(400, "One or more services do not belong to your organization"));
      }
    }

    if (attendeeIds && attendeeIds.length > 0) {
      const validClients = await clients.find(withOrg(req, { _id: { $in: attendeeIds } }, 'orgs'));
      if (validClients.length !== attendeeIds.length) {
        return next(new HttpError(400, "One or more attendees do not belong to your organization"));
      }
    }

    const updateData = { name, services: serviceIds, date, address, description, attendees: attendeeIds };

    events.findOneAndUpdate(
      withOrg(req, { _id: req.params.id }),
      updateData,
      { new: true, runValidators: true },
      (error, data) => {
        if (error) {
          return next(error);
        } else if (!data) {
          return next(new HttpError(404, "Event not found"));
        } else {
          res.status(200).send("Event updated successfully");
        }
      }
    );
  } catch (error) {
    next(error);
  }
});

// API endpoint to PUT -> add attendee to event
router.put("/register", requireAuth, requireRole('editor'), async (req, res, next) => {
  try {
    const event = await events.findOne(
      withOrg(req, { _id: req.query.event })
    );

    if (!event) {
      return next(new HttpError(404, "Event not found"));
    }

    const client = await clients.findOne(
      withOrg(req, { _id: req.query.client }, 'orgs')
    );

    if (!client) {
      return next(new HttpError(404, "Client not found"));
    }

    if (event.attendees.some(id => id.toString() === req.query.client)) {
      return res.status(200).json({ message: "Already registered" });
    }

    const updatedEvent = await events.findOneAndUpdate(
      withOrg(req, { _id: req.query.event }),
      { $addToSet: { attendees: req.query.client } },
      { new: true, runValidators: true }
    );

    return res.status(200).json(updatedEvent);

  } catch (error) {
    next(error);
  }
});

// API endpoint to PUT -> remove attendee from event
router.put("/deregister", requireAuth, requireRole('editor'), async (req, res, next) => {
  try {
    const event = await events.findOne(
      withOrg(req, { _id: req.query.event })
    );

    if (!event) {
      return next(new HttpError(404, "Event not found"));
    }

    const client = await clients.findOne(
      withOrg(req, { _id: req.query.client }, 'orgs')
    );

    if (!client) {
      return next(new HttpError(404, "Client not found"));
    }

    if (!event.attendees.some(id => id.toString() === req.query.client)) {
      return res.status(200).json({ message: "Not registered" });
    }

    const updatedEvent = await events.findOneAndUpdate(
      withOrg(req, { _id: req.query.event }),
      { $pull: { attendees: req.query.client } },
      { new: true, runValidators: true }
    );

    return res.status(200).json(updatedEvent);

  } catch (error) {
    next(error);
  }
});

// API endpoint to hard DELETE event by ID
router.delete("/:id", requireAuth, requireRole('editor'), (req, res, next) => {
  events.findOne(withOrg(req, { _id: req.params.id }), (error, data) => {
    if (error) {
      return next(error);
    } else if (!data) {
      return next(new HttpError(404, "Event not found"));
    } else {
      if (data.attendees.length === 0) {
        events.findOneAndDelete(
          withOrg(req, { _id: req.params.id }),
          (error, deleted) => {
            if (error) {
              return next(error);
            } else if (!deleted) {
              return next(new HttpError(404, "Event not found"));
            } else {
              res.status(200).send("Event deleted successfully");
            }
          }
        );
      } else {
        return next(new HttpError(400, "Event has attendees and can't be deleted."));
      }
    }
  });
});

// GET event attendance for the past two months for dashboard
router.get("/attendance", requireAuth, (req, res, next) => {
  const twoMonthsAgo = new Date();
  twoMonthsAgo.setMonth(twoMonthsAgo.getMonth() - 2);
  events
    .find(withOrg(req, { date: { $gte: twoMonthsAgo } }))
    .sort({ date: 1 })
    .exec((error, data) => {
      if (error) {
        return next(error);
      } else {
        res.json(data);
      }
    });
});

module.exports = router;
