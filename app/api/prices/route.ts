import { NextResponse } from "next/server";

import { COLLATERAL_ASSETS, MARKETS } from "../../../lib/markets";

export const runtime = "nodejs";

type HermesPrice = {
	id: string;
	price: { price: string; conf: string; expo: number; publish_time: number };
	metadata?: { prev_publish_time?: number };
};

function toDecimal(value: string, expo: number) {
	return Number(value) * 10 ** expo;
}

export async function GET() {
	const feedIds = [...COLLATERAL_ASSETS.map((asset) => asset.pythFeedId), ...MARKETS.map((market) => market.pythFeedId)];
	const params = new URLSearchParams();
	feedIds.forEach((id) => params.append("ids[]", id));
	params.set("parsed", "true");

	const baseUrl = process.env.PYTH_HERMES_URL ?? "https://hermes.pyth.network";
	const headers = process.env.PYTH_API_KEY
		? { Authorization: `Bearer ${process.env.PYTH_API_KEY}` }
		: undefined;

	try {
		const response = await fetch(`${baseUrl}/v2/updates/price/latest?${params.toString()}`, {
			headers,
			next: { revalidate: 15 },
		});
		if (!response.ok) {
			throw new Error(`Hermes returned ${response.status}`);
		}
		const payload = (await response.json()) as { parsed?: HermesPrice[] };
		const prices = Object.fromEntries(
			(payload.parsed ?? []).map((entry) => [entry.id, {
				price: toDecimal(entry.price.price, entry.price.expo),
				confidence: toDecimal(entry.price.conf, entry.price.expo),
				publishTime: entry.price.publish_time,
			}]),
		);
		return NextResponse.json({
			prices,
			fetchedAt: Math.floor(Date.now() / 1000),
			source: "Pyth Hermes Core",
		});
	} catch (error) {
		return NextResponse.json(
			{ error: error instanceof Error ? error.message : "Could not load Pyth prices." },
			{ status: 502 },
		);
	}
}
