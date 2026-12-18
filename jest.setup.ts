/**
 * Global Jest setup — applied before every test file.
 * Sets environment variables that modules read at import time.
 */
process.env.STELLAR_ENCRYPTION_KEY = "test-encryption-key-32-chars-long!";
process.env.STELLAR_NETWORK = "testnet";
process.env.NEXT_PUBLIC_RIZO_WALLET_ADDRESS =
  "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5";
process.env.NEXTAUTH_SECRET = "test-secret";
process.env.LOYALTY_CONTRACT_ID = ""; // empty → loyalty call is skipped
