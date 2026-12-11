/**
 * Lightweight, zero-dependency Solana Web3 helper for browser wallets (Phantom, Solflare, Backpack)
 * Constructs a native SystemProgram.transfer wire transaction without requiring 40MB Buffer polyfills.
 */

const BASE58_ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';

export function decodeBase58(input: string): Uint8Array {
  if (!input || input.length === 0) return new Uint8Array(0);

  const bytes = [0];
  for (let i = 0; i < input.length; i++) {
    const char = input[i];
    const value = BASE58_ALPHABET.indexOf(char);
    if (value === -1) {
      throw new Error(`Invalid Base58 character "${char}"`);
    }

    let carry = value;
    for (let j = 0; j < bytes.length; j++) {
      carry += bytes[j] * 58;
      bytes[j] = carry & 0xff;
      carry >>= 8;
    }
    while (carry > 0) {
      bytes.push(carry & 0xff);
      carry >>= 8;
    }
  }

  // Leading '1's in Base58 represent leading 0x00 bytes
  for (let i = 0; i < input.length && input[i] === '1'; i++) {
    bytes.push(0);
  }

  return new Uint8Array(bytes.reverse());
}

export interface SolanaWalletProvider {
  isPhantom?: boolean;
  isSolflare?: boolean;
  publicKey?: { toString: () => string };
  connect: (opts?: { onlyIfTrusted?: boolean }) => Promise<{ publicKey: { toString: () => string } }>;
  signAndSendTransaction: (
    transaction: { version: 'legacy'; serialize: (_opts?: any) => Uint8Array },
    options?: { skipPreflight?: boolean }
  ) => Promise<{ signature: string } | string>;
}

export function getInjectedSolanaWallet(): {
  provider: SolanaWalletProvider;
  name: string;
} | null {
  if (typeof window === 'undefined') return null;
  const w = window as any;

  if (w.phantom?.solana?.isPhantom) {
    return { provider: w.phantom.solana, name: 'Phantom' };
  }
  if (w.solflare?.isSolflare) {
    return { provider: w.solflare, name: 'Solflare' };
  }
  if (w.backpack?.isBackpack || w.xnft?.solana) {
    return { provider: w.backpack || w.xnft.solana, name: 'Backpack' };
  }
  if (w.solana && typeof w.solana.connect === 'function') {
    return {
      provider: w.solana,
      name: w.solana.isPhantom ? 'Phantom' : 'Solana Wallet',
    };
  }
  return null;
}

/**
 * Build a 169-byte native Solana legacy wire transaction for SystemProgram.transfer
 */
export function buildSolTransferWireTx(
  fromPubkeyStr: string,
  toPubkeyStr: string,
  lamports: number,
  recentBlockhashStr: string
): { version: 'legacy'; serialize: (_opts?: any) => Uint8Array } {
  const fromBytes = decodeBase58(fromPubkeyStr);
  const toBytes = decodeBase58(toPubkeyStr);
  const blockhashBytes = decodeBase58(recentBlockhashStr);
  const systemProgramBytes = new Uint8Array(32); // 11111111111111111111111111111111

  if (fromBytes.length !== 32) throw new Error('Invalid sender Solana public key length.');
  if (toBytes.length !== 32) throw new Error('Invalid destination Solana public key length.');
  if (blockhashBytes.length !== 32) throw new Error('Invalid Solana recent blockhash.');
  if (fromPubkeyStr === toPubkeyStr) {
    throw new Error('Sender wallet cannot be the same as the destination treasury wallet.');
  }

  // Instruction data: u32LE(2 = Transfer) + u64LE(lamports) = 12 bytes
  const ixData = new Uint8Array(12);
  const view = new DataView(ixData.buffer);
  view.setUint32(0, 2, true);
  view.setBigUint64(4, BigInt(Math.round(lamports)), true);

  // Legacy Message (104 bytes)
  const msg = new Uint8Array(104);
  let offset = 0;

  // Header: 1 required signature, 0 readonly signed, 1 readonly unsigned (SystemProgram)
  msg[offset++] = 1;
  msg[offset++] = 0;
  msg[offset++] = 1;

  // Compact-u16 account count = 3
  msg[offset++] = 3;
  msg.set(fromBytes, offset);
  offset += 32;
  msg.set(toBytes, offset);
  offset += 32;
  msg.set(systemProgramBytes, offset);
  offset += 32;

  // Recent blockhash (32 bytes)
  msg.set(blockhashBytes, offset);
  offset += 32;

  // Compact-u16 instructions count = 1
  msg[offset++] = 1;
  // Program ID index = 2 (SystemProgram)
  msg[offset++] = 2;
  // Compact-u16 account indices count = 2 -> [0 (from), 1 (to)]
  msg[offset++] = 2;
  msg[offset++] = 0;
  msg[offset++] = 1;
  // Compact-u16 instruction data length = 12
  msg[offset++] = 12;
  msg.set(ixData, offset);

  // Full wire transaction: compact-u16 sig count (1) + 64-byte empty sig + 104-byte message = 169 bytes
  const wireTx = new Uint8Array(1 + 64 + msg.length);
  wireTx[0] = 1;
  // bytes 1..64 are 0x00 signature placeholder
  wireTx.set(msg, 65);

  return {
    version: 'legacy',
    serialize: () => wireTx,
  };
}

/**
 * Connect to user's injected Solana wallet (Phantom / Solflare) and prompt native SOL transfer
 */
export async function payWithBrowserSolanaWallet(
  treasuryAddress: string,
  solAmount: number,
  recentBlockhash: string
): Promise<{ signature: string; senderAddress: string; walletName: string }> {
  const detected = getInjectedSolanaWallet();
  if (!detected) {
    throw new Error(
      'No Solana browser wallet (Phantom or Solflare) detected. Install Phantom or send SOL via QR / Copy Address below and paste your transaction signature.'
    );
  }

  const { provider, name } = detected;
  const conn = await provider.connect();
  const senderAddress = conn?.publicKey?.toString() || provider.publicKey?.toString();
  if (!senderAddress) {
    throw new Error(`Could not read public key from ${name}. Please unlock your wallet and try again.`);
  }

  const lamports = Math.round(solAmount * 1_000_000_000);
  if (lamports <= 0) {
    throw new Error('Invalid SOL transfer amount.');
  }

  const tx = buildSolTransferWireTx(senderAddress, treasuryAddress, lamports, recentBlockhash);
  const res = await provider.signAndSendTransaction(tx);
  const signature = typeof res === 'string' ? res : res?.signature;

  if (!signature) {
    throw new Error('Wallet did not return a transaction signature.');
  }

  return {
    signature,
    senderAddress,
    walletName: name,
  };
}
