import { Elysia } from "elysia";
import { cors } from '@elysiajs/cors';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { Ticket } from './models/ticket';

dotenv.config();

const MONGODB = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/val-website';
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'timeless2026';

async function connectDB() {
  try {
    await mongoose.connect(MONGODB);
    console.log('✅ Connected to MongoDB');
  } catch (err) {
    console.error('MongoDB connection error', err);
  }
}

// Simple token generator (in production use JWT)
const generateToken = () => {
  return Buffer.from(`${ADMIN_USERNAME}:${Date.now()}`).toString('base64');
};

// Validate admin token (simple implementation)
const validTokens = new Set<string>();

// server-side ticket code generator
const generateTicketCode = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'TVBT-';
  for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
  code += '-';
  for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
};

await connectDB();

const app = new Elysia()
  .use(cors())
  .get('/', () => ({ message: 'Timeless Events API' }))

  // Admin login
  .post('/api/admin/login', async ({ body }) => {
    const { username, password } = body as any;
    if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
      const token = generateToken();
      validTokens.add(token);
      return { success: true, token };
    }
    return { success: false, error: 'Invalid credentials' };
  })

  // Admin logout
  .post('/api/admin/logout', async ({ headers }) => {
    const token = headers.authorization?.replace('Bearer ', '');
    if (token) validTokens.delete(token);
    return { success: true };
  })

  // Verify admin token
  .get('/api/admin/verify', async ({ headers }) => {
    const token = headers.authorization?.replace('Bearer ', '');
    if (token && validTokens.has(token)) {
      return { valid: true };
    }
    return { valid: false };
  })

  // Create ticket
  .post('/api/tickets', async ({ body }) => {
    const { bankName, senderName, nickname } = body as any;
    if (!nickname) return { error: 'nickname required' };

    // Ensure unique code
    let code = generateTicketCode();
    let attempts = 0;
    while (await Ticket.findOne({ code })) {
      code = generateTicketCode();
      attempts++;
      if (attempts > 10) break;
    }

    const ticket = new Ticket({ bankName, senderName, nickname, code, status: 'pending' });
    await ticket.save();
    return { ticket };
  })

  // Get ticket by code
  .get('/api/tickets/:code', async ({ params }) => {
    const { code } = params as any;
    const ticket = await Ticket.findOne({ code });
    if (!ticket) return { error: 'not found' };
    return { ticket };
  })

  // Mark ticket paid (user side)
  .patch('/api/tickets/:code/pay', async ({ params }) => {
    const { code } = params as any;
    const ticket = await Ticket.findOneAndUpdate({ code }, { paid: true }, { new: true });
    if (!ticket) return { error: 'not found' };
    return { ticket };
  })

  // Admin: Update ticket status (mark as received)
  .patch('/api/admin/tickets/:code/status', async ({ params, body, headers }) => {
    const token = headers.authorization?.replace('Bearer ', '');
    if (!token || !validTokens.has(token)) {
      return { error: 'Unauthorized' };
    }
    const { code } = params as any;
    const { status } = body as any;
    if (!['pending', 'received'].includes(status)) {
      return { error: 'Invalid status' };
    }
    const ticket = await Ticket.findOneAndUpdate({ code }, { status }, { new: true });
    if (!ticket) return { error: 'not found' };
    return { ticket };
  })

  // Admin: list tickets with pagination
  .get('/api/admin/tickets', async ({ query, headers }) => {
    const token = headers.authorization?.replace('Bearer ', '');
    if (!token || !validTokens.has(token)) {
      return { error: 'Unauthorized' };
    }
    const page = parseInt(query.page as string) || 1;
    const limit = parseInt(query.limit as string) || 10;
    const skip = (page - 1) * limit;
    
    const total = await Ticket.countDocuments();
    const tickets = await Ticket.find().sort({ createdAt: -1 }).skip(skip).limit(limit);
    
    return { 
      tickets, 
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  })

  // Public: list tickets (dev)
  .get('/api/tickets', async () => {
    const tickets = await Ticket.find().sort({ createdAt: -1 }).limit(50);
    return { tickets };
  })
  .listen(3000);

console.log(
  `🦊 Elysia is running at ${app.server?.hostname}:${app.server?.port}`
);

