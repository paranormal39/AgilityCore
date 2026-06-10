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
      Dao: {
        type: 'object',
        properties: {
          id: { type: 'string', example: 'dao-a1b2c3d4' },
          name: { type: 'string', example: 'XAO DAO' },
          description: { type: 'string', example: 'Community-governed ecosystem fund' },
          chain: { type: 'string', example: 'xrpl' },
          followers: { type: 'integer', example: 150 },
          proposalCount: { type: 'integer', example: 5 },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      Proposal: {
        type: 'object',
        properties: {
          id: { type: 'string', example: 'proposal-123' },
          daoId: { type: 'string', example: 'xao-dao' },
          daoName: { type: 'string', example: 'XAO DAO' },
          chain: { type: 'string', example: 'xrpl' },
          title: { type: 'string', example: 'Fund Ecosystem Grant Program' },
          summary: { type: 'string', example: 'Allocate treasury funds to ecosystem growth.' },
          description: { type: 'string' },
          status: { type: 'string', enum: ['active', 'closed', 'passed', 'rejected'], example: 'active' },
          yesVotes: { type: 'integer', example: 120 },
          noVotes: { type: 'integer', example: 12 },
          abstainVotes: { type: 'integer', example: 8 },
          commentCount: { type: 'integer', example: 3 },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      Comment: {
        type: 'object',
        properties: {
          id: { type: 'string', example: 'comment-a1b2c3d4' },
          proposalId: { type: 'string' },
          walletAddress: { type: 'string' },
          comment: { type: 'string' },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      VoteResult: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          txHash: { type: 'string', example: 'sim_tx_1717900000_abc123' },
          chain: { type: 'string', example: 'xrpl' },
        },
      },
      NftListing: {
        type: 'object',
        properties: {
          id: { type: 'string', example: 'listing-a1b2c3d4' },
          collectionId: { type: 'string' },
          tokenId: { type: 'string' },
          price: { type: 'number', example: 100 },
          currency: { type: 'string', example: 'XRP' },
          seller: { type: 'string' },
          buyer: { type: 'string', nullable: true },
          status: { type: 'string', enum: ['active', 'sold', 'cancelled'] },
          chain: { type: 'string', example: 'xrpl' },
          metadata: { type: 'object', nullable: true },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      NftOffer: {
        type: 'object',
        properties: {
          id: { type: 'string', example: 'offer-a1b2c3d4' },
          nftId: { type: 'string' },
          buyer: { type: 'string' },
          seller: { type: 'string' },
          offer: { type: 'number', example: 500 },
          status: { type: 'string', enum: ['pending', 'accepted', 'rejected'] },
          createdAt: { type: 'string', format: 'date-time' },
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
    // ── VoteChain Feed ─────────────────────────────────────────────────────────
    '/api/v1/votechain/feed': {
      get: {
        summary: 'Unified governance feed',
        tags: ['VoteChain'],
        security: [],
        responses: {
          '200': { description: 'Array of proposals', content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Proposal' } } } } },
        },
      },
    },
    '/api/v1/votechain/feed/explore': {
      get: {
        summary: 'Explore all proposals from all DAOs',
        tags: ['VoteChain'],
        security: [],
        responses: { '200': { description: 'Array of proposals' } },
      },
    },
    '/api/v1/votechain/feed/trending': {
      get: {
        summary: 'Trending proposals sorted by engagement',
        tags: ['VoteChain'],
        security: [],
        responses: { '200': { description: 'Array of proposals sorted by engagement' } },
      },
    },
    '/api/v1/votechain/feed/following': {
      get: {
        summary: 'Feed from followed DAOs',
        tags: ['VoteChain'],
        security: [],
        parameters: [{ name: 'walletAddress', in: 'query', required: true, schema: { type: 'string' }, description: 'Wallet address to look up followed DAOs' }],
        responses: {
          '200': { description: 'Array of proposals from followed DAOs' },
          '400': { description: 'walletAddress query parameter required' },
        },
      },
    },
    // ── VoteChain DAO Discovery ────────────────────────────────────────────────
    '/api/v1/votechain/daos': {
      get: {
        summary: 'List all known DAOs',
        tags: ['VoteChain'],
        security: [],
        responses: { '200': { description: 'Array of DAOs', content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Dao' } } } } } },
      },
      post: {
        summary: 'Create a DAO (admin only)',
        tags: ['VoteChain'],
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['name'], properties: { name: { type: 'string', example: 'XAO DAO' }, description: { type: 'string', example: 'Community-governed ecosystem fund' }, chain: { type: 'string', example: 'xrpl' } } } } } },
        responses: {
          '200': { description: 'DAO created', content: { 'application/json': { schema: { $ref: '#/components/schemas/Dao' } } } },
          '401': { description: 'Unauthorized' },
          '403': { description: 'Admin API key required' },
        },
      },
    },
    '/api/v1/votechain/daos/{id}': {
      get: {
        summary: 'Get DAO profile',
        tags: ['VoteChain'],
        security: [],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          '200': { description: 'DAO details with follower + proposal counts', content: { 'application/json': { schema: { $ref: '#/components/schemas/Dao' } } } },
          '404': { description: 'DAO not found' },
        },
      },
    },
    '/api/v1/votechain/daos/follow': {
      post: {
        summary: 'Follow a DAO',
        tags: ['VoteChain'],
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['daoId', 'walletAddress'], properties: { daoId: { type: 'string', example: 'xao-dao' }, walletAddress: { type: 'string', example: 'rXYZ...' } } } } } },
        responses: {
          '200': { description: 'Follow confirmed' },
          '401': { description: 'Unauthorized' },
          '404': { description: 'DAO not found' },
        },
      },
    },
    '/api/v1/votechain/daos/unfollow': {
      post: {
        summary: 'Unfollow a DAO',
        tags: ['VoteChain'],
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['daoId', 'walletAddress'], properties: { daoId: { type: 'string' }, walletAddress: { type: 'string' } } } } } },
        responses: {
          '200': { description: 'Unfollow confirmed' },
          '401': { description: 'Unauthorized' },
        },
      },
    },
    // ── VoteChain Proposals ────────────────────────────────────────────────────
    '/api/v1/votechain/proposals': {
      post: {
        summary: 'Create a proposal (admin only)',
        tags: ['VoteChain'],
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['daoId', 'title'], properties: { daoId: { type: 'string' }, title: { type: 'string', example: 'Fund Ecosystem Grant Program' }, summary: { type: 'string' }, description: { type: 'string' }, chain: { type: 'string', example: 'xrpl' }, status: { type: 'string', example: 'active' } } } } } },
        responses: {
          '200': { description: 'Proposal created', content: { 'application/json': { schema: { $ref: '#/components/schemas/Proposal' } } } },
          '401': { description: 'Unauthorized' },
          '403': { description: 'Admin API key required' },
          '404': { description: 'DAO not found' },
        },
      },
    },
    '/api/v1/votechain/proposals/{id}': {
      get: {
        summary: 'Get proposal details with discussion',
        tags: ['VoteChain'],
        security: [],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          '200': { description: 'Proposal with comments and vote tallies' },
          '404': { description: 'Proposal not found' },
        },
      },
    },
    '/api/v1/votechain/proposals/comment': {
      post: {
        summary: 'Comment on a proposal',
        tags: ['VoteChain'],
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['proposalId', 'walletAddress', 'comment'], properties: { proposalId: { type: 'string' }, walletAddress: { type: 'string' }, comment: { type: 'string' } } } } } },
        responses: {
          '200': { description: 'Comment added', content: { 'application/json': { schema: { $ref: '#/components/schemas/Comment' } } } },
          '401': { description: 'Unauthorized' },
          '404': { description: 'Proposal not found' },
        },
      },
    },
    // ── VoteChain Voting ───────────────────────────────────────────────────────
    '/api/v1/votechain/vote/yes': {
      post: {
        summary: 'Vote YES on a proposal',
        tags: ['VoteChain'],
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['proposalId', 'walletAddress'], properties: { proposalId: { type: 'string' }, walletAddress: { type: 'string' } } } } } },
        responses: {
          '200': { description: 'Vote recorded', content: { 'application/json': { schema: { $ref: '#/components/schemas/VoteResult' } } } },
          '401': { description: 'Unauthorized' },
          '404': { description: 'Proposal not found' },
          '409': { description: 'Already voted on this proposal' },
        },
      },
    },
    '/api/v1/votechain/vote/no': {
      post: {
        summary: 'Vote NO on a proposal',
        tags: ['VoteChain'],
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['proposalId', 'walletAddress'], properties: { proposalId: { type: 'string' }, walletAddress: { type: 'string' } } } } } },
        responses: {
          '200': { description: 'Vote recorded', content: { 'application/json': { schema: { $ref: '#/components/schemas/VoteResult' } } } },
          '401': { description: 'Unauthorized' },
          '404': { description: 'Proposal not found' },
          '409': { description: 'Already voted on this proposal' },
        },
      },
    },
    '/api/v1/votechain/vote/abstain': {
      post: {
        summary: 'Vote ABSTAIN on a proposal',
        tags: ['VoteChain'],
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['proposalId', 'walletAddress'], properties: { proposalId: { type: 'string' }, walletAddress: { type: 'string' } } } } } },
        responses: {
          '200': { description: 'Vote recorded', content: { 'application/json': { schema: { $ref: '#/components/schemas/VoteResult' } } } },
          '401': { description: 'Unauthorized' },
          '404': { description: 'Proposal not found' },
          '409': { description: 'Already voted on this proposal' },
        },
      },
    },
    '/api/v1/votechain/vote/private': {
      post: {
        summary: 'Cast a private vote via Midnight proof server',
        tags: ['VoteChain'],
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['proposalId', 'walletAddress', 'midnightWallet'], properties: { proposalId: { type: 'string' }, walletAddress: { type: 'string' }, midnightWallet: { type: 'string' } } } } } },
        responses: {
          '200': { description: 'Private vote recorded with proof' },
          '401': { description: 'Unauthorized' },
          '404': { description: 'Proposal not found' },
          '409': { description: 'Already voted on this proposal' },
        },
      },
    },
    // ── Laylaa NFT Marketplace ─────────────────────────────────────────────────
    '/api/v1/marketplace/nft/list': {
      post: {
        summary: 'List an NFT for sale',
        tags: ['NFT Marketplace'],
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['collectionId', 'tokenId', 'price'], properties: { collectionId: { type: 'string' }, tokenId: { type: 'string' }, price: { type: 'number', example: 100 }, currency: { type: 'string', example: 'XRP' } } } } } },
        responses: {
          '200': { description: 'Listing created', content: { 'application/json': { schema: { $ref: '#/components/schemas/NftListing' } } } },
          '401': { description: 'Unauthorized' },
        },
      },
    },
    '/api/v1/marketplace/nft/buy': {
      post: {
        summary: 'Purchase a listed NFT',
        tags: ['NFT Marketplace'],
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['listingId', 'buyer'], properties: { listingId: { type: 'string' }, buyer: { type: 'string' } } } } } },
        responses: {
          '200': { description: 'Purchase successful' },
          '401': { description: 'Unauthorized' },
          '404': { description: 'Listing not found or already sold' },
        },
      },
    },
    '/api/v1/marketplace/nft/{id}': {
      get: {
        summary: 'Get NFT listing details',
        tags: ['NFT Marketplace'],
        security: [],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          '200': { description: 'NFT details', content: { 'application/json': { schema: { $ref: '#/components/schemas/NftListing' } } } },
          '404': { description: 'NFT not found' },
        },
      },
    },
    '/api/v1/marketplace/nft/private-offer': {
      post: {
        summary: 'Make a private offer on an NFT',
        tags: ['NFT Marketplace'],
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['nftId', 'buyer', 'seller', 'offer'], properties: { nftId: { type: 'string' }, buyer: { type: 'string' }, seller: { type: 'string' }, offer: { type: 'number', example: 500 } } } } } },
        responses: {
          '200': { description: 'Offer created', content: { 'application/json': { schema: { $ref: '#/components/schemas/NftOffer' } } } },
          '401': { description: 'Unauthorized' },
        },
      },
    },
    '/api/v1/marketplace/nft/offers': {
      get: {
        summary: 'Get private offers (seller only)',
        tags: ['NFT Marketplace'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'seller', in: 'query', required: true, schema: { type: 'string' }, description: 'Seller wallet address' }],
        responses: {
          '200': { description: 'Array of offers for this seller' },
          '400': { description: 'seller query parameter required' },
          '401': { description: 'Unauthorized' },
        },
      },
    },
    '/api/v1/marketplace/nft/offer/accept': {
      post: {
        summary: 'Accept a private offer',
        tags: ['NFT Marketplace'],
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['offerId', 'seller'], properties: { offerId: { type: 'string' }, seller: { type: 'string' } } } } } },
        responses: {
          '200': { description: 'Offer accepted' },
          '401': { description: 'Unauthorized' },
          '404': { description: 'Offer not found, not yours, or already processed' },
        },
      },
    },
    // ── Other app namespaces (contracts) ────────────────────────────────────────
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
