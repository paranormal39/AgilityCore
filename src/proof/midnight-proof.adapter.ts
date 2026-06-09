import { ProofAdapter, ProofRequest, ProofResult, ProofServerStatus } from './proof.interface';
import { logger } from '../lib/logger';

const PROOF_SERVER_URL = process.env.MIDNIGHT_PROOF_SERVER_URL || 'http://localhost:6300';

export class MidnightProofAdapter implements ProofAdapter {
  private url: string;
  private simulation: boolean;

  constructor() {
    this.url = PROOF_SERVER_URL;
    this.simulation = !process.env.MIDNIGHT_PROOF_SERVER_URL;
    logger.info({ url: this.url, simulation: this.simulation }, 'MidnightProofAdapter initialized');
  }

  async status(): Promise<ProofServerStatus> {
    if (this.simulation) {
      return { connected: false, url: this.url, mode: 'simulation' };
    }
    try {
      const res = await fetch(`${this.url}/health`);
      return { connected: res.ok, url: this.url, mode: 'live' };
    } catch (err) {
      return { connected: false, url: this.url, mode: 'live', error: String(err) };
    }
  }

  async generate(request: ProofRequest): Promise<ProofResult> {
    logger.info({ type: request.type, simulation: this.simulation }, 'ProofAdapter: generate()');

    if (this.simulation) {
      return {
        valid: true,
        proofHash: `sim_proof_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
        nullifier: `sim_nullifier_${Date.now()}`,
        publicInputs: [],
        simulation: true,
      };
    }

    try {
      const res = await fetch(`${this.url}/prove`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      });
      if (!res.ok) throw new Error(`Proof server ${res.status}: ${res.statusText}`);
      const data = await res.json() as ProofResult;
      return { ...data, simulation: false };
    } catch (err) {
      logger.error({ err }, 'ProofAdapter: generate() failed');
      return { valid: false, simulation: false, error: String(err) };
    }
  }

  async verify(proofHash: string, inputs?: Record<string, unknown>): Promise<ProofResult> {
    logger.info({ proofHash, simulation: this.simulation }, 'ProofAdapter: verify()');

    if (this.simulation) {
      return { valid: true, proofHash, simulation: true };
    }

    try {
      const res = await fetch(`${this.url}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ proofHash, inputs }),
      });
      if (!res.ok) throw new Error(`Proof server ${res.status}`);
      const data = await res.json() as ProofResult;
      return { ...data, simulation: false };
    } catch (err) {
      logger.error({ err }, 'ProofAdapter: verify() failed');
      return { valid: false, simulation: false, error: String(err) };
    }
  }
}

export const proofAdapter = new MidnightProofAdapter();
