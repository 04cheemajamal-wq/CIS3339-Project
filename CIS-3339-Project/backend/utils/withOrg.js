module.exports = function withOrg(req, query = {}, field = 'org') {
  if (field === 'orgs') {
    return {
      ...query,
      orgs: req.user.orgId
    };
  }
  return {
    ...query,
    org: req.user.orgId
  };
}