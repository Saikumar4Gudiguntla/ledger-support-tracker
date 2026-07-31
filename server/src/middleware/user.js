// No login wall — anyone with the link can use the app. We still tag every
// change with a display name (sent from the browser) so the activity log
// stays useful for the team. If no name is set yet, it falls back to "Team member".
function attachUser(req, res, next) {
  const name = (req.headers['x-user-name'] || '').toString().trim();
  req.user = { name: name || 'Team member' };
  next();
}

module.exports = { attachUser };
