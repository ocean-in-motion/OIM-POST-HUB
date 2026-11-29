// Forgot your PIN? Run this (or double-click "Reset PIN") to choose a new one.
// It only works on the computer the Hub runs on. Fingerprint sign-in is turned off too — set it up again from the Hub's menu.
const readline = require('readline');
const store = require('./lib/store');
const auth = require('./lib/auth');

const users = store.getUsers();
if (!users.length) { console.log('\n  No PIN exists yet — just open the Hub and create one.\n'); process.exit(0); }
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
console.log(`\n  Reset the PIN for ${users[0].name}`);
rl.question('  New PIN (4 to 8 numbers): ', pin => {
  try {
    auth.setPin(users[0].id, pin.trim());
    const us = store.getUsers(); us[0].passkeys = []; store.saveUsers(us);
    const s = store.getSessions(); for (const k of Object.keys(s)) delete s[k]; store.saveSessions(s);
    console.log('\n  ✓ PIN changed. Unlock the Hub with your new PIN, then set up your fingerprint again from the menu.\n');
  } catch (e) { console.log('\n  ✕ ' + e.message + '\n'); }
  rl.close();
});
