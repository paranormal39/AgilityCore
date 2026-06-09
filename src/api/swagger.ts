export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'VaultChain Core API',
    version: '1.0.0',
    description:
      'Platform infrastructure layer for VaultChain ecosystem — wallet, DAO, agents, chain adapters, and downstream app namespaces.',
    contact: { name: 'VaultChain', url: 'https://github.com/paranormal39/vaultchain' },
  },
  servers: [
    { url: 'http://localhost:3000', description: 'Local development' },
    { url: 'https://vaultchain-core.up.railway.app', description: 'Railway production' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'API_KEY' },
    },
    schemas: {
      ApiResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean' },
          data: { type: 'object' },
          error: {
            type: 'object',
            properties: {
              code: { type: 'string' },
              message: { type: 'string' },
              details: { type: 'object' },
            },
          },
          meta: {
            type: 'object',
            properties: {
              simulation: { type: 'boolean' },
              timestamp: { type: 'string', format: 'date-time' },
              requestId: { type: 'string' },
            },
          },
        },
      },
      WalletBalance: {
        type: 'object',
        properties: {
          address: { type: 'string', example: 'mn_shield-addr_test1vaultchain_demo_address' },
          balance: { type: 'string', example: '1250.000000' },
          symbol: { type: 'string', example: 'tDUST' },
          network: { type: 'string', example: 'testnet' },
          simulation: { type: 'boolean' },
        },
      },
      DaoState: {
        type: 'object',
        properties: {
          proposalCount: { type: 'number', example: 4 },
          activeProposal: {
            type: 'object',
            properties: {
              id: { type: 'number' },
              type: { type: 'string' },
              amount: { type: 'number' },
              status: { type: 'string' },
              yesVotes: { type: 'number' },
              noVotes: { type: 'number' },
            },
          },
          simulation: { type: 'boolean' },
        },
      },
      Agent: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          agentName: { type: 'string', example: 'mothra' },
          description: { type: 'string' },
          capabilities: { type: 'array', items: { type: 'string' } },
          createdAt: { type: 'string', format: 'date-time' },
          active: { type: 'boolean' },
        },
      },
    },
  },
  security: [{ bearerAuth: [] }],
  paths: {
    '/health': {
      get: {
        summary: 'Service health check',
        description: 'Returns health status for VaultChain Core and all chain adapters.',
        security: [],
        tags: ['Core'],
        responses: {
          '200': {
            description: 'Health status',
            content: {
              'application/json': {
                example: {
                  success: true,
                  data: {
                    status: 'ok',
                    version: '1.0.0',
                    simulation: true,
                    chains: {
                      midnight: { connected: true, mode: 'simulation' },
                      xrpl: { connected: true, mode: 'simulation' },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/wallet/address': {
      get: {
        summary: 'Get wallet address',
        tags: ['Wallet'],
        security: [],
        responses: {
          '200': {
            description: 'Midnight wallet address',
            content: {
              'application/json': {
                example: { success: true, data: { address: 'mn_shield-addr_test1...', chain: 'midnight', network: 'testnet' } },
              },
            },
          },
        },
      },
    },
    '/wallet/balance': {
      get: {
        summary: 'Get wallet balance',
        tags: ['Wallet'],
        security: [],
        responses: {
          '200': {
            description: 'Wallet balance',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiResponse' } } },
          },
        },
      },
    },
    '/wallet/send': {
      post: {
        summary: 'Send tDUST',
        tags: ['Wallet'],
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['to', 'amount'],
                properties: {
                  to: { type: 'string', description: 'Recipient address', example: 'mn_shield-addr_test1recipient...' },
                  amount: { type: 'string', description: 'Amount to send', example: '10.5' },
                  idempotencyKey: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          '200': { description: 'Transaction submitted' },
          '401': { description: 'Missing or invalid API key' },
          '429': { description: 'Rate limited (10/min on this endpoint)' },
        },
      },
    },
    '/dao/state': {
      get: {
        summary: 'Get DAO state',
        tags: ['DAO'],
        security: [],
        responses: {
          '200': {
            description: 'Current DAO governance state',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/DaoState' } } },
          },
        },
      },
    },
    '/dao/open-election': {
      post: {
        summary: 'Create DAO proposal',
        tags: ['DAO'],
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['title', 'description'],
                properties: {
                  title: { type: 'string', example: 'Treasury Allocation Q3' },
                  description: { type: 'string', example: 'Proposal to allocate 5000 tDUST to development fund' },
                  amount: { type: 'number', example: 5000 },
                  type: { type: 'string', example: 'TREASURY' },
                },
              },
            },
          },
        },
        responses: {
          '200': { description: 'Proposal created' },
          '401': { description: 'Missing or invalid API key' },
        },
      },
    },
    '/dao/cast-vote': {
      post: {
        summary: 'Cast vote on proposal',
        tags: ['DAO'],
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['proposalId', 'vote'],
                properties: {
                  proposalId: { type: 'string', example: '1' },
                  vote: { type: 'string', enum: ['yes', 'no'] },
                  idempotencyKey: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          '200': { description: 'Vote recorded' },
          '401': { description: 'Unauthorized' },
        },
      },
    },
    '/dao/fund-treasury': {
      post: {
        summary: 'Fund DAO treasury',
        tags: ['DAO'],
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['amount'],
                properties: {
                  amount: { type: 'number', example: 1000 },
                  category: { type: 'string', enum: ['emergency', 'development', 'marketing', 'community'] },
                },
              },
            },
          },
        },
        responses: { '200': { description: 'Treasury funded' } },
      },
    },
    '/wallet/tokens/register': {
      post: {
        summary: 'Register DAO token',
        tags: ['Wallet'],
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['tokenName'],
                properties: {
                  tokenName: { type: 'string', example: 'VLT' },
                  contractAddress: { type: 'string' },
                },
              },
            },
          },
        },
        responses: { '200': { description: 'Token registered' } },
      },
    },
    '/wallet/tokens/stats': {
      get: {
        summary: 'Token supply stats',
        tags: ['Wallet'],
        security: [],
        responses: { '200': { description: 'Token statistics' } },
      },
    },
    '/agents/register': {
      post: {
        summary: 'Register a new agent (admin only)',
        tags: ['Agents'],
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['agentName', 'description', 'capabilities'],
                properties: {
                  agentName: { type: 'string', example: 'governance-agent' },
                  description: { type: 'string', example: 'DAO governance assistant' },
                  capabilities: { type: 'array', items: { type: 'string' }, example: ['dao', 'voting', 'analysis'] },
                  metadata: { type: 'object' },
                },
              },
            },
          },
        },
        responses: {
          '200': { description: 'Agent registered — includes generated API key (shown once)' },
          '403': { description: 'Admin key required' },
          '409': { description: 'Agent already exists' },
        },
      },
    },
    '/agents': {
      get: {
        summary: 'List all registered agents',
        tags: ['Agents'],
        security: [],
        responses: { '200': { description: 'Agent list' } },
      },
    },
    '/agents/{agentName}': {
      get: {
        summary: 'Get agent metadata',
        tags: ['Agents'],
        security: [],
        parameters: [{ name: 'agentName', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          '200': { description: 'Agent metadata' },
          '404': { description: 'Agent not found' },
        },
      },
    },
    '/agents/{agentName}/execute': {
      post: {
        summary: 'Execute action via agent',
        tags: ['Agents'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'agentName', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['action'],
                properties: {
                  action: { type: 'string', example: 'dao.state' },
                  chain: { type: 'string', enum: ['midnight', 'xrpl', 'xahau', 'cardano'], default: 'midnight' },
                  params: { type: 'object' },
                },
              },
            },
          },
        },
        responses: { '200': { description: 'Action result' } },
      },
    },
    '/api/v1/votechain/proposal/create': {
      post: { summary: 'Create VoteChain proposal [contract]', tags: ['VoteChain'], security: [{ bearerAuth: [] }], responses: { '200': { description: 'Placeholder — implementation pending' } }, requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { title: { type: 'string' }, description: { type: 'string' } } } } } } },
    },
    '/api/v1/marketplace/nft/mint': {
      post: { summary: 'Mint NFT [contract]', tags: ['NFT Marketplace'], security: [{ bearerAuth: [] }], responses: { '200': { description: 'Placeholder' } }, requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { name: { type: 'string' } } } } } } },
    },
    '/api/v1/agility/proof/create': {
      post: { summary: 'Create ZK proof [contract]', tags: ['Agility'], security: [{ bearerAuth: [] }], responses: { '200': { description: 'Placeholder' } }, requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { type: { type: 'string' }, inputs: { type: 'object' } } } } } } },
    },
    '/api/v1/kog/asset/mint': {
      post: { summary: 'Mint KoG asset [contract]', tags: ['Kingdom of Gold'], security: [{ bearerAuth: [] }], responses: { '200': { description: 'Placeholder' } }, requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { assetType: { type: 'string' } } } } } } },
    },
    '/api/v1/whalewatcher/market/signals': {
      get: { summary: 'Get market signals', tags: ['Whale Watcher'], security: [], responses: { '200': { description: 'Market signals' } } },
    },
  },
  tags: [
    { name: 'Core', description: 'Health and platform status' },
    { name: 'Wallet', description: 'Midnight wallet operations' },
    { name: 'DAO', description: 'DAO governance — proposals, voting, treasury' },
    { name: 'Agents', description: 'Agent registry and execution layer' },
    { name: 'VoteChain', description: 'VoteChain integration namespace (/api/v1/votechain)' },
    { name: 'NFT Marketplace', description: 'XRPL/Midnight NFT marketplace (/api/v1/marketplace)' },
    { name: 'Agility', description: 'ZK credential and proof service (/api/v1/agility)' },
    { name: 'Kingdom of Gold', description: 'KoG game asset layer (/api/v1/kog)' },
    { name: 'Whale Watcher', description: 'On-chain analytics (/api/v1/whalewatcher)' },
  ],
};
