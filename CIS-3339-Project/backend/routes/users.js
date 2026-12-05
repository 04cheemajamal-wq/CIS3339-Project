// This file contains all API endpoints for interacting with the "users" collection in the MongoDB database
const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const { users } = require('../models/models');
const requireAuth = require('../auth/requireAuth');
const withOrg = require('../utils/withOrg');

// API endpoint to get all users for the current organization
router.get('/', requireAuth, async (req, res, next) => {
  try {
    // Fetch users for this org, excluding the password field for security
    const allUsers = await users.find(withOrg(req)).select('-password');
    res.json(allUsers);
  } catch (err) {
    next(err);
  }
});

// API endpoint to handle login
router.post('/login', async (req, res, next) => {
  const { username, password } = req.body;

  try {
    const orgId = req.body.org || process.env.ORG_ID;
    const user = await users.findOne({ username: username, org: orgId });
    
    // Use the exact same generic error message to prevent username enumeration
    const genericAuthError = { message: 'Invalid username or password' };

    if (!user) {
      return res.status(400).json(genericAuthError);
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json(genericAuthError);
    }

    const payload = {
      name: user.username,
      role: user.role,
      orgId: user.org // Crucial for tenant isolation and token validation!
    };

    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '30d' });
    res.json({ token });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
