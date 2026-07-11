"use client";

import {
	BASE_FEE,
	Contract,
	nativeToScVal,
	Networks,
	rpc,
	scValToNative,
	TransactionBuilder,
} from "@stellar/stellar-sdk";
import { getAddress, getNetwork, isConnected, setAllowed, signTransaction } from "@stellar/freighter-api";

export const STELLAR_TESTNET_RPC = "https://soroban-testnet.stellar.org";
export const STELLAR_TESTNET_PASSPHRASE = Networks.TESTNET;
export const ASTERA_TESTNET_CONTRACT_ID =
	process.env.NEXT_PUBLIC_ASTERA_TESTNET_CONTRACT_ID ??
	"CC23XANUQKUXAU3ADPA3WMMRYHJTV6JPACSUY3JLP75MRATPFU5T3O6V";
export const XLM_SAC = "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC";
export const USDC_SAC = "CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA";

export type WalletState = {
	address: string;
	shortAddress: string;
};

export type AsteraAccountRisk = {
	cash_collateral_e8?: bigint;
	synthetic_value_e8?: bigint;
	initial_margin_required_e8?: bigint;
	borrow_capacity_e8?: bigint;
	debt_e8?: bigint;
	available_borrow_e8?: bigint;
	health_factor_bps?: bigint;
};

export type AsteraAgentSession = {
	owner: string;
	agent: string;
	limit_e8: bigint;
	used_e8: bigint;
	risk_level: number;
	expires_at: bigint;
	active: boolean;
};

export async function connectFreighter(): Promise<WalletState> {
	const connection = await isConnected();
	if (connection.error || !connection.isConnected) {
		throw new Error("Freighter is not available. Install it, then select Stellar Testnet.");
	}
	const access = await setAllowed();
	if (access.error || !access.isAllowed) {
		throw new Error("Wallet connection was not approved.");
	}
	const network = await getNetwork();
	if (network.error || network.networkPassphrase !== STELLAR_TESTNET_PASSPHRASE) {
		throw new Error("Select Stellar Testnet in Freighter before connecting to astera.");
	}
	const result = await getAddress();
	if (result.error || !result.address) {
		throw new Error("Freighter did not return a Stellar address.");
	}
	return {
		address: result.address,
		shortAddress: `${result.address.slice(0, 5)}...${result.address.slice(-4)}`,
	};
}

export function toTokenUnits(amount: string | number, decimals = 7): bigint {
	const raw = String(amount).trim();
	if (!/^\d*(\.\d*)?$/.test(raw) || !raw || raw === ".") {
		throw new Error("Enter a valid amount.");
	}
	const [whole = "0", fraction = ""] = raw.split(".");
	const scale = 10n ** BigInt(decimals);
	const fractionUnits = BigInt((fraction.slice(0, decimals)).padEnd(decimals, "0") || "0");
	return BigInt(whole || "0") * scale + fractionUnits;
}

export function toSyntheticUnits(amount: string | number) {
	return toTokenUnits(amount, 8);
}

export function fromE8(value?: bigint | number) {
	if (value === undefined) return 0;
	return Number(value) / 100_000_000;
}

function client() {
	return new rpc.Server(STELLAR_TESTNET_RPC);
}

async function preparedInvocation(address: string, method: string, args: ReturnType<typeof nativeToScVal>[]) {
	const server = client();
	const account = await server.getAccount(address);
	const transaction = new TransactionBuilder(account, {
		fee: BASE_FEE,
		networkPassphrase: STELLAR_TESTNET_PASSPHRASE,
	})
		.addOperation(new Contract(ASTERA_TESTNET_CONTRACT_ID).call(method, ...args))
		.setTimeout(60)
		.build();
	return { server, transaction: await server.prepareTransaction(transaction) };
}

export async function invokeAstera(
	address: string,
	method: string,
	args: ReturnType<typeof nativeToScVal>[],
) {
	const { server, transaction } = await preparedInvocation(address, method, args);
	const signed = await signTransaction(transaction.toXDR(), {
		address,
		networkPassphrase: STELLAR_TESTNET_PASSPHRASE,
	});
	if (signed.error || !signed.signedTxXdr) {
		throw new Error(signed.error?.message ?? "Transaction was not signed.");
	}
	const parsed = TransactionBuilder.fromXDR(signed.signedTxXdr, STELLAR_TESTNET_PASSPHRASE);
	const response = await server.sendTransaction(parsed);
	if (response.status === "ERROR") {
		throw new Error("Stellar rejected the transaction before it was submitted.");
	}
	for (let attempt = 0; attempt < 20; attempt += 1) {
		await new Promise((resolve) => window.setTimeout(resolve, 1_000));
		const result = await server.getTransaction(response.hash);
		if (result.status === "SUCCESS") return response.hash;
		if (result.status === "FAILED") {
			throw new Error("The contract rejected the transaction. Check collateral, price freshness, and risk limits.");
		}
	}
	throw new Error("Transaction submitted but is still confirming. Check Stellar Expert with the hash.");
}

export async function readAstera<T>(address: string, method: string, args: ReturnType<typeof nativeToScVal>[]) {
	const server = client();
	const account = await server.getAccount(address);
	const transaction = new TransactionBuilder(account, {
		fee: BASE_FEE,
		networkPassphrase: STELLAR_TESTNET_PASSPHRASE,
	})
		.addOperation(new Contract(ASTERA_TESTNET_CONTRACT_ID).call(method, ...args))
		.setTimeout(30)
		.build();
	const simulation = await server.simulateTransaction(transaction);
	if ("error" in simulation) {
		throw new Error(simulation.error);
	}
	if (!simulation.result) return null;
	return scValToNative(simulation.result.retval) as T;
}

export function addressScVal(address: string) {
	return nativeToScVal(address, { type: "address" });
}

export function tokenScVal(amount: bigint) {
	return nativeToScVal(amount, { type: "i128" });
}

export function u32ScVal(value: number) {
	return nativeToScVal(value, { type: "u32" });
}

export function u64ScVal(value: bigint) {
	return nativeToScVal(value, { type: "u64" });
}

export function symbolScVal(symbol: string) {
	return nativeToScVal(symbol, { type: "symbol" });
}
