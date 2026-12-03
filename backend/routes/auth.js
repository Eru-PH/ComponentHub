const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const supabase = require('../config/supabase');

const router = express.Router();
const SALT_ROUNDS = 10;

function isBcryptHash(value) {
  return typeof value === 'string' && /^\$2[aby]\$\d{2}\$/.test(value);
}

function signUserToken(user) {
  const secret = process.env.SUPABASE_SECRETS_KEY;
  if (!secret) {
    throw new Error('SUPABASE_SECRET_KEY is not configured on the server.');
  }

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
    // Seamless upgrade for any pre-existing plaintext test accounts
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

module.exports = router;