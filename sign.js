let express = require('express');
let router = express.Router();
let sqlite3 = require('sqlite3').verbose();
let db = new sqlite3.Database('./dpay.db');
let bcrypt = require('bcryptjs');
let jwt = require('jsonwebtoken');
let passkey = process.env.JWT_SECRET;
let auth = require('./AuthMiddleware.js')

//=================================
//========= Sign-Up ===============
//=================================

router.get('/user',(req,res) =>{
 db.all('SELECT * FROM users',(err,all) =>{
  if(err)return res.json({inbox:'error just occurred'});
   res.status(200).json(all);
})
})





router.post('/sign', async(req, res) => {
  try {
    let {username, email, password } = req.body;
    if (!username || !email || !password)
      return res.status(400).json({ inbox: 'Fill in the required details to procced' });

    if (!email.includes('@') || !email.includes('.com')) 
      return res.status(400).json({ inbox: 'Invild email' });

    if (!email.includes('gmail') && !email.includes('yahoo')) 
      return res.status(400).json({ inbox: 'Only gmail or yahoo allowed' });
let hashed = await bcrypt.hash(password, 10);

    db.run('INSERT INTO users(username,email,password) VALUES(?,?,?)',[username,email,hashed],(err) =>{
      if(err)return res.json({inbox:'error just occured',err});
      res.status(201).json(({inbox:'OK',
        email:email
        }))
    })

  } catch (e) {
    res.status(500).json({ inbox: e.message });
  }
});

//=================================
//=========  Login  ===============
//=================================

router.post('/login', async (req, res) => {
  let { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ inbox: 'Fill in the required details' });

  db.get('SELECT * FROM users WHERE email=?', [email], async (err, found) => {
    if (err) return res.status(400).json({ inbox: 'db error', err });
    if (!found) return res.status(400).json({ inbox: "this email don't exist" });

    let isMatch = await bcrypt.compare(password, found.password);
    if (!isMatch) return res.status(400).json({ inbox: 'this is a wrong password' });

    let token = jwt.sign({ id: found.id }, passkey, { expiresIn: '7d' });
    res.status(200).json({ inbox: 'Login success', token,found});
  });
});


// GET my real balance - uses token, not userId from URL
router.get('/me', (req, res) => {
  let token = req.headers.authorization?.split(" ")[1]; // "Bearer eyJ..."
  if(!token) return res.status(401).json({inbox: "No token"});

  try {
    let decoded = jwt.verify(token, passkey);
    
    db.get('SELECT id, email, balance FROM users WHERE id=?', [decoded.id], (err, user)=>{
      if(err || !user) return res.status(401).json({inbox: "User not found"});
      res.json(user); // {id, email, balance}
    });
  } catch(e){
    return res.status(401).json({inbox: "Invalid token"});
  }
});
module.exports = router