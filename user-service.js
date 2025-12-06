const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Schema definition for a user. Each user has a unique userName,
// a hashed password, and an array of favourites (strings representing work IDs).
const userSchema = new mongoose.Schema({
  userName: {
    type: String,
    unique: true,
    required: true,
  },
  password: {
    type: String,
    required: true,
  },
  favourites: [String],
});

const User = mongoose.model('User', userSchema);

let connection = null;

/**
 * Connect to MongoDB using the provided connection string.
 * This must be called before any other operations are attempted.
 *
 * @param {string} connectionString MongoDB connection string
 * @returns {Promise<void>}
 */
function connect(connectionString = process.env.MONGO_URL) {
  return new Promise((resolve, reject) => {
    if (connection) {
      return resolve();
    }
    mongoose.connect(connectionString, { useNewUrlParser: true, useUnifiedTopology: true })
      .then(() => {
        connection = mongoose.connection;
        resolve();
      })
      .catch((err) => {
        reject(err);
      });
  });
}

/**
 * Register a new user in the system.
 * Validates that passwords match and that the userName is unique.
 *
 * @param {{ userName: string, password: string, password2: string }} userData
 * @returns {Promise<string>} A promise that resolves with a success message or rejects with an error
 */
function registerUser(userData) {
  return new Promise((resolve, reject) => {
    if (!userData.userName || !userData.password) {
      return reject('userName and password are required');
    }
    if (userData.password !== userData.password2) {
      return reject('Passwords do not match');
    }

    User.findOne({ userName: userData.userName })
      .then((existingUser) => {
        if (existingUser) {
          throw new Error('User Name already taken');
        }
        const newUser = new User({
          userName: userData.userName,
          password: bcrypt.hashSync(userData.password, 10),
          favourites: [],
        });
        return newUser.save();
      })
      .then(() => resolve('user registered successfully'))
      .catch((err) => reject(err.message || err));
  });
}

/**
 * Authenticate a user with a userName and password.
 *
 * @param {{ userName: string, password: string }} userData
 * @returns {Promise<object>} Resolves with the user document if credentials are valid
 */
function checkUser(userData) {
  return new Promise((resolve, reject) => {
    if (!userData.userName || !userData.password) {
      return reject('userName and password are required');
    }
    User.findOne({ userName: userData.userName })
      .then((user) => {
        if (!user) {
          throw new Error('Unable to find user');
        }
        if (!bcrypt.compareSync(userData.password, user.password)) {
          throw new Error('Incorrect Password');
        }
        resolve(user);
      })
      .catch((err) => reject(err.message || err));
  });
}

/**
 * Retrieve the favourites list for a given user.
 *
 * @param {string} userId MongoDB ObjectId of the user
 * @returns {Promise<Array>} Resolves with the array of favourites
 */
function getFavourites(userId) {
  return new Promise((resolve, reject) => {
    User.findById(userId)
      .then((user) => {
        if (!user) {
          throw new Error('Unable to find user');
        }
        resolve(user.favourites);
      })
      .catch((err) => reject(err.message || err));
  });
}

/**
 * Add a favourite work to the user's favourites list.
 *
 * @param {string} userId MongoDB ObjectId of the user
 * @param {string} workId The identifier of the work to add to favourites
 * @returns {Promise<Array>} Resolves with the updated favourites array
 */
function addFavourite(userId, workId) {
  return new Promise((resolve, reject) => {
    User.findById(userId)
      .then((user) => {
        if (!user) {
          throw new Error('Unable to find user');
        }
        if (!user.favourites.includes(workId)) {
          user.favourites.push(workId);
        }
        return user.save();
      })
      .then((user) => resolve(user.favourites))
      .catch((err) => reject(err.message || err));
  });
}

/**
 * Remove a favourite work from the user's favourites list.
 *
 * @param {string} userId MongoDB ObjectId of the user
 * @param {string} workId The identifier of the work to remove
 * @returns {Promise<Array>} Resolves with the updated favourites array
 */
function removeFavourite(userId, workId) {
  return new Promise((resolve, reject) => {
    User.findById(userId)
      .then((user) => {
        if (!user) {
          throw new Error('Unable to find user');
        }
        user.favourites = user.favourites.filter((fav) => fav !== workId);
        return user.save();
      })
      .then((user) => resolve(user.favourites))
      .catch((err) => reject(err.message || err));
  });
}

module.exports = {
  connect,
  registerUser,
  checkUser,
  getFavourites,
  addFavourite,
  removeFavourite,
};