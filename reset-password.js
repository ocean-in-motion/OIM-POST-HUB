// Forgot your password? Run this (or double-click "Reset Password") to set a new one.
// It only works on the computer the Hub runs on.
const readline = require('readline');
const store = require('./lib/store');
const auth = require('./lib/auth');

const users = store.getUsers();
if (!users.length) { console.log('\n  No login exists yet — just open the Hub and create one.\n'); process.exit(0); }
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
console.log(`\n  Reset the password for ${users[0].email}`);
rl.question('  New password (at least 8 characters): ', pw => {
  try { auth.setPassword(users[0].id, pw.trim()); console.log('\n  ✓ Password changed. Sign in with your new password.\n'); }
  catch (e) { console.log('\n  ✕ ' + e.message + '\n'); }
  rl.close();
});
