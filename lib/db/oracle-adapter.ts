/**
 * Oracle Free Tier (oracledb) Connection & Migration Adapter Skeleton
 *
 * Currently, all application data is stored in /data/*.json via lib/db/json-store.ts
 * and accessed through lib/db/repositories.ts.
 *
 * When migrating to Oracle Autonomous Database Free Tier (or Oracle 23ai Free):
 * 1. Install the official pure-JS thin-mode driver (no Oracle Instant Client required):
 *      npm install oracledb
 * 2. Set DB_DRIVER=oracle and Oracle credentials in .env:
 *      ORACLE_USER=KERNL_APP
 *      ORACLE_PASSWORD=...
 *      ORACLE_CONNECT_STRING=(description=...)   # From OCI Autonomous DB Wallet / TNS
 *      ORACLE_WALLET_DIR=./oracle/wallet          # Optional if using mTLS wallet
 *      ORACLE_WALLET_PASSWORD=...
 * 3. Run oracle/schema.sql in Oracle SQL Developer / SQLcl / OCI Database Actions.
 * 4. Run `npx tsx scripts/export-to-oracle.ts` to generate oracle/seed_from_data.sql
 *    and execute it against your Oracle instance.
 * 5. Replace repository implementations in lib/db/repositories.ts to call executeOracle().
 */

export interface OracleConfig {
  user: string;
  password: string;
  connectString: string;
  walletLocation?: string;
  walletPassword?: string;
}

export function getOracleConfigFromEnv(): OracleConfig | null {
  const user = process.env.ORACLE_USER;
  const password = process.env.ORACLE_PASSWORD;
  const connectString = process.env.ORACLE_CONNECT_STRING;
  if (!user || !password || !connectString) return null;
  return {
    user,
    password,
    connectString,
    walletLocation: process.env.ORACLE_WALLET_DIR || undefined,
    walletPassword: process.env.ORACLE_WALLET_PASSWORD || undefined,
  };
}

export function isOracleConfigured(): boolean {
  return process.env.DB_DRIVER === "oracle" && getOracleConfigFromEnv() !== null;
}
