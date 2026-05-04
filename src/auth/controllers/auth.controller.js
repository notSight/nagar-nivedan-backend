import User from "../models/user.model.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import redisClient from '../../config/redis.js';

/**
 * @name registerUser
 * @description Registers a new user. Expects username, email, password and optional address in the request body.
 *              Creates a user record, issues a JWT cookie and returns basic user info.
 * @route POST /api/auth/register
 * @access public
 * @body { username, email, password, address }
 */
export const registerUser = async (req, res) => {
  const { username, email, password, address } = req.body;

  if (!username || !email || !password) {
    return res.status(400).json({ message: "All fields are required" });
  }

  function isValidGmail(email) {
    const gmailRegex = /^[a-zA-Z0-9._%+-]+@gmail\.com$/;
    return gmailRegex.test(email);
  }

  if (!isValidGmail(email)) {
    return res.status(400).json({
      message: "Only @gmail.com emails are allowed",
    });
  }

  const userAlreadyExists = await User.findOne({
    $or: [{ email }, { username }],
  });
  if (userAlreadyExists) {
    return res
      .status(400)
      .json({ message: "Account with this email already exists" });
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  try {
    const newUser = new User({ username, email, password: hashedPassword, address });
    const token = jwt.sign({ id: newUser._id }, process.env.JWT_SECRET, {
      expiresIn: "1h",
    });
    await newUser.save();

    res
      .cookie("token", token, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 3600000, // 1 hour
      })
      .status(201)
      .json({
        message: "User registered successfully",
        User: { id: newUser._id, username, email, role: newUser.role, address: newUser.address },
      });
  } catch (error) {
    res.status(500).json({ message: "Error registering user", error });
  }
};

/**
 * @name loginUser
 * @description Authenticates a user using email and password. On success issues a JWT cookie and returns basic user info.
 * @route POST /api/auth/login
 * @access public
 * @body { email, password }
 */
export const loginUser = async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email }).lean();
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (!bcrypt.compareSync(password, user.password)) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: "1h",
    });

    res
      .cookie("token", token, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 3600000, // 1 hour
      })
      .status(200)
      .json({ message: "Login successful", User: { id: user._id, email: user.email, username: user.username, role: user.role, address: user.address || {} } });
  } catch (error) {
    res.status(500).json({ message: "Error logging in", error });
  }
};

/**
 * @name logoutUser
 * @description Logs out a user by blacklisting the provided JWT (in Redis) and clearing the cookie.
 * @route POST /api/auth/logout
 * @access protected or public (token required to blacklist)
 * @headers Authorization: Bearer <token> or cookie `token`
 */
export const logoutUser = async (req, res) => {
  try {
    const token = req.cookies?.token || req.headers?.authorization?.split(' ')[1];
    if (!token) return res.status(400).json({ message: 'No token provided' });

    const decoded = jwt.decode(token);
    const now = Math.floor(Date.now() / 1000);
    const exp = decoded?.exp || now + 3600; // fallback 1 hour
    const ttl = Math.max(exp - now, 1);

    // Store blacklist key with TTL
    await redisClient.set(`bl_${token}`, '1', { EX: ttl });

    res.clearCookie('token', { httpOnly: true, sameSite: 'lax' }).status(200).json({ message: 'Logged out successfully' });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ message: 'Error logging out' });
  }
};

/**
 * @name addActiveComplaint
 * @description Helper to add a complaint id to a user's activeComplaints array. Used by complaint creation flows.
 * @param {String} userId - ObjectId of the user
 * @param {String} complaintId - ObjectId of the complaint
 * @returns {Boolean} true on success, false on failure
 */
export const addActiveComplaint = async (userId, complaintId) => {
  try {
    await User.findByIdAndUpdate(userId, { $addToSet: { activeComplaints: complaintId } });
    return true;
  } catch (err) {
    console.error('addActiveComplaint error:', err);
    return false;
  }
};

/**
 * @name removeActiveComplaint
 * @description Helper to remove a complaint id from a user's activeComplaints array. Used when a complaint is resolved or deleted.
 * @param {String} userId - ObjectId of the user
 * @param {String} complaintId - ObjectId of the complaint
 * @returns {Boolean} true on success, false on failure
 */
export const removeActiveComplaint = async (userId, complaintId) => {
  try {
    await User.findByIdAndUpdate(userId, { $pull: { activeComplaints: complaintId } });
    return true;
  } catch (err) {
    console.error('removeActiveComplaint error:', err);
    return false;
  }
};

/**
 * @name getCurrentUser
 * @description Return currently authenticated user's profile (no sensitive fields)
 * @route GET /api/auth/me
 * @access protected
 */
export const getCurrentUser = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(404).json({ message: 'User not found' });

    // prepare safe user object
    const safeUser = {
      id: user._id,
      username: user.username,
      email: user.email,
      role: user.role,
      phone: user.phone || null,
      address: user.address || {},
      isActive: user.isActive,
      isEmailVerified: user.isEmailVerified,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };

    res.status(200).json({ success: true, data: safeUser });
  } catch (err) {
    console.error('getCurrentUser error:', err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

/**
 * @name createAdminUser
 * @description Create an admin user using a one-time setup key (ADMIN_SETUP_KEY). This is intended for initial bootstrap.
 * @route POST /api/auth/create-admin
 * @access public (requires ADMIN_SETUP_KEY header)
 */
export const createAdminUser = async (req, res) => {
  try {
    // allow automatic bootstrap if no admin exists yet
    const anyAdmin = await User.exists({ role: 'admin' });
    const setupKey = req.headers['x-admin-key'] || req.body.adminKey;

    if (anyAdmin) {
      // if an admin already exists, require ADMIN_SETUP_KEY to create more admins
      if (!process.env.ADMIN_SETUP_KEY || setupKey !== process.env.ADMIN_SETUP_KEY) {
        return res.status(403).json({ success: false, message: 'Invalid admin setup key' });
      }
    }

    const { username, email, password } = req.body;
    if (!username || !email || !password) {
      return res.status(400).json({ success: false, message: 'username, email and password are required' });
    }

    const exists = await User.findOne({ $or: [{ email }, { username }] });
    if (exists) return res.status(400).json({ success: false, message: 'User with that email or username already exists' });

    const hashedPassword = await bcrypt.hash(password, 10);
    const adminUser = new User({ username, email, password: hashedPassword, role: 'admin' });
    await adminUser.save();

    res.status(201).json({ success: true, message: 'Admin user created', data: { id: adminUser._id, username: adminUser.username, email: adminUser.email } });
  } catch (err) {
    console.error('createAdminUser error:', err);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

