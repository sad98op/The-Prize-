imp// theprize-sdk.ts
import { 
  createPublicClient, 
  createWalletClient, 
  http, 
  type Address, 
  type Hash, 
  type PublicClient, 
  type WalletClient 
} from 'viem';
import { mainnet, base, arbitrum } from 'viem/chains';
import { privateKeyToAccount } from 'viem/accounts';

export type SupportedChain = typeof mainnet | typeof base | typeof arbitrum;

export interface ThePrizeSDKConfig {
  chain: SupportedChain;
  contractAddress: Address;
  usdcAddress: Address;
  rpcUrl?: string;
}

export interface Raffle {
  id: bigint;
  prizePool: bigint;
  entryPrice: bigint;
  maxEntries: bigint;
  currentEntries: bigint;
  deadline: bigint;
  isDrawn: boolean;
  winner: Address;
  participants: Address[]; // Optional - can be fetched separately
}

export interface RaffleStats {
  totalRaffles: bigint;
  activeRaffles: number;
}

export interface EnterRaffleParams {
  raffleId: bigint;
  onApproved?: () => void;
  onEntered?: (txHash: Hash) => void;
}

/**
 * The Prize Official TypeScript SDK
 */
export class ThePrizeSDK {
  public readonly publicClient: PublicClient;
  private walletClient?: WalletClient;
  private readonly contractAddress: Address;
  private readonly usdcAddress: Address;
  private readonly chain: SupportedChain;

  // Contract ABI with full typing
  private readonly abi = [
    {
      name: 'raffleCount',
      type: 'function',
      stateMutability: 'view',
      inputs: [],
      outputs: [{ type: 'uint256' }],
    },
    {
      name: 'raffles',
      type: 'function',
      stateMutability: 'view',
      inputs: [{ name: 'raffleId', type: 'uint256' }],
      outputs: [
        { name: 'prizePool', type: 'uint256' },
        { name: 'entryPrice', type: 'uint256' },
        { name: 'maxEntries', type: 'uint256' },
        { name: 'currentEntries', type: 'uint256' },
        { name: 'deadline', type: 'uint256' },
        { name: 'isDrawn', type: 'bool' },
        { name: 'winner', type: 'address' },
      ],
    },
    {
      name: 'enterRaffle',
      type: 'function',
      stateMutability: 'nonpayable',
      inputs: [{ name: 'raffleId', type: 'uint256' }],
      outputs: [],
    },
  ] as const;

  constructor(config: ThePrizeSDKConfig) {
    this.chain = config.chain;
    this.contractAddress = config.contractAddress;
    this.usdcAddress = config.usdcAddress;

    this.publicClient = createPublicClient({
      chain: config.chain,
      transport: http(config.rpcUrl),
    });
  }

  /** Connect wallet using private key */
  connect(privateKey: `0x${string}`): this {
    const account = privateKeyToAccount(privateKey);
    this.walletClient = createWalletClient({
      account,
      chain: this.chain,
      transport: http(),
    });
    return this;
  }

  /** Get total number of raffles created */
  async getRaffleCount(): Promise<bigint> {
    return this.publicClient.readContract({
      address: this.contractAddress,
      abi: this.abi,
      functionName: 'raffleCount',
    });
  }

  /** Get detailed raffle information */
  async getRaffle(raffleId: bigint): Promise<Raffle> {
    const data = await this.publicClient.readContract({
      address: this.contractAddress,
      abi: this.abi,
      functionName: 'raffles',
      args: [raffleId],
    });

    return {
      id: raffleId,
      prizePool: data[0],
      entryPrice: data[1],
      maxEntries: data[2],
      currentEntries: data[3],
      deadline: data[4],
      isDrawn: data[5],
      winner: data[6],
      participants: [], // Can be extended with another function
    };
  }

  /** Get all active (ongoing) raffles */
  async getActiveRaffles(): Promise<Raffle[]> {
    const count = await this.getRaffleCount();
    const active: Raffle[] = [];

    for (let i = 1n; i <= count; i++) {
      try {
        const raffle = await this.getRaffle(i);
        const now = BigInt(Math.floor(Date.now() / 1000));

        if (!raffle.isDrawn && raffle.deadline > now) {
          active.push(raffle);
        }
      } catch (error) {
        console.warn(`Failed to fetch raffle #${i}`);
      }
    }

    return active;
  }

  /** Enter a raffle (Core function) */
  async enterRaffle(raffleId: bigint): Promise<Hash> {
    if (!this.walletClient?.account) {
      throw new Error('Wallet not connected. Call sdk.connect(privateKey) first.');
    }

    const raffle = await this.getRaffle(raffleId);

    if (raffle.isDrawn) throw new Error('Raffle has already been drawn');
    if (BigInt(Math.floor(Date.now() / 1000)) > raffle.deadline) {
      throw new Error('Raffle has ended');
    }
    if (raffle.currentEntries >= raffle.maxEntries) {
      throw new Error('Raffle is full');
    }

    // TODO: Add USDC approval check + approval transaction in production

    const hash = await this.walletClient.writeContract({
      address: this.contractAddress,
      abi: this.abi,
      functionName: 'enterRaffle',
      args: [raffleId],
      account: this.walletClient.account,
    });

    return hash;
  }

  /** Get current stats */
  async getStats(): Promise<RaffleStats> {
    const total = await this.getRaffleCount();
    const active = await this.getActiveRaffles();
    
    return {
      totalRaffles: total,
      activeRaffles: active.length,
    };
  }
}

// ====================
// Usage Example
// ====================

/*
const sdk = new ThePrizeSDK({
  chain: base,
  contractAddress: '0xYourContractAddressHere...',
  usdcAddress: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913', // USDC on Base
});

// Connect
sdk.connect('0xYOUR_PRIVATE_KEY');

// Get active raffles
const activeRaffles = await sdk.getActiveRaffles();
console.log(activeRaffles);

// Enter raffle
const txHash = await sdk.enterRaffle(5n);
console.log('Transaction hash:', txHash);
*/ort './App.css';

function App() {
  return (
    <div className="App">
      <header className="App-header">
        <img src="Octocat.png" className="App-logo" alt="logo" />
        <p>
          GitHub Codespaces <span className="heart">♥️</span> React
        </p>
        <p className="small">
          Edit <code>src/App.jsx</code> and save to reload.
        </p>
        <p>
          <a
            className="App-link"
            href="https://reactjs.org"
            target="_blank"
            rel="noopener noreferrer"
          >
            Learn React
          </a>
        </p>
      </header>
    </div>
  );
}

export default App;
