# SignEdge Platform Architecture

## Overview

SignEdge is a production-ready digital signage platform built with a modern microservices architecture, designed for enterprise-scale deployment with high availability, scalability, and maintainability.

## System Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              Load Balancer (Nginx)                          │
└─────────────────────┬───────────────────────┬───────────────────────────────┘
                      │                       │
                      ▼                       ▼
┌─────────────────────────────────┐  ┌─────────────────────────────────┐
│         CMS Frontend            │  │         CDN/Static Assets       │
│         (Next.js)               │  │         (File Server)           │
│                                 │  │                                 │
│ • React 18 + TypeScript         │  │ • Media files                   │
│ • TailwindCSS                   │  │ • Thumbnails                    │
│ • Real-time WebSocket           │  │ • Optimized assets              │
│ • WYSIWYG Template Editor       │  │ • Progressive delivery          │
└─────────────────┬───────────────┘  └─────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                           Backend API (Node.js)                             │
│                                                                             │
│ ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐        │
│ │    Auth     │  │   Assets    │  │   Devices   │  │ Templates   │        │
│ │ Controller  │  │ Controller  │  │ Controller  │  │ Controller  │        │
│ └─────────────┘  └─────────────┘  └─────────────┘  └─────────────┘        │
│                                                                             │
│ ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐        │
│ │ WebSocket   │  │    RBAC     │  │ Rate Limit  │  │ Validation  │        │
│ │  Service    │  │ Middleware  │  │ Middleware  │  │ Middleware  │        │
│ └─────────────┘  └─────────────┘  └─────────────┘  └─────────────┘        │
└─────────────────┬───────────────────────┬───────────────────────────────────┘
                  │                       │
                  ▼                       ▼
┌─────────────────────────────────┐  ┌─────────────────────────────────┐
│        PostgreSQL               │  │           Redis                 │
│                                 │  │                                 │
│ • Primary database              │  │ • Session storage               │
│ • ACID compliance               │  │ • Rate limiting                 │
│ • Drizzle ORM                   │  │ • Job queues                    │
│ • Connection pooling            │  │ • Real-time pub/sub             │
└─────────────────────────────────┘  └─────────────────┬───────────────┘
                                                        │
                                                        ▼
                                      ┌─────────────────────────────────┐
                                      │      Asset Processor            │
                                      │      (Background Worker)        │
                                      │                                 │
                                      │ • FFmpeg integration            │
                                      │ • Image optimization (Sharp)    │
                                      │ • Video transcoding             │
                                      │ • Thumbnail generation          │
                                      │ • Bull queue processing         │
                                      └─────────────────────────────────┘
                                                        │
                                                        ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                          Playback Clients                                   │
│                                                                             │
│ ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐        │
│ │   Desktop   │  │   Kiosk     │  │  Raspberry  │  │   Mobile    │        │
│ │  (Electron) │  │ (Chromium)  │  │     Pi      │  │   (PWA)     │        │
│ └─────────────┘  └─────────────┘  └─────────────┘  └─────────────┘        │
│                                                                             │
│ • Offline playback capability                                              │
│ • Real-time content updates                                                │
│ • Device telemetry reporting                                               │
│ • Remote management via WebSocket                                          │
└─────────────────────────────────────────────────────────────────────────────┘
```

## Technology Stack

### Frontend (CMS)
- **Framework**: Next.js 14 with React 18
- **Language**: TypeScript
- **Styling**: TailwindCSS with custom design system
- **State Management**: React Query + Context API
- **Real-time**: Socket.IO client
- **Forms**: React Hook Form with Zod validation
- **UI Components**: Headless UI + custom components
- **Build Tool**: Next.js built-in bundler

### Backend (API)
- **Runtime**: Node.js 18+
- **Framework**: Express.js with TypeScript
- **Database ORM**: Drizzle ORM
- **Authentication**: JWT with refresh tokens
- **Real-time**: Socket.IO server
- **Validation**: Zod schemas
- **File Upload**: Multer with Sharp processing
- **Security**: Helmet, CORS, Rate limiting
- **Documentation**: OpenAPI 3.0 with Swagger UI

### Database Layer
- **Primary Database**: PostgreSQL 15
- **Cache/Sessions**: Redis 7
- **Connection Pooling**: Built-in with postgres.js
- **Migrations**: Drizzle Kit
- **Backup Strategy**: Automated daily backups

### Asset Processing
- **Media Processing**: FFmpeg for video/audio
- **Image Processing**: Sharp for optimization
- **Queue System**: Bull with Redis backend
- **Storage**: File system with CDN integration
- **Formats**: Support for all major media formats

### Infrastructure
- **Containerization**: Docker with multi-stage builds
- **Orchestration**: Kubernetes with Helm charts
- **Load Balancing**: Nginx Ingress Controller
- **SSL/TLS**: Cert-manager with Let's Encrypt
- **Monitoring**: Prometheus + Grafana (optional)
- **Logging**: Winston with structured logging

## Data Models

### Core Entities

#### User Management
```typescript
interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  organizationId: string;
  isActive: boolean;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

interface Organization {
  id: string;
  name: string;
  slug: string;
  settings: OrganizationSettings;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
```

#### Asset Management
```typescript
interface Asset {
  id: string;
  organizationId: string;
  name: string;
  type: AssetType;
  mimeType: string;
  size: number;
  duration?: number;
  url: string;
  thumbnailUrl?: string;
  metadata: AssetMetadata;
  status: AssetStatus;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}
```

#### Device Management
```typescript
interface Device {
  id: string;
  organizationId: string;
  name: string;
  type: DeviceType;
  status: DeviceStatus;
  lastSeen?: Date;
  capabilities: DeviceCapabilities;
  settings: DeviceSettings;
  currentPlaylistId?: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}
```

#### Content Management
```typescript
interface Template {
  id: string;
  organizationId: string;
  name: string;
  zones: Zone[];
  settings: TemplateSettings;
  isPublic: boolean;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

interface Playlist {
  id: string;
  organizationId: string;
  name: string;
  items: PlaylistItem[];
  settings: PlaylistSettings;
  isActive: boolean;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}
```

## Security Architecture

### Authentication & Authorization
- **JWT Tokens**: Access tokens (24h) + Refresh tokens (7d)
- **Role-Based Access Control (RBAC)**: 5-tier permission system
- **OAuth2 Integration**: Google OAuth support
- **Session Management**: Redis-backed sessions
- **Password Security**: bcrypt with configurable rounds

### API Security
- **Rate Limiting**: Redis-backed with configurable limits
- **Input Validation**: Zod schema validation on all endpoints
- **CORS Protection**: Configurable origin policies
- **Security Headers**: Helmet.js for standard security headers
- **File Upload Security**: MIME type validation and size limits

### Data Protection
- **SQL Injection**: Parameterized queries with Drizzle ORM
- **XSS Protection**: Content Security Policy headers
- **CSRF Protection**: SameSite cookies and CSRF tokens
- **Data Encryption**: TLS 1.3 for data in transit
- **Secrets Management**: Environment variables and Kubernetes secrets

## Scalability & Performance

### Horizontal Scaling
- **Stateless Services**: All services designed to be stateless
- **Load Balancing**: Nginx with round-robin distribution
- **Auto-scaling**: Kubernetes HPA based on CPU/memory
- **Database Scaling**: Read replicas and connection pooling

### Caching Strategy
- **Application Cache**: Redis for frequently accessed data
- **CDN Integration**: Static asset delivery optimization
- **Database Query Cache**: Intelligent query result caching
- **Browser Caching**: Optimized cache headers

### Performance Optimizations
- **Asset Processing**: Background job processing with Bull
- **Image Optimization**: WebP conversion and responsive images
- **Video Optimization**: Adaptive bitrate streaming
- **Database Indexing**: Optimized indexes for common queries
- **Connection Pooling**: Efficient database connection management

## Deployment Architecture

### Development Environment
```yaml
Services:
  - PostgreSQL (Docker)
  - Redis (Docker)
  - Backend API (Local)
  - CMS Frontend (Local)
  - Asset Processor (Local)
```

### Production Environment
```yaml
Kubernetes Cluster:
  - Namespace: signedge
  - Ingress: Nginx with SSL termination
  - Services:
    - Backend API (3+ replicas)
    - CMS Frontend (2+ replicas)
    - Asset Processor (2+ replicas)
  - Databases:
    - PostgreSQL (HA setup)
    - Redis (Cluster mode)
  - Storage:
    - Persistent volumes for uploads
    - CDN for static assets
```

### CI/CD Pipeline
1. **Code Quality**: ESLint, Prettier, TypeScript checks
2. **Testing**: Unit tests, integration tests, e2e tests
3. **Security**: Dependency scanning, SAST analysis
4. **Build**: Docker image creation with multi-stage builds
5. **Deploy**: Automated deployment to staging/production

## Monitoring & Observability

### Application Monitoring
- **Health Checks**: Kubernetes liveness/readiness probes
- **Metrics Collection**: Custom metrics for business logic
- **Error Tracking**: Structured error logging and alerting
- **Performance Monitoring**: Response time and throughput metrics

### Infrastructure Monitoring
- **Resource Usage**: CPU, memory, disk, network metrics
- **Database Performance**: Query performance and connection metrics
- **Cache Performance**: Redis hit/miss ratios and memory usage
- **Network Monitoring**: Ingress traffic and SSL certificate monitoring

### Logging Strategy
- **Structured Logging**: JSON format with correlation IDs
- **Log Aggregation**: Centralized logging with retention policies
- **Log Levels**: Configurable log levels per environment
- **Audit Logging**: User actions and system changes

## Disaster Recovery

### Backup Strategy
- **Database Backups**: Automated daily backups with point-in-time recovery
- **Asset Backups**: Redundant storage with geographic distribution
- **Configuration Backups**: Infrastructure as Code versioning
- **Recovery Testing**: Regular disaster recovery drills

### High Availability
- **Multi-AZ Deployment**: Services distributed across availability zones
- **Database Replication**: Master-slave setup with automatic failover
- **Load Balancer Redundancy**: Multiple load balancer instances
- **Circuit Breakers**: Graceful degradation during service failures

## Future Architecture Considerations

### Microservices Evolution
- **Service Decomposition**: Breaking monolith into focused services
- **API Gateway**: Centralized API management and routing
- **Service Mesh**: Inter-service communication and security
- **Event-Driven Architecture**: Asynchronous communication patterns

### Cloud-Native Features
- **Serverless Functions**: Event-driven processing with FaaS
- **Managed Services**: Cloud provider managed databases and caches
- **Auto-scaling**: Advanced scaling based on business metrics
- **Multi-Region Deployment**: Global content distribution

This architecture provides a solid foundation for a production-ready digital signage platform that can scale from small deployments to enterprise-level installations while maintaining security, performance, and reliability.