export type MarketCategory = "Stock" | "ETF" | "RWA";

export type Market = {
	ticker: string;
	symbol: string;
	name: string;
	category: MarketCategory;
	logoSrc: string;
	pythFeedId: string;
	pythBetaFeedId: string;
	initialMarginBps: number;
	borrowLtvBps: number;
	maxConfidenceBps: number;
	debtCeilingE8: string;
};

const STOCK_DEBT_CEILING_E8 = "100000000000000";
const ETF_DEBT_CEILING_E8 = "150000000000000";

const MARKET_LOGOS: Record<string, string> = {
	AAPL: "/assets/logos/markets/aapl.svg",
	MSFT: "/assets/logos/markets/msft.svg",
	NVDA: "/assets/logos/markets/nvda.svg",
	AMZN: "/assets/logos/markets/amzn.svg",
	GOOGL: "/assets/logos/markets/googl.svg",
	META: "/assets/logos/markets/meta.svg",
	TSLA: "/assets/logos/markets/tsla.svg",
	NFLX: "/assets/logos/markets/nflx.svg",
	COIN: "/assets/logos/markets/coin.svg",
	PLTR: "/assets/logos/markets/pltr.svg",
	HOOD: "/assets/logos/markets/hood.svg",
	ABNB: "/assets/logos/markets/abnb.svg",
	RKLB: "/assets/logos/markets/rklb.svg",
	ORCL: "/assets/logos/markets/orcl.svg",
	IBM: "/assets/logos/markets/ibm.svg",
	SPY: "/assets/logos/markets/ssga.svg",
	QQQ: "/assets/logos/markets/invesco.svg",
	IWM: "/assets/logos/markets/ishares.svg",
	DIA: "/assets/logos/markets/ssga.svg",
	GLD: "/assets/logos/markets/ssga.svg",
};

function stock(
	ticker: string,
	name: string,
	pythFeedId: string,
	pythBetaFeedId: string,
	initialMarginBps = 15_000,
	borrowLtvBps = 5_500,
): Market {
	return {
		ticker,
		symbol: `s${ticker}`,
		name,
		category: "Stock",
		logoSrc: MARKET_LOGOS[ticker],
		pythFeedId,
		pythBetaFeedId,
		initialMarginBps,
		borrowLtvBps,
		maxConfidenceBps: 100,
		debtCeilingE8: STOCK_DEBT_CEILING_E8,
	};
}

function fund(
	ticker: string,
	name: string,
	pythFeedId: string,
	pythBetaFeedId: string,
	category: "ETF" | "RWA" = "ETF",
	initialMarginBps = 14_500,
	borrowLtvBps = 6_000,
): Market {
	return {
		ticker,
		symbol: `s${ticker}`,
		name,
		category,
		logoSrc: MARKET_LOGOS[ticker],
		pythFeedId,
		pythBetaFeedId,
		initialMarginBps,
		borrowLtvBps,
		maxConfidenceBps: 100,
		debtCeilingE8: ETF_DEBT_CEILING_E8,
	};
}

// Stable Core and Beta IDs are deliberately kept separately. Hermes returns
// Core prices in production; Beta remains inspectable for market validation.
export const MARKETS: Market[] = [
	stock("AAPL", "Apple", "49f6b65cb1de6b10eaf75e7c03ca029c306d0357e91b5311b175084a5ad55688", "afcc9a5bb5eefd55e12b6f0b4c8e6bccf72b785134ee232a5d175afd082e8832"),
	stock("MSFT", "Microsoft", "d0ca23c1cc005e004ccf1db5bf76aeb6a49218f43dac3d4b275e92de12ded4d1", "4e10201a9ad79892f1b4e9a468908f061f330272c7987ddc6506a254f77becd7"),
	stock("NVDA", "NVIDIA", "b1073854ed24cbc755dc527418f52b7d271f6cc967bbf8d8129112b18860a593", "16e38262485de554be6a09b0c1d4d86eb2151a7af265f867d769dee359cec32e", 16_500, 4_500),
	stock("AMZN", "Amazon", "b5d0e0fa58a1f8b81498ae670ce93c872d14434b72c364885d4fa1b257cbb07a", "095e126b86f4f416a21da0c44b997a379e8647514a1b78204ca0a6267801d00f"),
	stock("GOOGL", "Alphabet", "5a48c03e9b9cb337801073ed9d166817473697efff0d138874e0f6a33d6d5aa6", "545b468a0fc88307cf64f7cda62b190363089527f4b597887be5611b6cefe4f1"),
	stock("META", "Meta", "78a3e3b8e676a8f73c439f5d749737034b139bbbe899ba5775216fba596607fe", "057aef33dd5ca9b91bef92c6aee08bca76565934008ed3c8d55e382ed17fb883", 16_000, 5_000),
	stock("TSLA", "Tesla", "16dad506d7db8da01c87581c87ca897a012a153557d4d578c3b9c9e1bc0632f1", "7dac7cafc583cc4e1ce5c6772c444b8cd7addeecd5bedb341dfa037c770ae71e", 17_000, 4_250),
	stock("NFLX", "Netflix", "8376cfd7ca8bcdf372ced05307b24dced1f15b1afafdeff715664598f15a3dd2", "12c80cd16c123809ed8e38c4acd024ba6320db5909196d31c359aeb19787a359", 16_000, 4_750),
	stock("COIN", "Coinbase", "fee33f2a978bf32dd6b662b65ba8083c6773b494f8401194ec1870c640860245", "a29b53fbc56604ef1f2b65e89e48b0f09bb77b3fb890f4c70ee8cbd68a12a94b", 17_500, 4_000),
	stock("PLTR", "Palantir", "11a70634863ddffb71f2b11f2cff29f73f3db8f6d0b78c49f2b5f4ad36e885f0", "b08fa11a7f21bb6c7349bd9171517a770f5641b00ff968a090490c02c1112e3b", 17_000, 4_250),
	stock("HOOD", "Robinhood", "306736a4035846ba15a3496eed57225b64cc19230a50d14f3ed20fd7219b7849", "e5d36ec860d4b89397090300f7215c8472d3c27b57cbce33c6c91b7f79148f38", 17_500, 4_000),
	stock("ABNB", "Airbnb", "ccab508da0999d36e1ac429391d67b3ac5abf1900978ea1a56dab6b1b932168e", "120d9ba9f865d4aec8dc771f9e236b70b97e54f7bd4d9409b960b0b31a7df88f", 16_500, 4_500),
	stock("RKLB", "Rocket Lab", "40589e289317e4fbd997b1a267606e20a1cc7c3e4689f9e5a5992957917816c8", "2c81590907f815bbf6404961d8f472f6c6b016b667f2d79f104c13dbf33899a3", 18_000, 4_000),
	stock("ORCL", "Oracle", "e47ff732eaeb6b4163902bdee61572659ddf326511917b1423bae93fcdf3153c", "c1ae864ef7258123191a2d95c7b9cc0d0e71408ad77a5444e7a4fdc3903d13dd"),
	stock("IBM", "IBM", "cfd44471407f4da89d469242546bb56f5c626d5bef9bd8b9327783065b43c3ef", "881768fdbacd7a32ddaf4e67b20cb391380a88f795d8a373127c6cc66997f0c7"),
	fund("SPY", "SPDR S&P 500 ETF", "19e09bb805456ada3979a7d1cbb4b6d63babc3a0f8e8a9509f68afa5c4c11cd5", "cd69843b4eb5c5207dafbe82e2b08fb64107a56d2fa026cf260c6d5b8ae67a40"),
	fund("QQQ", "Invesco QQQ Trust", "9695e2b96ea7b3859da9ed25b7a46a920a776e2fdae19a7bcfdf2b219230452d", "fc564609e09195df943fdcff899ae7448d5abe93e4906db809a8ceb17ece7967"),
	fund("IWM", "iShares Russell 2000 ETF", "eff690a187797aa225723345d4612abec0bf0cec1ae62347c0e7b1905d730879", "5b026317d56ec664f2d18ae4a7526f19c29134916f1d2c3af656e63c72e8a748"),
	fund("DIA", "SPDR Dow Jones ETF", "57cff3a9a4d4c87b595a2d1bd1bac0240400a84677366d632ab838bbbe56f763", "56246cc9f1c36638a4452396119c6052700c8b84ceda82cf6a9480bb54c2dbd0"),
	fund("GLD", "SPDR Gold Shares", "e190f467043db04548200354889dfe0d9d314c08b8d4e62fabf4d5a3140fecca", "eea89835d12d9b6286f2251c839c455ec31b6537c60b1f6c559b8478f4bfe107", "RWA", 15_500, 5_500),
];

export const COLLATERAL_ASSETS = [
	{
		ticker: "XLM",
		name: "Stellar Lumens",
		haircutBps: 8_000,
		maxConfidenceBps: 250,
		pythFeedId: "b7a8eba68a997cd0210c2e1e4ee811ad2d174b3611c22d9ebf16f4cb7e9ba850",
	},
	{
		ticker: "USDC",
		name: "Circle USDC",
		haircutBps: 9_800,
		maxConfidenceBps: 50,
		pythFeedId: "eaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a",
	},
] as const;

export const MARKET_BY_TICKER = Object.fromEntries(
	MARKETS.map((market) => [market.ticker, market]),
) as Record<string, Market>;
