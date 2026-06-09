export interface ProofRequest {
  type: 'membership' | 'governance' | 'treasury' | 'custom';
  inputs: Record<string, unknown>;
  contractAddress?: string;
}

export interface ProofResult {
  valid: boolean;
  proofHash?: string;
  nullifier?: string;
  publicInputs?: unknown[];
  simulation: boolean;
  error?: string;
}

export interface ProofServerStatus {
  connected: boolean;
  url: string;
  mode: 'live' | 'simulation';
  error?: string;
}

export interface ProofAdapter {
  status(): Promise<ProofServerStatus>;
  generate(request: ProofRequest): Promise<ProofResult>;
  verify(proofHash: string, inputs?: Record<string, unknown>): Promise<ProofResult>;
}
