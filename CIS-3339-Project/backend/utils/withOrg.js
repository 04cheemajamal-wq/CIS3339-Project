const mongoose = require('mongoose');

module.exports = function withOrg(req, query = {}, field = 'org') {
  return {
    ...query,
    [field]: new mongoose.Types.ObjectId(req.user.orgId)
  };
};