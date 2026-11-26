# Dpay Backend

Node.js and Express backend for Dpay, a wallet and car-order app.

## Features

- Signup and login with hashed passwords and JWT tokens
- Protected routes with auth middleware
- Wallet balance and money transfers
- Car listing and car orders
- SQLite database accessed through Prisma

## Routes

- `/auth` for signup, login and the current user
- `/cars` for the list of cars
- `/order` for car orders
- `/wallet` for balance and transfers

## Setup

1. Install packages:

        npm install

2. Create a `.env` file with:

        DATABASE_URL="file:./dpay.db"
        JWT_SECRET=your_long_random_secret

3. Generate the Prisma client:

        npx prisma generate

4. Start the server:

        npx tsx Server.js

The server runs on http://localhost:3000.

## Tech

Node.js, Express, SQLite, Prisma, JWT, bcrypt

## Status

Work in progress. Next: input validation, safer money logic and an admin panel.
