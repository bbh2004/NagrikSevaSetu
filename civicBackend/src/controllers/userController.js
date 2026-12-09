// src/controllers/userController.js
// ─────────────────────────────────────────────────────────────
// User Controller
//
// Thin HTTP layer: extracts validated input, delegates to
// userService, and returns consistent JSON responses.
//
// Routes in this controller:
//   POST /api/users/sync                       → Create or update user in MongoDB
//   GET  /api/users/me                         → Get current user's profile
//   POST /api/users/admin/change-dept-password → Reset a department staff password
//   POST /api/users/fcm-token                  → Register FCM push token
// ─────────────────────────────────────────────────────────────

const {
  formatUserProfile,
  syncUserProfile,
  resetDepartmentPassword,
  registerUserFcmToken,
} = require('../services/userService');

/**
 * POST /api/users/sync
 * Creates or updates the authenticated Firebase user's MongoDB profile.
 * @access Private (requires Firebase token)
 */
const syncUser = async (req, res, next) => {
  try {
    const { name, phone } = req.body;
    const data = await syncUserProfile({
      firebaseUid: req.user.uid,
      email: req.user.email || '',
      name,
      phone,
    });

    res.status(200).json({
      success: true,
      message: 'User synced successfully',
      data,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/users/me
 * Returns the currently authenticated user's profile.
 * @access Private
 */
const getMyProfile = async (req, res, next) => {
  try {
    res.status(200).json({
      success: true,
      data: formatUserProfile(req.dbUser),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/users/admin/change-dept-password
 * Resets a department staff account's Firebase password.
 * @access Private (admin or main_officer only)
 */
const changeDeptPassword = async (req, res, next) => {
  try {
    const { deptCategory, newPassword } = req.body;
    await resetDepartmentPassword({ deptCategory, newPassword });

    res.status(200).json({
      success: true,
      message: `${deptCategory} department password reset successfully.`,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/users/fcm-token
 * Registers a device FCM token for push notifications.
 * @access Private
 */
const registerFcmToken = async (req, res, next) => {
  try {
    await registerUserFcmToken(req.dbUser, req.body.token);

    res.status(200).json({
      success: true,
      message: 'FCM token registered successfully.',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { syncUser, getMyProfile, changeDeptPassword, registerFcmToken };
