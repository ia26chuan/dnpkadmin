import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { createServer } from 'http';
import { Server as SocketServer } from 'socket.io';
import { env } from './config/env';
import prisma from './config/database';

// Routes
import authRoutes from './routes/auth.routes';
import userRoutes from './routes/user.routes';
import productRoutes from './routes/product.routes';
import categoryRoutes from './routes/category.routes';
import orderRoutes from './routes/order.routes';
import tableRoutes from './routes/table.routes';
import paymentRoutes from './routes/payment.routes';
import cashRegisterRoutes from './routes/cashRegister.routes';
import expenseRoutes from './routes/expense.routes';
import supplierRoutes from './routes/supplier.routes';
import clientRoutes from './routes/client.routes';
import reportRoutes from './routes/report.routes';
import dashboardRoutes from './routes/dashboard.routes';
import couponRoutes from './routes/coupon.routes';
import reservationRoutes from './routes/reservation.routes';
import eventRoutes from './routes/event.routes';
import uploadRoutes from './routes/upload.routes';
import stockRoutes from './routes/stock.routes';
import ticketRoutes from './routes/ticket.routes';
import saleRoutes from './routes/sale.routes';
import taskRoutes from './routes/task.routes';
import loyaltyRoutes from './routes/loyalty.routes';
import moduleRoutes from './routes/module.routes';

const app = express();
const httpServer = createServer(app);

// Socket.IO setup
export const io = new SocketServer(httpServer, {
  cors: {
    origin: env.CORS_ORIGIN,
    methods: ['GET', 'POST'],
  },
});

// Middleware
app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Make io accessible in routes
app.use((req, res, next) => {
  req.io = io;
  next();
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/tables', tableRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/cash-registers', cashRegisterRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/suppliers', supplierRoutes);
app.use('/api/clients', clientRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/reservations', reservationRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/stock', stockRoutes);
app.use('/api/tickets', ticketRoutes);
app.use('/api/sales', saleRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/loyalty', loyaltyRoutes);
app.use('/api/modules', moduleRoutes);

// Serve uploaded files
const uploadsDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use('/uploads', express.static(uploadsDir));

// Health check
app.get('/api/health', async (req, res) => {
  try {
    await prisma.$connect();
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  } catch (error) {
    res.status(500).json({ status: 'error', message: 'Database connection failed' });
  }
});

// Socket.IO events
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  socket.on('join:kitchen', (businessId: string) => {
    socket.join(`kitchen:${businessId}`);
  });

  socket.on('join:order', (orderId: string) => {
    socket.join(`order:${orderId}`);
  });

  socket.on('join:tasks', (businessId: string) => {
    socket.join(`tasks:${businessId}`);
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// 404 handler
app.use('/api/*', (req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Global error handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// Start server
httpServer.listen(env.PORT, () => {
  console.log(`🚀 API Server running on http://localhost:${env.PORT}`);
  console.log(`📡 WebSocket ready`);
});

export default app;
