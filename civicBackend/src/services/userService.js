// src/services/userService.js
// ─────────────────────────────────────────────────────────────
// User Service (Business Logic Layer)
//
// Encapsulates MongoDB and Firebase Admin operations for users:
//   - Profile syncing after Firebase authentication
//   - Formatting profile responses
//   - Admin-controlled department password resets
//   - FCM device token registration & rotation
// ─────────────────────────────────────────────────────────────

const admin = require('firebase-admin');
const User = require('../models/User');

/**
 * Creates a named error with an HTTP statusCode for errorHandler.
 * @param {string} message
 * @param {number} statusCode
 * @returns {Error}
 */
const createHttpError = (message, statusCode) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

/**
 * Formats a User Mongoose document for API responses.
 * @param {import('mongoose').Document} user
 * @param {{ includeDeptAlias?: boolean }} [options]
 * @returns {object}
 */
const formatUserProfile = (user, { includeDeptAlias = false } = {}) => {
  const profile = {
    id: user._id,
    firebaseUid: user.firebaseUid,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    department: user.department,
  };

  if (includeDeptAlias) {
    // Alias department as deptCategory for frontend compatibility.
    // The React AuthContext reads 'deptCategory' for routing decisions.
    profile.deptCategory = user.department;
  } else {
    profile.createdAt = user.createdAt;
  }

  return profile;
};

/**
 * Syncs a Firebase-authenticated user into MongoDB (idempotent upsert).
 * Only staff/admin accounts may re-link by email if their Firebase UID changed;
 * citizens always get a fresh record to prevent email takeover.
 * @param {{ firebaseUid: string, email: string, name: string, phone?: string | null }} params
 * @returns {Promise<object>}
 */
const syncUserProfile = async ({ firebaseUid, email, name, phone }) => {
  let user = await User.findOne({ firebaseUid });

  if (!user) {
    user = await User.findOne({ email });
    if (user && user.role !== 'citizen') {
      user.firebaseUid = firebaseUid;
      user.name = name;
      if (phone) user.phone = phone;
      await user.save();
    } else {
      user = await User.create({ firebaseUid, name, email, phone });
    }
  } else {
    user.name = name;
    if (phone) user.phone = phone;
    await user.save();
  }

  return formatUserProfile(user, { includeDeptAlias: true });
};

/**
 * Resets the Firebase password of a department staff account.
 * Authorization (admin / main_officer) and input validation are enforced
 * by route middleware before calling this service.
 * @param {{ deptCategory: string, newPassword: string }} params
 * @returns {Promise<{ deptCategory: string }>}
 */
const resetDepartmentPassword = async ({ deptCategory, newPassword }) => {
  const deptUser = await User.findOne({
    department: deptCategory,
    role: 'department_staff',
  });

  if (!deptUser) {
    throw createHttpError(
      `No staff account found for ${deptCategory} department.`,
      404
    );
  }

  await admin.auth().updateUser(deptUser.firebaseUid, {
    password: newPassword,
  });

  return { deptCategory };
};

/**
 * Registers an FCM push token for the current user, ensuring it is removed
 * from any other user record first and capping stored tokens at 5.
 * @param {import('mongoose').Document} dbUser
 * @param {string} token
 * @returns {Promise<void>}
 */
const registerUserFcmToken = async (dbUser, token) => {
  await User.updateMany(
    { fcmTokens: token },
    { $pull: { fcmTokens: token } }
  );

  if (!dbUser.fcmTokens.includes(token)) {
    dbUser.fcmTokens.push(token);
    if (dbUser.fcmTokens.length > 5) dbUser.fcmTokens.shift();
    await dbUser.save();
  }
};

module.exports = {
  formatUserProfile,
  syncUserProfile,
  resetDepartmentPassword,
  registerUserFcmToken,
};
