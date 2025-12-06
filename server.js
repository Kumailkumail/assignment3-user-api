const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const passport = require('passport');
const passportJWT = require('passport-jwt');
const jwt = require('jsonwebtoken');
const userService = require('./user-service.js');

// Load environment variables from .env if available
dotenv.config();

const app = express();

// Configure HTTP port; default to 8080 if not provided
const HTTP_PORT = process.env.PORT || 8080;

// Extract the JWT strategy and helper from passport-jwt
const ExtractJwt = passportJWT.ExtractJwt;
const JwtStrategy = passportJWT.Strategy;

// Configure options for JWT extraction and validation
const jwtOptions = {
  jwtFromRequest: ExtractJwt.fromAuthHeaderWithScheme('JWT'),
  secretOrKey: process.env.JWT_SECRET,
};

// Define the strategy used by passport to validate an incoming JWT
const strategy = new JwtStrategy(jwtOptions, function (jwt_payload, next) {
  // If the payload exists, pass a user object containing the _id and userName
  if (jwt_payload) {
    next(null, {
      _id: jwt_payload._id,
      userName: jwt_payload.userName,
    });
  } else {
    next(null, false);
  }
});

// Attach passport strategy and initialize middleware
passport.use(strategy);
app.use(passport.initialize());

// Enable JSON body parsing and CORS
app.use(express.json());
app.use(cors());

// Route: Register a new user
app.post('/api/user/register', (req, res) => {
  userService
    .registerUser(req.body)
    .then((msg) => {
      res.json({ message: msg });
    })
    .catch((msg) => {
      res.status(422).json({ message: msg });
    });
});

// Route: Authenticate a user and return a JWT
app.post('/api/user/login', (req, res) => {
  userService
    .checkUser(req.body)
    .then((user) => {
      const payload = {
        _id: user._id,
        userName: user.userName,
      };
      // Sign the payload with our secret
      const token = jwt.sign(payload, process.env.JWT_SECRET);
      res.json({ message: 'login successful', token });
    })
    .catch((msg) => {
      res.status(422).json({ message: msg });
    });
});

// Route: Retrieve the current user's favourites list
app.get(
  '/api/user/favourites',
  passport.authenticate('jwt', { session: false }),
  (req, res) => {
    userService
      .getFavourites(req.user._id)
      .then((data) => {
        res.json(data);
      })
      .catch((msg) => {
        res.status(422).json({ error: msg });
      });
  }
);

// Route: Add an item to the current user's favourites list
app.put(
  '/api/user/favourites/:id',
  passport.authenticate('jwt', { session: false }),
  (req, res) => {
    userService
      .addFavourite(req.user._id, req.params.id)
      .then((data) => {
        res.json(data);
      })
      .catch((msg) => {
        res.status(422).json({ error: msg });
      });
  }
);

// Route: Remove an item from the current user's favourites list
app.delete(
  '/api/user/favourites/:id',
  passport.authenticate('jwt', { session: false }),
  (req, res) => {
    userService
      .removeFavourite(req.user._id, req.params.id)
      .then((data) => {
        res.json(data);
      })
      .catch((msg) => {
        res.status(422).json({ error: msg });
      });
  }
);

// Start the server after establishing a database connection
userService
  .connect()
  .then(() => {
    app.listen(HTTP_PORT, () => {
      console.log('API listening on: ' + HTTP_PORT);
    });
  })
  .catch((err) => {
    console.log('unable to start the server: ' + err);
    process.exit(1);
  });