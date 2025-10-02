import { Server as SocketIOServer } from 'socket.io';
import { Server as HTTPServer } from 'http';
import jwt from 'jsonwebtoken';
import { db } from '../config/database';
import { users, devices, deviceCommands } from '../models/schema';
import { eq, and } from 'drizzle-orm';
import config from '../config';
import { UserRole } from '@signedge/shared';

interface AuthenticatedSocket extends Socket {
  user?: {
    id: string;
    email: string;
    role: UserRole;
    organizationId: string;
  };
  deviceId?: string;
}

export class WebSocketService {
  private io: SocketIOServer;
  private connectedDevices = new Map<string, string>(); // deviceId -> socketId
  private connectedUsers = new Map<string, string>(); // userId -> socketId

  constructor(server: HTTPServer) {
    this.io = new SocketIOServer(server, {
      cors: config.websocket.cors,
      transports: ['websocket', 'polling']
    });

    this.setupMiddleware();
    this.setupEventHandlers();
  }

  private setupMiddleware() {
    // Authentication middleware
    this.io.use(async (socket: any, next) => {
      try {
        const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.replace('Bearer ', '');
        const deviceId = socket.handshake.auth.deviceId;

        if (deviceId) {
          // Device authentication
          const device = await db
            .select()
            .from(devices)
            .where(eq(devices.id, deviceId))
            .limit(1);

          if (device.length === 0) {
            return next(new Error('Device not found'));
          }

          socket.deviceId = deviceId;
          socket.join(`device:${deviceId}`);
          socket.join(`org:${device[0].organizationId}`);
          
          this.connectedDevices.set(deviceId, socket.id);
          
          // Update device status to online
          await db
            .update(devices)
            .set({ 
              status: 'online',
              lastSeen: new Date()
            })
            .where(eq(devices.id, deviceId));

          console.log(`Device ${deviceId} connected`);
        } else if (token) {
          // User authentication
          const decoded = jwt.verify(token, config.jwt.secret) as any;
          
          const userResult = await db
            .select({
              id: users.id,
              email: users.email,
              role: users.role,
              organizationId: users.organizationId,
              isActive: users.isActive
            })
            .from(users)
            .where(and(
              eq(users.id, decoded.userId),
              eq(users.isActive, true)
            ))
            .limit(1);

          if (userResult.length === 0) {
            return next(new Error('User not found'));
          }

          const user = userResult[0];
          socket.user = {
            id: user.id,
            email: user.email,
            role: user.role as UserRole,
            organizationId: user.organizationId
          };

          socket.join(`user:${user.id}`);
          socket.join(`org:${user.organizationId}`);
          
          this.connectedUsers.set(user.id, socket.id);
          
          console.log(`User ${user.email} connected`);
        } else {
          return next(new Error('Authentication required'));
        }

        next();
      } catch (error) {
        console.error('WebSocket authentication error:', error);
        next(new Error('Authentication failed'));
      }
    });
  }

  private setupEventHandlers() {
    this.io.on('connection', (socket: any) => {
      console.log(`Socket connected: ${socket.id}`);

      // Device events
      if (socket.deviceId) {
        this.handleDeviceEvents(socket);
      }

      // User events
      if (socket.user) {
        this.handleUserEvents(socket);
      }

      // Common events
      socket.on('disconnect', () => {
        this.handleDisconnect(socket);
      });

      socket.on('ping', () => {
        socket.emit('pong');
      });
    });
  }

  private handleDeviceEvents(socket: AuthenticatedSocket) {
    const deviceId = socket.deviceId!;

    // Handle device heartbeat
    socket.on('heartbeat', async (data) => {
      await db
        .update(devices)
        .set({ 
          lastSeen: new Date(),
          status: 'online'
        })
        .where(eq(devices.id, deviceId));

      // Broadcast device status to organization users
      socket.to(`org:${socket.user?.organizationId}`).emit('device:status', {
        deviceId,
        status: 'online',
        lastSeen: new Date(),
        data
      });
    });

    // Handle telemetry data
    socket.on('telemetry', async (data) => {
      // Store telemetry data (would be handled by a separate service)
      console.log(`Telemetry from device ${deviceId}:`, data);
      
      // Broadcast to organization users
      socket.to(`org:${socket.user?.organizationId}`).emit('device:telemetry', {
        deviceId,
        data,
        timestamp: new Date()
      });
    });

    // Handle command acknowledgment
    socket.on('command:ack', async (data) => {
      const { commandId, status, result } = data;
      
      // Update command status
      await db
        .update(deviceCommands)
        .set({
          status,
          executedAt: new Date()
        })
        .where(eq(deviceCommands.id, commandId));

      // Notify users
      socket.to(`org:${socket.user?.organizationId}`).emit('command:result', {
        commandId,
        deviceId,
        status,
        result,
        timestamp: new Date()
      });
    });

    // Handle playlist updates
    socket.on('playlist:update', (data) => {
      console.log(`Playlist update from device ${deviceId}:`, data);
      
      // Broadcast to organization users
      socket.to(`org:${socket.user?.organizationId}`).emit('device:playlist:update', {
        deviceId,
        ...data
      });
    });

    // Handle errors
    socket.on('error', (data) => {
      console.error(`Error from device ${deviceId}:`, data);
      
      // Broadcast to organization users
      socket.to(`org:${socket.user?.organizationId}`).emit('device:error', {
        deviceId,
        ...data,
        timestamp: new Date()
      });
    });
  }

  private handleUserEvents(socket: AuthenticatedSocket) {
    const user = socket.user!;

    // Handle user joining specific rooms
    socket.on('join:device', (deviceId: string) => {
      socket.join(`device:${deviceId}`);
    });

    socket.on('leave:device', (deviceId: string) => {
      socket.leave(`device:${deviceId}`);
    });

    // Handle real-time notifications
    socket.on('subscribe:notifications', () => {
      socket.join(`notifications:${user.id}`);
    });

    socket.on('unsubscribe:notifications', () => {
      socket.leave(`notifications:${user.id}`);
    });
  }

  private async handleDisconnect(socket: AuthenticatedSocket) {
    console.log(`Socket disconnected: ${socket.id}`);

    if (socket.deviceId) {
      // Device disconnected
      this.connectedDevices.delete(socket.deviceId);
      
      // Update device status to offline
      await db
        .update(devices)
        .set({ 
          status: 'offline',
          lastSeen: new Date()
        })
        .where(eq(devices.id, socket.deviceId));

      // Notify organization users
      this.io.to(`org:${socket.user?.organizationId}`).emit('device:status', {
        deviceId: socket.deviceId,
        status: 'offline',
        lastSeen: new Date()
      });

      console.log(`Device ${socket.deviceId} disconnected`);
    }

    if (socket.user) {
      // User disconnected
      this.connectedUsers.delete(socket.user.id);
      console.log(`User ${socket.user.email} disconnected`);
    }
  }

  // Public methods for sending messages
  public sendToDevice(deviceId: string, event: string, data: any) {
    this.io.to(`device:${deviceId}`).emit(event, data);
  }

  public sendToUser(userId: string, event: string, data: any) {
    this.io.to(`user:${userId}`).emit(event, data);
  }

  public sendToOrganization(organizationId: string, event: string, data: any) {
    this.io.to(`org:${organizationId}`).emit(event, data);
  }

  public broadcastToAll(event: string, data: any) {
    this.io.emit(event, data);
  }

  public getConnectedDevices(): string[] {
    return Array.from(this.connectedDevices.keys());
  }

  public getConnectedUsers(): string[] {
    return Array.from(this.connectedUsers.keys());
  }

  public isDeviceConnected(deviceId: string): boolean {
    return this.connectedDevices.has(deviceId);
  }

  public isUserConnected(userId: string): boolean {
    return this.connectedUsers.has(userId);
  }
}

export let websocketService: WebSocketService;