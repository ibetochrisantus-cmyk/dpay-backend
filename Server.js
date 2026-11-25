let express = require('express');
let sqlite3 = require('sqlite3').verbose();
require('dotenv').config();
let db = new sqlite3.Database('./dpay.db');
let cors = require('cors');
let app = express();
app.use(cors({
  origin:'http://localhost:5173',
  methods:['GET','POST','PUT','DELETE'],
  allowedHeaders:['Content-Type','Authorization']
}))

app.use(express.json());
let cars = require('./carRouter');
let regis = require('./sign');
let order = require('./order');
let wallet= require('./wallet')
app.use('/auth',regis);
app.use('/cars', cars);
app.use('/order',order);
app.use('/wallet',wallet)
app.listen(3000,()=>console.log('http://localhost:3000'));