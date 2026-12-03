const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const supabase = require('../config/supabase');

const router = express.Router();
const SALT_ROUNDS = 10;

function isBcryptHash(value) {
  return typeof value === 'string' && /^\$2[aby]\$\d{2}\$/.test(value);
}

function getJwtSecret() {
  const secret = process.env.SUPABASE_SECRETS_KEY;
  if (!secret) {
    throw new Error('SUPABASE_SECRETS_KEY is not configured on the server.');
  }
  return secret;
}

function signUserToken(user) {
  const secret = getJwtSecret();

  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      full_name: user.full_name,
      role: user.role,
    },
    secret,
    { expiresIn: '5h' }
  );
}

function signPasswordResetToken(user) {
  const secret = getJwtSecret();

  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
      purpose: 'student_password_reset',
      ///Single use token
      pw_fp: String(user.password || '').slice(-12),
    },
    secret,
    { expiresIn: '10m' }
  );
}

// Login route for existing accounts
router.post('/login', async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  if (!email || !password) {
    return res
      .status(400)
      .json({ error: 'Email and password are required.' });
  }

  const { data: user, error } = await supabase
    .from('user_accounts')
    .select('id, email, full_name, role, borrower_key, password')
    .ilike('email', email)
    .single();

  if (error || !user || !user.password) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  let passwordMatches = false;

  if (isBcryptHash(user.password)) {
    passwordMatches = await bcrypt.compare(password, user.password);
  } else if (user.password === password) {
    passwordMatches = true;
    const upgradedHash = await bcrypt.hash(password, SALT_ROUNDS);
    await supabase
      .from('user_accounts')
      .update({ password: upgradedHash })
      .eq('id', user.id);
  }

  if (!passwordMatches) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const { password: _, ...safeUser } = user;

  try {
    const token = signUserToken(safeUser);
    return res.json({ user: safeUser, token });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Student registration route
router.post('/register', async (req, res) => {
  const fullName = String(req.body?.full_name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const borrowerKey = String(req.body?.borrower_key || '').trim();

  if (!fullName || !email || !password) {
    return res
      .status(400)
      .json({ error: 'Full name, email, and password are required.' });
  }

  if (password.length < 6) {
    return res
      .status(400)
      .json({ error: 'Password must be at least 6 characters long.' });
  }

  const { data: existingUser, error: lookupError } = await supabase
    .from('user_accounts')
    .select('id')
    .ilike('email', email)
    .maybeSingle();

  if (lookupError) {
    return res
      .status(500)
      .json({ error: 'Failed to verify existing account.' });
  }

  if (existingUser) {
    return res
      .status(409)
      .json({ error: 'An account with this email already exists.' });
  }

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  const newAccount = {
    full_name: fullName,
    email,
    password: hashedPassword,
    role: 'student',
  };

  if (borrowerKey) {
    newAccount.borrower_key = borrowerKey;
  }

  const { data: createdUser, error: insertError } = await supabase
    .from('user_accounts')
    .insert([newAccount])
    .select('id, email, full_name, role, borrower_key')
    .single();

  if (insertError) {
    if (insertError.code === '23505') {
      return res
        .status(409)
        .json({ error: 'An account with this email already exists.' });
    }
    return res
      .status(500)
      .json({ error: insertError.message || 'Failed to register account.' });
  }

  try {
    const token = signUserToken(createdUser);
    return res.status(201).json({ user: createdUser, token });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/forgot-password/verify', async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const fullName = String(req.body?.full_name || '').trim().toLowerCase();

  if (!email || !fullName) {
    return res
      .status(400)
      .json({ error: 'Registered email and full name are required.' });
  }

  const { data: user, error } = await supabase
    .from('user_accounts')
    .select('id, email, full_name, role, password')
    .ilike('email', email)
    .maybeSingle();

  if (error) {
    return res
      .status(500)
      .json({ error: 'Unable to verify account right now.' });
  }

  if (!user) {
    return res
      .status(404)
      .json({ error: 'No student account matched those details.' });
  }

  if (String(user.role || '').toLowerCase() !== 'student') {
    return res.status(403).json({
      error:
        'Password reset is available for student accounts only. Please contact an administrator.',
    });
  }

  const storedName = String(user.full_name || '').trim().toLowerCase();
  if (!storedName || storedName !== fullName) {
    return res
      .status(401)
      .json({ error: 'No student account matched those details.' });
  }

  try {
    const resetToken = signPasswordResetToken(user);
    return res.json({
      message: 'Student account verified. You can now set a new password.',
      resetToken,
      email: user.email,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/forgot-password/reset', async (req, res) => {
  const resetToken = String(req.body?.resetToken || '').trim();
  const newPassword = String(req.body?.new_password || '');

  if (!resetToken || !newPassword) {
    return res
      .status(400)
      .json({ error: 'Reset verification and new password are required.' });
  }

  if (newPassword.length < 6) {
    return res
      .status(400)
      .json({ error: 'New password must be at least 6 characters long.' });
  }

  let decoded;
  try {
    decoded = jwt.verify(resetToken, getJwtSecret());
  } catch (err) {
    return res.status(401).json({
      error: 'Verification expired or invalid. Please verify your details again.',
    });
  }

  if (
    decoded?.purpose !== 'student_password_reset' ||
    String(decoded?.role || '').toLowerCase() !== 'student' ||
    !decoded?.sub
  ) {
    return res
      .status(403)
      .json({ error: 'Invalid password reset authorization.' });
  }

  const { data: user, error: fetchError } = await supabase
    .from('user_accounts')
    .select('id, email, role, password')
    .eq('id', decoded.sub)
    .single();

  if (fetchError || !user) {
    return res.status(404).json({ error: 'Student account not found.' });
  }

  if (String(user.role || '').toLowerCase() !== 'student') {
    return res.status(403).json({
      error: 'Password reset is restricted to student accounts only.',
    });
  }

  // Ensure token hasn't already been used
  if (String(user.password || '').slice(-12) !== decoded.pw_fp) {
    return res.status(401).json({
      error: 'This reset session has already been used. Please start again.',
    });
  }

  const hashedPassword = await bcrypt.hash(newPassword, SALT_ROUNDS);

  const { error: updateError } = await supabase
    .from('user_accounts')
    .update({ password: hashedPassword })
    .eq('id', user.id);

  if (updateError) {
    return res
      .status(500)
      .json({ error: updateError.message || 'Failed to update password.' });
  }

  return res.json({
    message: 'Password updated successfully! Please sign in with your new password.',
    email: user.email,
  });
});

module.exports = router;