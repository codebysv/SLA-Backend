# SLAspire Backend

SLA-Based Ticket Aging and Breach Management System.

## Installation
npm install

## Environment variables
Create a .env file using .env.example.

Required:
- MONGO_URI
- JWT_SECRET

Optional:
- PORT (defaults to 3000)

## Start
npm start

## Health Check
GET /health

## Render deployment
Build command: npm install
Start command: npm start

Configure MONGO_URI and JWT_SECRET in Render environment settings.
