exports.isAdmin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') return next();
  return res.status(403).json({ status: 403, error: 'Admin role required' });
};

exports.isMentor = (req, res, next) => {
  if (req.user && req.user.role === 'mentor') return next();
  return res.status(403).json({ status: 403, error: 'Mentor role required' });
};
 