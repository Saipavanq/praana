export const openapiSpec = {
  openapi: '3.0.3',
  info: { title: 'PRAANA API', version: '1.0.0', description: 'Healthcare triage, routing, facility, medicine, and order API. Decision support only; not a diagnosis.' },
  servers: [{ url: '/api/v1' }],
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
  },
  security: [{ bearerAuth: [] }],
  paths: {
    '/auth/register': { post: { tags: ['Auth'], security: [], summary: 'Register', requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['email','name','password'], properties: { email: { type: 'string' }, name: { type: 'string' }, password: { type: 'string', minLength: 8 }, role: { type: 'string', enum: ['PATIENT','CLINICIAN','ADMIN'] } } } } } }, responses: { '201': { description: 'Created' } } } },
    '/auth/login': { post: { tags: ['Auth'], security: [], summary: 'Login', requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['email','password'], properties: { email: { type: 'string' }, password: { type: 'string' } } } } } }, responses: { '200': { description: 'OK' } } } },
    '/auth/me': { get: { tags: ['Auth'], summary: 'Current user', responses: { '200': { description: 'OK' } } } },
    '/triage': {
      post: { tags: ['Triage'], summary: 'Create triage report', responses: { '201': { description: 'Created' } } },
      get: { tags: ['Triage'], summary: 'List triage reports', responses: { '200': { description: 'OK' } } },
    },
    '/triage/{id}': { get: { tags: ['Triage'], summary: 'Get triage report', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'OK' } } } },
    '/triage/{id}/status': { patch: { tags: ['Triage'], summary: 'Update triage status (clinician/admin)', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'OK' } } } },
    '/facilities': { get: { tags: ['Facilities'], summary: 'List facilities', responses: { '200': { description: 'OK' } } } },
    '/medicines': { get: { tags: ['Medicines'], summary: 'List medicines', responses: { '200': { description: 'OK' } } } },
    '/orders': {
      post: { tags: ['Orders'], summary: 'Create medicine order', responses: { '201': { description: 'Created' } } },
      get: { tags: ['Orders'], summary: 'List orders', responses: { '200': { description: 'OK' } } },
    },
  },
} as const;
