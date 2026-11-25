let jwt = require('jsonwebtoken');

module.exports = (req, res, next) => {
  try {
    let authheader = req.headers.authorization;
    if (!authheader) return res.status(401).json({ inbox: 'you are a hacker sorry cannot work' });

    let token = authheader.split(' ')[1];
    let decode = jwt.verify(token, process.env.JWT_SECRET);

    req.user = decode;
    req.userId = decode.id; // FIX: This was missing

    next();
  } catch (err) {
    res.status(401).json({ inbox: 'server error or invalid token' });
  }
};