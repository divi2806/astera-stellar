"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import {
	ArrowDownUp,
	ArrowUpRight,
	BadgeCheck,
	BarChart3,
	Bot,
	ChevronDown,
	CircleAlert,
	CircleCheck,
	CircleDollarSign,
	Clock3,
	Coins,
	ExternalLink,
	Gauge,
	Landmark,
	LoaderCircle,
	LockKeyhole,
	Menu,
	Plus,
	RefreshCw,
	Search,
	ShieldCheck,
	SlidersHorizontal,
	Sparkles,
	Wallet,
	X,
} from "lucide-react";

import { COLLATERAL_ASSETS, MARKETS, MARKET_BY_TICKER, type Market } from "../../lib/markets";
import { calculateMintQuote, formatAmount, formatUsd } from "../../lib/risk";
import {
	addressScVal,
	ASTERA_TESTNET_CONTRACT_ID,
	connectFreighter,
	fromE8,
	invokeAstera,
	readAstera,
	symbolScVal,
	tokenScVal,
	toSyntheticUnits,
	toTokenUnits,
	u32ScVal,
	u64ScVal,
	type AsteraAccountRisk,
	USDC_SAC,
	XLM_SAC,
	type WalletState,
} from "../../lib/stellar";

type AppPage = "overview" | "markets" | "portfolio" | "borrow" | "agent";

type Price = {
	price: number;
	confidence: number;
	publishTime: number;
};

type PriceState = {
	prices: Record<string, Price>;
	fetchedAt?: number;
	source?: string;
	error?: string;
};

type PortfolioState = {
	risk: AsteraAccountRisk | null;
	positions: Record<string, number>;
	collateral: Record<string, number>;
	debt: Record<string, number>;
	error?: string;
};

const NAV: { page: AppPage; label: string; href: string }[] = [
	{ page: "overview", label: "Overview", href: "/app" },
	{ page: "markets", label: "Markets", href: "/markets" },
	{ page: "portfolio", label: "Portfolio", href: "/portfolio" },
	{ page: "borrow", label: "Borrow", href: "/borrow" },
	{ page: "agent", label: "Agent", href: "/agent" },
];

const TOKENS = {
	XLM: XLM_SAC,
	USDC: USDC_SAC,
} as const;

const EMPTY_PORTFOLIO: PortfolioState = {
	risk: null,
	positions: {},
	collateral: {},
	debt: {},
};

function shortId(id: string) {
	return `${id.slice(0, 7)}...${id.slice(-5)}`;
}

function LogoMark({ ticker, size = "md" }: { ticker: string; size?: "sm" | "md" | "lg" }) {
	const className = `asset-mark asset-mark-${size}`;
	if (ticker === "XLM") {
		return <span className={`${className} asset-mark-stellar`}><img src="/assets/logos/stellar.svg" alt="" /></span>;
	}
	if (ticker === "USDC") {
		return <span className={className}><img src="/assets/logos/usdc.svg" alt="" /></span>;
	}
	const market = MARKET_BY_TICKER[ticker];
	if (market) {
		return <span className={`${className} asset-mark-market asset-mark-${ticker.toLowerCase()}`}><img src={market.logoSrc} alt="" /></span>;
	}
	return <span className={`${className} asset-mark-ticker`}>{ticker.slice(0, 2)}</span>;
}

function priceFor(priceState: PriceState, feedId: string) {
	return priceState.prices[feedId];
}

function isPriceStale(price?: Price) {
	return !price || Date.now() / 1000 - price.publishTime > 86_400;
}

function normaliseRisk(value: unknown): AsteraAccountRisk | null {
	if (!value || typeof value !== "object") return null;
	const record = value instanceof Map ? Object.fromEntries(value.entries()) : value as Record<string, unknown>;
	return record as AsteraAccountRisk;
}

function decimalValue(value: string) {
	return /^\d*(\.\d*)?$/.test(value) && value !== "" && value !== "." ? Number(value) : 0;
}

export function AsteraApp({ page }: { page: AppPage }) {
	const [wallet, setWallet] = useState<WalletState | null>(null);
	const [mobileOpen, setMobileOpen] = useState(false);
	const [prices, setPrices] = useState<PriceState>({ prices: {} });
	const [portfolio, setPortfolio] = useState<PortfolioState>(EMPTY_PORTFOLIO);
	const [portfolioLoading, setPortfolioLoading] = useState(false);
	const [walletError, setWalletError] = useState("");
	const [notice, setNotice] = useState<{ kind: "success" | "error"; text: string; hash?: string } | null>(null);

	const refreshPrices = useCallback(async () => {
		try {
			const response = await fetch("/api/prices", { cache: "no-store" });
			const body = await response.json() as PriceState;
			if (!response.ok) throw new Error(body.error ?? "Could not load Pyth prices.");
			setPrices(body);
		} catch (error) {
			setPrices((current) => ({ ...current, error: error instanceof Error ? error.message : "Could not load Pyth prices." }));
		}
	}, []);

	const refreshPortfolio = useCallback(async (address = wallet?.address) => {
		if (!address) return;
		setPortfolioLoading(true);
		try {
			const [rawRisk, rawPositions, rawCollateral, rawDebt] = await Promise.all([
				readAstera<unknown>(address, "account_risk", [addressScVal(address)]),
				Promise.all(MARKETS.map((market) => readAstera<bigint>(address, "position", [addressScVal(address), symbolScVal(market.symbol)]))),
				Promise.all(COLLATERAL_ASSETS.map((asset) => readAstera<bigint>(address, "collateral_balance", [addressScVal(address), addressScVal(TOKENS[asset.ticker])]))),
				Promise.all(COLLATERAL_ASSETS.map((asset) => readAstera<bigint>(address, "debt_balance", [addressScVal(address), addressScVal(TOKENS[asset.ticker])]))),
			]);
			setPortfolio({
				risk: normaliseRisk(rawRisk),
				positions: Object.fromEntries(MARKETS.map((market, index) => [market.ticker, fromE8(rawPositions[index] ?? BigInt(0))])),
				collateral: Object.fromEntries(COLLATERAL_ASSETS.map((asset, index) => [asset.ticker, Number(rawCollateral[index] ?? 0n) / 10_000_000])),
				debt: Object.fromEntries(COLLATERAL_ASSETS.map((asset, index) => [asset.ticker, Number(rawDebt[index] ?? 0n) / 10_000_000])),
			});
		} catch (error) {
			setPortfolio((current) => ({ ...current, error: error instanceof Error ? error.message : "Could not load this vault." }));
		} finally {
			setPortfolioLoading(false);
		}
	}, [wallet?.address]);

	useEffect(() => {
		void refreshPrices();
		const timer = window.setInterval(() => void refreshPrices(), 20_000);
		return () => window.clearInterval(timer);
	}, [refreshPrices]);

	useEffect(() => {
		if (wallet?.address) void refreshPortfolio(wallet.address);
	}, [wallet?.address, refreshPortfolio]);

	const connect = async () => {
		setWalletError("");
		try {
			const connected = await connectFreighter();
			setWallet(connected);
			setNotice({ kind: "success", text: `Connected ${connected.shortAddress} on Stellar Testnet.` });
		} catch (error) {
			setWalletError(error instanceof Error ? error.message : "Could not connect Freighter.");
		}
	};

	const submitted = async (run: () => Promise<string>, message: string) => {
		setNotice(null);
		try {
			const hash = await run();
			setNotice({ kind: "success", text: message, hash });
			await refreshPortfolio();
		} catch (error) {
			setNotice({ kind: "error", text: error instanceof Error ? error.message : "The transaction could not be completed." });
		}
	};

	return (
		<div className="app-shell">
			<header className="app-header">
				<Link className="app-brand" href="/app" aria-label="astera app home">astera<span>app</span></Link>
				<nav className="app-nav" aria-label="Application">
					{NAV.map((item) => <Link key={item.page} href={item.href} aria-current={page === item.page ? "page" : undefined}>{item.label}</Link>)}
				</nav>
				<div className="app-header-actions">
					<span className="network-status"><i /> Stellar testnet</span>
					<button className="app-icon-button app-mobile-menu" type="button" aria-label="Open app navigation" aria-expanded={mobileOpen} onClick={() => setMobileOpen((open) => !open)}>
						{mobileOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
					</button>
					<button className="wallet-button" type="button" onClick={() => void connect()} aria-busy={false}>
						<Wallet aria-hidden="true" /> {wallet ? wallet.shortAddress : "Connect wallet"}
					</button>
				</div>
			</header>
			{mobileOpen && <nav className="app-mobile-nav" aria-label="Application mobile navigation">{NAV.map((item) => <Link key={item.page} href={item.href} onClick={() => setMobileOpen(false)}>{item.label}</Link>)}</nav>}
			<main className="app-main">
				{walletError && <InlineNotice kind="error" text={walletError} onDismiss={() => setWalletError("")} />}
				{notice && <InlineNotice kind={notice.kind} text={notice.text} hash={notice.hash} onDismiss={() => setNotice(null)} />}
				{page === "overview" && <Overview prices={prices} wallet={wallet} onConnect={connect} onSubmit={submitted} />}
				{page === "markets" && <Markets prices={prices} />}
				{page === "portfolio" && <Portfolio wallet={wallet} portfolio={portfolio} loading={portfolioLoading} prices={prices} onConnect={connect} onRefresh={() => void refreshPortfolio()} />}
				{page === "borrow" && <Borrow wallet={wallet} portfolio={portfolio} prices={prices} onSubmit={submitted} onConnect={connect} />}
				{page === "agent" && <Agent wallet={wallet} portfolio={portfolio} onSubmit={submitted} onConnect={connect} />}
			</main>
		</div>
	);
}

function InlineNotice({ kind, text, hash, onDismiss }: { kind: "success" | "error"; text: string; hash?: string; onDismiss: () => void }) {
	return <div className={`app-notice ${kind}`} role={kind === "error" ? "alert" : "status"}>
		{kind === "success" ? <CircleCheck aria-hidden="true" /> : <CircleAlert aria-hidden="true" />}
		<p>{text}</p>
		{hash && <a href={`https://stellar.expert/explorer/testnet/tx/${hash}`} target="_blank" rel="noreferrer">View transaction <ExternalLink aria-hidden="true" /></a>}
		<button type="button" aria-label="Dismiss notification" onClick={onDismiss}><X aria-hidden="true" /></button>
	</div>;
}

function Overview({ prices, wallet, onConnect, onSubmit }: { prices: PriceState; wallet: WalletState | null; onConnect: () => Promise<void>; onSubmit: (run: () => Promise<string>, message: string) => Promise<void> }) {
	const [collateralTicker, setCollateralTicker] = useState<"XLM" | "USDC">("USDC");
	const [collateralAmount, setCollateralAmount] = useState("1000");
	const [selectedTicker, setSelectedTicker] = useState("AAPL");
	const [quantity, setQuantity] = useState("1");
	const [formError, setFormError] = useState("");
	const [submitting, setSubmitting] = useState(false);
	const market = MARKET_BY_TICKER[selectedTicker] ?? MARKETS[0];
	const collateral = COLLATERAL_ASSETS.find((asset) => asset.ticker === collateralTicker) ?? COLLATERAL_ASSETS[0];
	const marketPrice = priceFor(prices, market.pythFeedId);
	const collateralPrice = priceFor(prices, collateral.pythFeedId);
	const quote = useMemo(() => calculateMintQuote(
		[{ amount: decimalValue(collateralAmount), price: collateralPrice?.price ?? 0, haircutBps: collateral.haircutBps }],
		market,
		marketPrice?.price ?? 0,
		decimalValue(quantity),
		0.01,
	), [collateral.haircutBps, collateralAmount, collateralPrice?.price, market, marketPrice?.price, quantity]);
	const actionable = Boolean(marketPrice && collateralPrice && !isPriceStale(marketPrice) && !isPriceStale(collateralPrice));

	const submitMint = async () => {
		setFormError("");
		if (!wallet) return void onConnect();
		if (!actionable) return setFormError("A fresh Pyth price is required before a testnet mint can be submitted.");
		if (!quote.isWithinLimits || decimalValue(quantity) <= 0 || decimalValue(collateralAmount) <= 0) {
			return setFormError("Increase collateral or reduce the synthetic quantity to meet the initial margin requirement.");
		}
		setSubmitting(true);
		await onSubmit(async () => {
			await invokeAstera(wallet.address, "deposit", [
				addressScVal(wallet.address),
				addressScVal(TOKENS[collateralTicker]),
				tokenScVal(toTokenUnits(collateralAmount)),
			]);
			return invokeAstera(wallet.address, "mint", [
				addressScVal(wallet.address),
				symbolScVal(market.symbol),
				tokenScVal(toSyntheticUnits(quantity)),
			]);
		}, `Minted ${quantity} ${market.symbol} into your astera vault.`);
		setSubmitting(false);
	};

	return <>
		<section className="app-title-row">
			<div><span className="app-kicker">Synthetic credit market</span><h1>Mint exposure. Keep your capital working.</h1><p>Collateralize XLM or USDC, mint an oracle-priced RWA position, then use the position for bounded liquidity.</p></div>
			<div className="app-live-meta"><BadgeCheck aria-hidden="true" /><span>{prices.source ?? "Pyth price relay"}</span><button type="button" className="app-icon-button" aria-label="Refresh live prices" onClick={() => window.location.reload()}><RefreshCw aria-hidden="true" /></button></div>
		</section>
		<section className="app-overview-grid">
			<MintPanel market={market} collateral={collateral} collateralTicker={collateralTicker} collateralAmount={collateralAmount} quantity={quantity} prices={prices} quote={quote} actionable={actionable} onCollateralTicker={setCollateralTicker} onCollateralAmount={setCollateralAmount} onSelectedTicker={setSelectedTicker} onQuantity={setQuantity} onSubmit={() => void submitMint()} submitting={submitting} formError={formError} />
			<RiskPanel market={market} collateral={collateral} quote={quote} marketPrice={marketPrice} collateralPrice={collateralPrice} />
		</section>
		<section className="app-section-grid">
			<div className="app-surface app-market-strip"><div className="surface-heading"><div><span className="app-kicker">Live market selection</span><h2>Browse synthetic markets</h2></div><Link href="/markets">All 20 markets <ArrowUpRight aria-hidden="true" /></Link></div><div className="market-rail">{MARKETS.slice(0, 7).map((item) => <MarketRailItem key={item.ticker} market={item} price={priceFor(prices, item.pythFeedId)} />)}</div></div>
			<div className="app-surface app-flow-card"><span className="app-kicker">How it settles</span><h2>One clear, on-chain route.</h2><ol><li><span>01</span><div><strong>Supply collateral</strong><p>XLM and Circle testnet USDC enter isolated Soroban vault accounting.</p></div></li><li><span>02</span><div><strong>Mint synthetic exposure</strong><p>Pyth Core price, confidence and market-specific initial margin are checked.</p></div></li><li><span>03</span><div><strong>Borrow from the pool</strong><p>Borrow capacity uses the synthetic market’s collateral factor and health buffer.</p></div></li></ol></div>
		</section>
	</>;
}

function MintPanel({ market, collateral, collateralTicker, collateralAmount, quantity, prices, quote, actionable, onCollateralTicker, onCollateralAmount, onSelectedTicker, onQuantity, onSubmit, submitting, formError }: { market: Market; collateral: typeof COLLATERAL_ASSETS[number]; collateralTicker: "XLM" | "USDC"; collateralAmount: string; quantity: string; prices: PriceState; quote: ReturnType<typeof calculateMintQuote>; actionable: boolean; onCollateralTicker: (value: "XLM" | "USDC") => void; onCollateralAmount: (value: string) => void; onSelectedTicker: (value: string) => void; onQuantity: (value: string) => void; onSubmit: () => void; submitting: boolean; formError: string }) {
	return <div className="app-surface app-mint-panel">
		<div className="surface-heading"><div><span className="app-kicker">Mint</span><h2>Open a synthetic position</h2></div><span className={`oracle-pill ${actionable ? "ready" : "warning"}`}><i /> {actionable ? "Pyth price ready" : "Price check required"}</span></div>
		<div className="swap-field"><div className="swap-field-head"><label htmlFor="collateral-amount">Supply collateral</label><span>{collateral.name}</span></div><div className="swap-field-input"><input id="collateral-amount" value={collateralAmount} onChange={(event) => onCollateralAmount(event.target.value)} inputMode="decimal" autoComplete="off" spellCheck={false} aria-invalid={Boolean(formError)} /><select aria-label="Collateral asset" value={collateralTicker} onChange={(event) => onCollateralTicker(event.target.value as "XLM" | "USDC")}>{COLLATERAL_ASSETS.map((asset) => <option value={asset.ticker} key={asset.ticker}>{asset.ticker}</option>)}</select></div><div className="swap-field-foot"><span>{formatUsd(decimalValue(collateralAmount) * (priceFor(prices, collateral.pythFeedId)?.price ?? 0))}</span><span>{Math.round(collateral.haircutBps / 100)}% collateral factor</span></div></div>
		<div className="swap-divider"><span><ArrowDownUp aria-hidden="true" /></span></div>
		<div className="swap-field receive"><div className="swap-field-head"><label htmlFor="synthetic-amount">Mint synthetic exposure</label><div className="market-picker"><LogoMark ticker={market.ticker} size="sm" /><select aria-label="Choose market" value={market.ticker} onChange={(event) => onSelectedTicker(event.target.value)}>{MARKETS.map((item) => <option key={item.ticker} value={item.ticker}>{item.symbol} · {item.name}</option>)}</select><ChevronDown aria-hidden="true" /></div></div><div className="swap-field-input"><input id="synthetic-amount" value={quantity} onChange={(event) => onQuantity(event.target.value)} inputMode="decimal" autoComplete="off" spellCheck={false} /><span className="asset-output"><LogoMark ticker={market.ticker} size="sm" />{market.symbol}</span></div><div className="swap-field-foot"><span>{formatUsd(quote.positionValue)}</span><span>Max {formatAmount(quote.maxNotional / (priceFor(prices, market.pythFeedId)?.price || 1), 3)} {market.symbol}</span></div></div>
		<div className="mint-review"><div><span>Required initial margin</span><strong>{formatUsd(quote.requiredMargin)}</strong></div><div><span>Dynamic margin</span><strong>{(quote.dynamicMarginBps / 100).toFixed(2)}%</strong></div><div><span>Mint capacity left</span><strong>{formatUsd(Math.max(0, quote.maxNotional - quote.positionValue))}</strong></div></div>
		{formError && <p className="form-error" role="alert"><CircleAlert aria-hidden="true" />{formError}</p>}
		<button className="app-primary-action" type="button" disabled={submitting || !actionable} onClick={onSubmit} aria-busy={submitting}>{submitting ? <LoaderCircle className="spin" aria-hidden="true" /> : <Sparkles aria-hidden="true" />}{submitting ? "Submitting to Stellar" : `Deposit and mint ${market.symbol}`}</button>
		<p className="form-disclaimer">Testnet only. A new deposit and mint are signed separately in your wallet.</p>
	</div>;
}

function RiskPanel({ market, collateral, quote, marketPrice, collateralPrice }: { market: Market; collateral: typeof COLLATERAL_ASSETS[number]; quote: ReturnType<typeof calculateMintQuote>; marketPrice?: Price; collateralPrice?: Price }) {
	const confidence = marketPrice?.price ? marketPrice.confidence / marketPrice.price * 10_000 : 0;
	return <aside className="app-surface app-risk-panel"><div className="surface-heading"><div><span className="app-kicker">Risk preview</span><h2>Know the guardrails first.</h2></div><Gauge aria-hidden="true" /></div><div className="risk-health"><span>Estimated health factor</span><strong className={quote.healthFactor >= 1.35 ? "good" : quote.healthFactor >= 1.1 ? "caution" : "danger"}>{Number.isFinite(quote.healthFactor) ? `${quote.healthFactor.toFixed(2)}x` : "-"}</strong><div className="risk-meter"><i style={{ width: `${Math.min(100, Math.max(4, quote.healthFactor * 45))}%` }} /></div><p>Liquidation starts below <b>1.10x</b>.</p></div><dl className="risk-list"><div><dt>Collateral haircut</dt><dd>{(100 - collateral.haircutBps / 100).toFixed(0)}%</dd></div><div><dt>{market.symbol} borrow LTV</dt><dd>{(market.borrowLtvBps / 100).toFixed(0)}%</dd></div><div><dt>Market skew buffer</dt><dd>0.08%</dd></div><div><dt>Pyth confidence</dt><dd>{confidence ? `${(confidence / 100).toFixed(3)}%` : "Waiting"}</dd></div></dl><div className="feed-disclosure"><div><BadgeCheck aria-hidden="true" /><span>Oracle route</span></div><strong>Pyth Core via Hermes</strong><code title={market.pythFeedId}>{shortId(market.pythFeedId)}</code><small>Beta feed: {shortId(market.pythBetaFeedId)}</small>{marketPrice && <small>Price published {new Date(marketPrice.publishTime * 1000).toLocaleString()}</small>}{collateralPrice && <small>{collateral.ticker} price {formatUsd(collateralPrice.price)}</small>}</div></aside>;
}

function MarketRailItem({ market, price }: { market: Market; price?: Price }) {
	return <Link href={`/markets?asset=${market.ticker}`} className="market-rail-item"><div><LogoMark ticker={market.ticker} /><span><b>{market.symbol}</b><small>{market.category}</small></span></div><strong>{price ? formatUsd(price.price) : "--"}</strong></Link>;
}

function Markets({ prices }: { prices: PriceState }) {
	const [filter, setFilter] = useState<"All" | "Stock" | "ETF" | "RWA">("All");
	const [query, setQuery] = useState("");
	const visibleMarkets = MARKETS.filter((market) => (filter === "All" || market.category === filter) && `${market.ticker} ${market.name}`.toLowerCase().includes(query.toLowerCase()));
	return <><section className="app-title-row"><div><span className="app-kicker">Market directory</span><h1>Oracle-priced synthetic exposure.</h1><p>Every market exposes its Pyth Core and Beta feed IDs, margin profile, LTV, and live price status.</p></div><div className="app-live-meta"><BarChart3 aria-hidden="true" /><span>{MARKETS.length} configured markets</span></div></section><section className="app-surface app-market-directory"><div className="directory-toolbar"><div className="filter-tabs" role="group" aria-label="Filter markets">{(["All", "Stock", "ETF", "RWA"] as const).map((item) => <button key={item} type="button" onClick={() => setFilter(item)} aria-pressed={filter === item}>{item}</button>)}</div><label className="search-field" htmlFor="market-search"><Search aria-hidden="true" /><span className="sr-only">Search markets</span><input id="market-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search a market" autoComplete="off" /></label></div>{prices.error && <div className="data-error"><CircleAlert aria-hidden="true" /><span>Couldn&apos;t refresh Hermes prices. Market metadata remains available.</span></div>}<div className="market-table" role="table"><div className="market-table-head" role="row"><span>Market</span><span>Price</span><span>Initial margin</span><span>Borrow LTV</span><span>Pyth feeds</span></div>{visibleMarkets.map((market) => <MarketRow key={market.ticker} market={market} price={priceFor(prices, market.pythFeedId)} />)}</div>{visibleMarkets.length === 0 && <div className="empty-state"><Search aria-hidden="true" /><strong>No markets match that search.</strong><p>Try a ticker like AAPL, SPY, or GLD.</p><button type="button" onClick={() => { setQuery(""); setFilter("All"); }}>Clear filters</button></div>}</section></>;
}

function MarketRow({ market, price }: { market: Market; price?: Price }) {
	return <div className="market-table-row" role="row"><div className="market-identity"><LogoMark ticker={market.ticker} /><span><strong>{market.symbol}</strong><small>{market.name}</small></span><em>{market.category}</em></div><div><strong>{price ? formatUsd(price.price) : "--"}</strong><small className={isPriceStale(price) ? "stale" : "live"}>{isPriceStale(price) ? "Last known price" : "Live from Hermes"}</small></div><div><strong>{(market.initialMarginBps / 100).toFixed(0)}%</strong><small>+ dynamic skew</small></div><div><strong>{(market.borrowLtvBps / 100).toFixed(0)}%</strong><small>risk adjusted</small></div><div className="feed-cell"><span>Core <code title={market.pythFeedId}>{shortId(market.pythFeedId)}</code></span><span>Beta <code title={market.pythBetaFeedId}>{shortId(market.pythBetaFeedId)}</code></span></div></div>;
}

function Portfolio({ wallet, portfolio, loading, prices, onConnect, onRefresh }: { wallet: WalletState | null; portfolio: PortfolioState; loading: boolean; prices: PriceState; onConnect: () => Promise<void>; onRefresh: () => void }) {
	if (!wallet) return <section className="empty-portfolio"><div className="empty-icon"><Wallet aria-hidden="true" /></div><span className="app-kicker">Your vault</span><h1>Connect a wallet to see your positions.</h1><p>astera reads synthetic positions, collateral, debt, and health directly from its Soroban contract on Stellar Testnet.</p><button className="app-primary-action" type="button" onClick={() => void onConnect()}><Wallet aria-hidden="true" />Connect Freighter</button></section>;
	const risk = portfolio.risk;
	const positions = MARKETS.filter((market) => (portfolio.positions[market.ticker] ?? 0) > 0);
	return <><section className="app-title-row"><div><span className="app-kicker">Vault {wallet.shortAddress}</span><h1>Your collateral and synthetic exposure.</h1><p>Live contract reads are refreshed on demand. Pyth price values below are informational; contract actions use its own relay state.</p></div><button className="app-secondary-action" type="button" onClick={onRefresh} disabled={loading} aria-busy={loading}>{loading ? <LoaderCircle className="spin" aria-hidden="true" /> : <RefreshCw aria-hidden="true" />}{loading ? "Refreshing" : "Refresh vault"}</button></section>{portfolio.error && <div className="data-error"><CircleAlert aria-hidden="true" /><span>{portfolio.error}</span><button type="button" onClick={onRefresh}>Try again</button></div>}<section className="vault-stat-grid"><VaultStat label="Adjusted collateral" value={risk ? formatUsd(fromE8(risk.cash_collateral_e8)) : "--"} icon={<LockKeyhole aria-hidden="true" />} /><VaultStat label="Synthetic exposure" value={risk ? formatUsd(fromE8(risk.synthetic_value_e8)) : "--"} icon={<Sparkles aria-hidden="true" />} /><VaultStat label="Borrow capacity" value={risk ? formatUsd(fromE8(risk.available_borrow_e8)) : "--"} icon={<CircleDollarSign aria-hidden="true" />} /><VaultStat label="Health factor" value={risk ? `${(Number(risk.health_factor_bps ?? 0n) / 10_000).toFixed(2)}x` : "--"} icon={<ShieldCheck aria-hidden="true" />} /></section><section className="portfolio-grid"><div className="app-surface position-table"><div className="surface-heading"><div><span className="app-kicker">Positions</span><h2>Synthetic holdings</h2></div><span>{positions.length} active</span></div>{loading ? <SkeletonRows rows={3} /> : positions.length ? positions.map((market) => { const quantity = portfolio.positions[market.ticker]; const live = priceFor(prices, market.pythFeedId); return <div className="position-row" key={market.ticker}><div><LogoMark ticker={market.ticker} /><span><strong>{market.symbol}</strong><small>{market.name}</small></span></div><div><span>Quantity</span><strong>{formatAmount(quantity)}</strong></div><div><span>Oracle value</span><strong>{live ? formatUsd(quantity * live.price) : "--"}</strong></div></div>; }) : <EmptyVault />}</div><div className="app-surface balances-panel"><div className="surface-heading"><div><span className="app-kicker">Collateral</span><h2>Vault balances</h2></div></div>{COLLATERAL_ASSETS.map((asset) => <div className="balance-row" key={asset.ticker}><div><LogoMark ticker={asset.ticker} size="sm" /><span><strong>{asset.ticker}</strong><small>{asset.name}</small></span></div><strong>{formatAmount(portfolio.collateral[asset.ticker] ?? 0)}</strong></div>)}<div className="balance-divider" /><div className="surface-heading compact"><div><span className="app-kicker">Outstanding debt</span></div></div>{COLLATERAL_ASSETS.map((asset) => <div className="balance-row" key={`debt-${asset.ticker}`}><div><LogoMark ticker={asset.ticker} size="sm" /><span><strong>{asset.ticker}</strong><small>Borrowed</small></span></div><strong>{formatAmount(portfolio.debt[asset.ticker] ?? 0)}</strong></div>)}</div></section></>;
}

function VaultStat({ label, value, icon }: { label: string; value: string; icon: ReactNode }) { return <div className="vault-stat"><span>{icon}{label}</span><strong>{value}</strong></div>; }
function SkeletonRows({ rows }: { rows: number }) { return <div className="skeleton-list">{Array.from({ length: rows }).map((_, index) => <i key={index} />)}</div>; }
function EmptyVault() { return <div className="empty-state compact"><Coins aria-hidden="true" /><strong>No synthetic positions yet.</strong><p>Supply collateral and mint a market to start your vault.</p><Link href="/app">Open mint</Link></div>; }

function Borrow({ wallet, portfolio, prices, onSubmit, onConnect }: { wallet: WalletState | null; portfolio: PortfolioState; prices: PriceState; onSubmit: (run: () => Promise<string>, message: string) => Promise<void>; onConnect: () => Promise<void> }) {
	const [token, setToken] = useState<"XLM" | "USDC">("XLM");
	const [amount, setAmount] = useState("100");
	const [mode, setMode] = useState<"borrow" | "repay">("borrow");
	const [submitting, setSubmitting] = useState(false);
	const [formError, setFormError] = useState("");
	const asset = COLLATERAL_ASSETS.find((item) => item.ticker === token) ?? COLLATERAL_ASSETS[0];
	const tokenPrice = priceFor(prices, asset.pythFeedId)?.price ?? 0;
	const amountUsd = decimalValue(amount) * tokenPrice;
	const available = fromE8(portfolio.risk?.available_borrow_e8);
	const health = Number(portfolio.risk?.health_factor_bps ?? 0n) / 10_000;
	const submit = async () => {
		setFormError("");
		if (!wallet) return void onConnect();
		if (decimalValue(amount) <= 0) return setFormError("Enter a positive amount.");
		if (mode === "borrow" && amountUsd > available) return setFormError("This amount exceeds the available borrowing capacity shown by the contract.");
		setSubmitting(true);
		await onSubmit(() => invokeAstera(wallet.address, mode, [addressScVal(wallet.address), addressScVal(TOKENS[token]), tokenScVal(toTokenUnits(amount))]), mode === "borrow" ? `Borrowed ${amount} ${token} from the testnet pool.` : `Repaid ${amount} ${token} to your vault.`);
		setSubmitting(false);
	};
	return <><section className="app-title-row"><div><span className="app-kicker">Credit line</span><h1>Borrow only inside your risk budget.</h1><p>Available capacity is based on your synthetic positions&apos; LTV, existing debt, collateral haircuts, and a 1.10x health floor.</p></div><div className="app-live-meta"><ShieldCheck aria-hidden="true" /><span>Health {health ? `${health.toFixed(2)}x` : "not loaded"}</span></div></section><section className="borrow-layout"><div className="app-surface borrow-panel"><div className="mode-tabs" role="group" aria-label="Borrow action"><button type="button" aria-pressed={mode === "borrow"} onClick={() => setMode("borrow")}>Borrow</button><button type="button" aria-pressed={mode === "repay"} onClick={() => setMode("repay")}>Repay</button></div><div className="borrow-token-row"><span>{mode === "borrow" ? "You receive" : "You repay"}</span><div><input value={amount} onChange={(event) => setAmount(event.target.value)} inputMode="decimal" aria-label={`${mode} amount`} /><select value={token} onChange={(event) => setToken(event.target.value as "XLM" | "USDC")} aria-label="Borrow asset"><option value="XLM">XLM</option><option value="USDC">USDC</option></select></div><small>{formatUsd(amountUsd)} · Pyth Core reference</small></div><div className="borrow-summary"><div><span>Available to borrow</span><strong>{formatUsd(available)}</strong></div><div><span>Current debt</span><strong>{formatUsd(fromE8(portfolio.risk?.debt_e8))}</strong></div><div><span>Post-action health</span><strong>{health ? `${Math.max(0, health - (amountUsd / Math.max(1, fromE8(portfolio.risk?.cash_collateral_e8))) * 0.35).toFixed(2)}x` : "--"}</strong></div></div>{formError && <p className="form-error" role="alert"><CircleAlert aria-hidden="true" />{formError}</p>}<button type="button" className="app-primary-action" disabled={submitting} onClick={() => void submit()} aria-busy={submitting}>{submitting ? <LoaderCircle className="spin" aria-hidden="true" /> : <CircleDollarSign aria-hidden="true" />}{submitting ? "Confirming on Stellar" : `${mode === "borrow" ? "Borrow" : "Repay"} ${token}`}</button></div><aside className="app-surface borrow-guardrails"><span className="app-kicker">Protocol checks</span><h2>Every action runs through these gates.</h2><ul><li><CircleCheck aria-hidden="true" /><span>Fresh Pyth relay price and confidence threshold.</span></li><li><CircleCheck aria-hidden="true" /><span>Asset-specific margin plus market skew buffer.</span></li><li><CircleCheck aria-hidden="true" /><span>Synthetic collateral factor minus existing debt.</span></li><li><CircleCheck aria-hidden="true" /><span>1.10x minimum health factor after the transaction.</span></li></ul><Link href="/markets">Review market risk settings <ArrowUpRight aria-hidden="true" /></Link></aside></section></>;
}

function Agent({ wallet, portfolio, onSubmit, onConnect }: { wallet: WalletState | null; portfolio: PortfolioState; onSubmit: (run: () => Promise<string>, message: string) => Promise<void>; onConnect: () => Promise<void> }) {
	const [agentAddress, setAgentAddress] = useState("");
	const [limit, setLimit] = useState("100");
	const [expiry, setExpiry] = useState("7");
	const [risk, setRisk] = useState("1");
	const [submitting, setSubmitting] = useState(false);
	const [formError, setFormError] = useState("");
	const available = fromE8(portfolio.risk?.available_borrow_e8);
	const createSession = async () => {
		setFormError("");
		if (!wallet) return void onConnect();
		if (!/^G[A-Z2-7]{55}$/.test(agentAddress)) return setFormError("Enter the agent's Stellar G-address.");
		if (!decimalValue(limit) || decimalValue(limit) > available) return setFormError("Set a limit within your contract-reported borrowing capacity.");
		const days = Number(expiry);
		if (!Number.isInteger(days) || days < 1 || days > 30) return setFormError("Choose an expiry between 1 and 30 days.");
		setSubmitting(true);
		await onSubmit(() => invokeAstera(wallet.address, "create_agent_session", [addressScVal(wallet.address), addressScVal(agentAddress), tokenScVal(toSyntheticUnits(limit)), u32ScVal(Number(risk)), u64ScVal(BigInt(Math.floor(Date.now() / 1000) + days * 86_400))]), "Delegated credit session created on Stellar Testnet.");
		setSubmitting(false);
	};
	return <><section className="app-title-row"><div><span className="app-kicker">Delegated agent session</span><h1>Give an agent a limit, not your wallet.</h1><p>astera records a revocable credit budget on-chain. An x402 facilitator still has to verify intent and category policy before it consumes the budget.</p></div><div className="app-live-meta"><Bot aria-hidden="true" /><span>{formatUsd(available)} allocatable</span></div></section><section className="agent-layout"><div className="app-surface agent-builder"><div className="surface-heading"><div><span className="app-kicker">New session</span><h2>Constrain before delegating.</h2></div><span className="oracle-pill ready"><i /> revocable</span></div><div className="form-group"><label htmlFor="agent-address">Agent Stellar address</label><input id="agent-address" value={agentAddress} onChange={(event) => setAgentAddress(event.target.value)} placeholder="G..." autoComplete="off" spellCheck={false} aria-invalid={Boolean(formError)} /><small>The agent is only able to consume this session&apos;s approved dollar limit.</small></div><div className="form-split"><div className="form-group"><label htmlFor="agent-limit">Credit limit (USD)</label><input id="agent-limit" value={limit} onChange={(event) => setLimit(event.target.value)} inputMode="decimal" autoComplete="off" /></div><div className="form-group"><label htmlFor="agent-expiry">Expiry (days)</label><input id="agent-expiry" value={expiry} onChange={(event) => setExpiry(event.target.value)} inputMode="numeric" autoComplete="off" /></div></div><div className="form-group"><label htmlFor="agent-risk">Risk policy</label><select id="agent-risk" value={risk} onChange={(event) => setRisk(event.target.value)}><option value="1">Low · approved recurring software</option><option value="2">Medium · limited API and data purchases</option><option value="3">High · manual oversight required</option></select></div>{formError && <p className="form-error" role="alert"><CircleAlert aria-hidden="true" />{formError}</p>}<button type="button" className="app-primary-action" disabled={submitting} onClick={() => void createSession()} aria-busy={submitting}>{submitting ? <LoaderCircle className="spin" aria-hidden="true" /> : <Bot aria-hidden="true" />}{submitting ? "Creating session" : "Create delegated session"}</button></div><aside className="app-surface agent-rail"><div className="agent-flow-head"><span><Bot aria-hidden="true" /> Agent</span><span>bounded</span></div><div className="agent-route"><div><CircleDollarSign aria-hidden="true" /><span>Collateral-backed credit</span></div><i /><div><LockKeyhole aria-hidden="true" /><span>Intent and risk policy</span></div><i /><div><ArrowUpRight aria-hidden="true" /><span>x402 purchase rail</span></div></div><dl><div><dt>Limit</dt><dd>{formatUsd(decimalValue(limit))}</dd></div><div><dt>Expiry</dt><dd>{expiry || "0"} days</dd></div><div><dt>Revocation</dt><dd>Immediate</dd></div></dl><p>On-chain session state enforces active status, agent address, amount used, expiry, and the total limit. Category validation belongs at the x402 facilitator layer.</p></aside></section></>;
}
