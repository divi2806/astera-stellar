import type { Market } from "./markets";

export const BPS = 10_000;

export type CollateralInput = {
	amount: number;
	price: number;
	haircutBps: number;
};

export type MintQuote = {
	collateralValue: number;
	dynamicMarginBps: number;
	positionValue: number;
	requiredMargin: number;
	maxNotional: number;
	borrowCapacity: number;
	healthFactor: number;
	isWithinLimits: boolean;
};

export function calculateMintQuote(
	collateral: CollateralInput[],
	market: Market,
	price: number,
	quantity: number,
	openInterestRatio = 0,
): MintQuote {
	const collateralValue = collateral.reduce(
		(total, asset) => total + asset.amount * asset.price * (asset.haircutBps / BPS),
		0,
	);
	const skewBuffer = Math.min(800, Math.max(0, openInterestRatio) * 800);
	const dynamicMarginBps = market.initialMarginBps + skewBuffer;
	const positionValue = Math.max(0, quantity) * Math.max(0, price);
	const requiredMargin = positionValue * (dynamicMarginBps / BPS);
	const maxNotional = dynamicMarginBps ? collateralValue * BPS / dynamicMarginBps : 0;
	const borrowCapacity = positionValue * (market.borrowLtvBps / BPS);
	const support = collateralValue + borrowCapacity;
	const healthFactor = requiredMargin ? support / requiredMargin : Infinity;
	return {
		collateralValue,
		dynamicMarginBps,
		positionValue,
		requiredMargin,
		maxNotional,
		borrowCapacity,
		healthFactor,
		isWithinLimits: requiredMargin <= collateralValue,
	};
}

export function formatUsd(value: number, maximumFractionDigits = 2) {
	return new Intl.NumberFormat("en-US", {
		style: "currency",
		currency: "USD",
		maximumFractionDigits,
	}).format(Number.isFinite(value) ? value : 0);
}

export function formatAmount(value: number, maximumFractionDigits = 4) {
	return new Intl.NumberFormat("en-US", {
		maximumFractionDigits,
	}).format(Number.isFinite(value) ? value : 0);
}
