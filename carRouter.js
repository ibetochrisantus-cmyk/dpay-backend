let express = require('express');
let router = express.Router();
let sqlite3 = require('sqlite3').verbose();
let db = new sqlite3.Database('./dpay.db');

//=================================
//======== ALL CARS ===============
//=================================

 
router.get('/', (req,res) => {
      try{
  db.all('SELECT * FROM Car', (err, rows) => {
    res.json(rows);
  });
  }catch{
    res.status(500).json({mas:'Something went wrong'})
  }
});


module.exports = router