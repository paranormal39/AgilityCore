import { z } from 'zod';
import * as dotenv from 'dotenv';

dotenv.config();

const envSchema = z.object({
  PORT: z.string().default('3000').transform(Number),
  NODE_ENV: z.enum(['development', 'production', 'test', 'container']).default('development'),
  ADMIN_API_KEY: z.string().min(1, 'ADMIN_API_KEY is required'),
  SIMULATION_MODE: z.string().default('false').transform((v) => v !== 'false'),
  USE_REAL_TRADING: z.string().default('true').transform((v) => v === 'true'),
  CORS_ORIGINS: z.string().default('http://localhost:5173,http://localhost:3000'),

  MIDNIGHT_RPC_URL: z.string().default('https://rpc.testnet.midnight.network'),
  MIDNIGHT_NETWORK: z.string().default('testnet'),
  MIDNIGHT_WALLET_ADDRESS: z.string().default(''),
  MIDNIGHT_WALLET_SEED: z.string().default(''),
  MIDNIGHT_WALLET_PRIVATE_KEY: z.string().default(''),

  XRPL_SERVER: z.string().default('wss://s.altnet.rippletest.net:51233'),
  XRPL_NETWORK: z.string().default('testnet'),
  XRPL_WALLET_SEED: z.string().default(''),
  XRPL_WALLET_ADDRESS: z.string().default(''),

  XAHAU_SERVER: z.string().default('wss://xahau-test.net/'),
  XAHAU_TESTNET: z.string().default('wss://xahau-test.net/'),
  XAHAU_NETWORK: z.string().default('testnet'),
  XAHAU_WALLET_SEED: z.string().default(''),
  XAHAU_WALLET_ADDRESS: z.string().default(''),

  BLOCKFROST_API_KEY: z.string().default(''),
  BLOCKFROST_URL: z.string().default('https://cardano-preview.blockfrost.io/api/v0'),
  CARDANO_NETWORK: z.string().default('preview'),
  ADA_WALLET_MNEMONIC: z.string().default(''),

  DATABASE_URL: z.string().default('./data/registry.db'),

  BIRDEYE_API_KEY: z.string().default(''),
  COINGECKO_API_KEY: z.string().default(''),
  DEXSCREENER_API_KEY: z.string().default(''),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid environment configuration:');
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;

export const isSimulation = (): boolean => env.SIMULATION_MODE;

export const hasRealCredentials = (chain: 'midnight' | 'xrpl' | 'xahau' | 'cardano'): boolean => {
  const placeholders = ['', 'your_', 'change_me', 'placeholder'];
  const isReal = (v: string) => v.length > 0 && !placeholders.some((p) => v.startsWith(p));
  switch (chain) {
    case 'midnight': return isReal(env.MIDNIGHT_WALLET_SEED) || isReal(env.MIDNIGHT_WALLET_PRIVATE_KEY);
    case 'xrpl':     return isReal(env.XRPL_WALLET_SEED);
    case 'xahau':    return isReal(env.XAHAU_WALLET_SEED);
    case 'cardano':  return isReal(env.BLOCKFROST_API_KEY);
    default:         return false;
  }
};
