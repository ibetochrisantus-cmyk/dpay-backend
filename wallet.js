let express = require('express');
let router = express.Router();
let sqlite3 = require('sqlite3').verbose();
let db = new sqlite3.Database('./dpay.db');
let auth = require('./AuthMiddleware.js');

router.get('/', auth, (req, res) => {
  try {
    const userId = req.user.id;
    db.get('SELECT * FROM users WHERE id = ?', [userId], (err, user) => {
      if (err) return res.status(500).json({ msg: 'error has occured' });
      if (!user) return res.status(404).json({ msg: 'user not found' });
      return res.status(200).json(user);
    });
  } catch (e) {
    console.log(e);
    return res.status(500).json({ msg: 'server error' });
  }
});

router.post('/transfer', auth, (req, res) => {
  let { receiverEmail, amount } = req.body;
  let userId = req.user.id; // FIXED: was req.userId, now req.user.id like GET route

  if (!receiverEmail || !amount) {
    return res.status(400).json({ msg: 'fill all the details' });
  }
  amount = Number(amount);
  if (amount <= 0) {
    return res.status(400).json({ msg: 'amount must be greater than 0' });
  }
  if (amount < 5000) {
    return res.status(400).json({ msg: 'Minimum Amount for transfer is 5000' });
  }

  db.run('BEGIN TRANSACTION', (err) => {
    if (err) return res.status(500).json({ msg: 'error: ' + err.message });

    db.get('SELECT * FROM users WHERE id = ?', [userId], (err, sender) => {
      if (err) return rollback(err);
      if (!sender) return rollback(null, 'you have no account yet');
      if (sender.balance < amount) return rollback(null, 'insufficient balance');

      db.get('SELECT * FROM users WHERE email = ?', [receiverEmail], (err, receiver) => {
        if (err) return rollback(err);
        if (!receiver) return rollback(null, 'receiver not found');
        if (receiver.id === sender.id) return rollback(null, 'cannot send to yourself');

        db.run('UPDATE users SET balance = balance - ? WHERE id = ?', [amount, sender.id], (err) => {
          if (err) return rollback(err);

          db.run('UPDATE users SET balance = balance + ? WHERE id = ?', [amount, receiver.id], (err) => {
            if (err) return rollback(err);

            db.run(
              'INSERT INTO transactions (sender_id, receiver_id, amount) VALUES (?, ?, ?)',
              [sender.id, receiver.id, amount],
              (err) => {
                if (err) return rollback(err);

                db.run('COMMIT', (err) => {
                  if (err) return rollback(err);
                  // FIXED: send both names so frontend no go confuse
                  return res.status(200).json({
                    msg: 'transfer successful',
                    message: 'transfer successful',
                    balance: sender.balance - amount,
                    newBalance: sender.balance - amount
                  });
                });
              }
            );
          });
        });
      });
    });

    function rollback(err, customMsg) {
      db.run('ROLLBACK', () => {
        if (err) return res.status(500).json({ msg: 'error: ' + err.message });
        return res.status(400).json({ msg: customMsg, message: customMsg });
      });
    }
  });
});

module.exports = router;