import swaggerJsdoc from 'swagger-jsdoc';
import { config } from '@/config';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'SignEdge API',
      version: '1.0.0',
      description: 'Digital Signage Platform API',
      contact: {
        name: 'SignEdge Support',
        email: 'support@signedge.com',
      },
    },
    servers: [
      {
        url: `http://${config.HOST}:${config.PORT}${config.API_PREFIX}`,
        description: 'Development server',
      },
      {
        url: `https://api.signedge.com${config.API_PREFIX}`,
        description: 'Production server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
        apiKeyAuth: {
          type: 'apiKey',
          in: 'header',
          name: 'X-API-Key',
        },
      },
      schemas: {
        Error: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: false,
            },
            error: {
              type: 'object',
              properties: {
                code: {
                  type: 'string',
                  example: 'VALIDATION_ERROR',
                },
                message: {
                  type: 'string',
                  example: 'Validation failed',
                },
                details: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      field: {
                        type: 'string',
                      },
                      message: {
                        type: 'string',
                      },
                    },
                  },
                },
              },
            },
          },
        },
        User: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              format: 'uuid',
            },
            email: {
              type: 'string',
              format: 'email',
            },
            firstName: {
              type: 'string',
            },
            lastName: {
              type: 'string',
            },
            role: {
              type: 'string',
              enum: ['super_admin', 'org_admin', 'content_manager', 'device_operator', 'viewer'],
            },
            organizationId: {
              type: 'string',
              format: 'uuid',
            },
            isActive: {
              type: 'boolean',
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
            },
          },
        },
        Organization: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              format: 'uuid',
            },
            name: {
              type: 'string',
            },
            slug: {
              type: 'string',
            },
            settings: {
              type: 'object',
            },
            subscription: {
              type: 'string',
              enum: ['free', 'basic', 'professional', 'enterprise'],
            },
            isActive: {
              type: 'boolean',
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
            },
          },
        },
        Asset: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              format: 'uuid',
            },
            organizationId: {
              type: 'string',
              format: 'uuid',
            },
            name: {
              type: 'string',
            },
            originalName: {
              type: 'string',
            },
            mimeType: {
              type: 'string',
            },
            size: {
              type: 'integer',
            },
            duration: {
              type: 'number',
              nullable: true,
            },
            dimensions: {
              type: 'object',
              properties: {
                width: {
                  type: 'integer',
                },
                height: {
                  type: 'integer',
                },
              },
              nullable: true,
            },
            url: {
              type: 'string',
              format: 'uri',
            },
            thumbnailUrl: {
              type: 'string',
              format: 'uri',
              nullable: true,
            },
            metadata: {
              type: 'object',
            },
            tags: {
              type: 'array',
              items: {
                type: 'string',
              },
            },
            status: {
              type: 'string',
              enum: ['uploading', 'processing', 'ready', 'error', 'archived'],
            },
            createdBy: {
              type: 'string',
              format: 'uuid',
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
            },
          },
        },
        Device: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              format: 'uuid',
            },
            organizationId: {
              type: 'string',
              format: 'uuid',
            },
            name: {
              type: 'string',
            },
            description: {
              type: 'string',
              nullable: true,
            },
            type: {
              type: 'string',
              enum: ['android', 'windows', 'linux', 'raspberry_pi', 'web_browser'],
            },
            status: {
              type: 'string',
              enum: ['online', 'offline', 'updating', 'error', 'maintenance'],
            },
            location: {
              type: 'object',
              nullable: true,
            },
            configuration: {
              type: 'object',
            },
            currentPlaylistId: {
              type: 'string',
              format: 'uuid',
              nullable: true,
            },
            lastSeen: {
              type: 'string',
              format: 'date-time',
              nullable: true,
            },
            version: {
              type: 'string',
            },
            capabilities: {
              type: 'object',
            },
            telemetry: {
              type: 'object',
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
            },
          },
        },
        Pagination: {
          type: 'object',
          properties: {
            page: {
              type: 'integer',
              minimum: 1,
            },
            limit: {
              type: 'integer',
              minimum: 1,
              maximum: 100,
            },
            total: {
              type: 'integer',
              minimum: 0,
            },
            totalPages: {
              type: 'integer',
              minimum: 0,
            },
            hasNext: {
              type: 'boolean',
            },
            hasPrev: {
              type: 'boolean',
            },
          },
        },
      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
  },
  apis: ['./src/routes/*.ts', './src/controllers/*.ts'],
};

const swaggerSpec = swaggerJsdoc(options);

export default swaggerSpec;