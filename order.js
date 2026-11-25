 let express = require('express');
let router = express.Router();
const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./dpay.db');
let auth = require('./AuthMiddleware.js');

router.post('/', auth, (req, res) => {
  try {
    let { img, carId, rideType, pickup, dropoff, payment, bank, acc, amount, interval, carName,date } = req.body;
    let userId = req.userId;

    if (!img || !rideType || !pickup || !payment || !amount || !carId || !interval || !carName || !date) {
      return res.status(400).json({ inbox: 'fill all details' });
    }

    if (rideType === 'Driver-Ride') {
      if (!dropoff) {
        return res.status(400).json({ inbox: 'pls enter your destination' });
      }
    }

    if (payment === 'bank') {
      if (!acc || !bank) {
        return res.status(400).json({ inbox: 'pls enter your banking details' });
      }
    }

    amount = parseInt(amount);

    db.get('SELECT * FROM users WHERE id=?', [userId], (err, user) => {
      if (err) {
        console.log(err);
        return res.status(500).json({ inbox: 'error message: ' + err.message });
      }
      if (!user) return res.json({ err: 'you have no account' });

      let balance = user.balance;

      if (payment === 'wallet') {
        if (balance < amount) {
          return res.status(401).json({ err: 'inSufficient Funds' });
        }
      }

      // 1. START TRANSACTION - Don't save yet
      db.run('BEGIN TRANSACTION', (err) => {
        if (err) {
          console.log(err);
          return res.status(500).json({ inbox: 'error message: ' + err.message });
        }

        // 2. INSERT ORDER
        db.run(
          'INSERT INTO Orders (img, userId, carId, carName, rideType, pickup, dropoff, payment, bank, acc, amount, interval) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
          [img, userId, carId, carName, rideType, pickup, dropoff || null, payment, bank || null, acc || null, amount, interval],
          function (err) {
            if (err) {
              console.log(err);
              // FAILED - Undo everything
              return db.run('ROLLBACK', () => {
                return res.status(500).json({ inbox: 'error message: ' + err.message });
              });
            }

            let newOrderId = this.lastID;

            // If payment is NOT wallet, no need to deduct. Just save.
            if (payment !== 'wallet') {
              return db.run('COMMIT', (err) => {
                if (err) console.log(err);
                return res.status(201).json({ inbox: 'Ok order created', orderId: newOrderId });
              });
            }

            // 3. DEDUCT BALANCE
            db.run('UPDATE users SET balance = ? WHERE id = ?', [balance - amount, userId], (err2) => {
              if (err2) {
                console.log(err2);
                // FAILED - Undo the INSERT too, so no free order
                return db.run('ROLLBACK', () => {
                  return res.status(500).json({ inbox: 'error message: ' + err2.message });
                });
              }

              // 4. BOTH WORKED - Now save everything
              db.run('COMMIT', (err3) => {
                if (err3) {
                  console.log(err3);
                  return db.run('ROLLBACK', () => {
                    return res.status(500).json({ inbox: 'error message: ' + err3.message });
                  });
                }
                return res.status(201).json({ inbox: 'Ok order created', orderId: newOrderId });
              });
            });
          }
        );
      });
    });

  } catch (e) {
    console.log(e);
    res.status(500).json({ err: 'server error' });
  }
});

router.get('/myOrder', auth, (req, res) => {
  // 1. Get userId from auth middleware
  const userId = req.userId; // if your auth uses req.userId, use that instead: const userId = req.userId;

  // 2. Use user_id, not id
  db.all('SELECT * FROM Orders WHERE userid = ?', [userId], (err, allOrder) => {
    if (err) {
      return res.status(500).json({ msg: 'err ' + err.message });
    }
    res.status(200).json(allOrder);
  });
});
module.exports = router;