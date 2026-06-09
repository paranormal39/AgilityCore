import { MidnightAdapter } from './midnight.adapter';
import { XrplAdapter } from './xrpl.adapter';
import { XahauAdapter } from './xahau.adapter';
import { CardanoAdapter } from './cardano.adapter';
import { ChainAdapter } from './chain.interface';

export { ChainAdapter } from './chain.interface';
export { MidnightAdapter } from './midnight.adapter';
export { XrplAdapter } from './xrpl.adapter';
export { XahauAdapter } from './xahau.adapter';
export { CardanoAdapter } from './cardano.adapter';

export type ChainName = 'midnight' | 'xrpl' | 'xahau' | 'cardano';

const adapters = new Map<ChainName, ChainAdapter>();
adapters.set('midnight', new MidnightAdapter());
adapters.set('xrpl', new XrplAdapter());
adapters.set('xahau', new XahauAdapter());
adapters.set('cardano', new CardanoAdapter());

export function getAdapter(chain: ChainName): ChainAdapter {
  const adapter = adapters.get(chain);
  if (!adapter) throw new Error(`No adapter for chain: ${chain}`);
  return adapter;
}

export function getAllAdapters(): Map<ChainName, ChainAdapter> {
  return adapters;
}

export async function initAdapters(): Promise<void> {
  for (const [, adapter] of adapters) {
    await adapter.connect();
  }
}

export async function shutdownAdapters(): Promise<void> {
  for (const [, adapter] of adapters) {
    await adapter.disconnect();
  }
}
