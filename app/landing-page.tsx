export function LandingPage() {
	return (
		<>
		  <div className="promo">
		    <div className="container">
		      <span>astera private beta is opening for synthetic RWA credit markets</span>
		      <a href="#access">Request access</a>
		    </div>
		    <button className="promo-close" aria-label="Dismiss banner">
		      <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
		        <path d="M18 6 6 18M6 6l12 12" />
		      </svg>
		    </button>
		  </div>
		  <header className="site-header">
		    <div className="container">
		      <a className="brand" href="/">astera</a>
		      <nav className="nav-desktop">
		        <a href="#product">Product</a>
		        <a href="#architecture">Architecture</a>
		        <a href="#agent">Agent Sessions</a>
		        <a href="#risk">Risk</a>
		        <a href="#faq">FAQ</a>
		      </nav>
		      <div className="header-actions">
		        <button className="theme-toggle" aria-label="Toggle theme">
		          <svg className="icon-sun" width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
		            <circle cx={12} cy={12} r={4} />
		            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M6.3 17.7l-1.4 1.4M19.1 4.9l-1.4 1.4" />
		          </svg>
		          <svg className="icon-moon" width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
		            <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
		          </svg>
		        </button>
		        <a className="btn btn-primary btn-sm buy-now-desktop" href="#access">Launch app</a>
		        <button className="hamburger" aria-label="Open main menu" aria-expanded="false">
		          <span /><span /><span />
		        </button>
		      </div>
		    </div>
		  </header>
		  <div className="mobile-menu">
		    <div className="backdrop" />
		    <div className="panel">
		      <a href="#product">Product</a>
		      <a href="#architecture">Architecture</a>
		      <a href="#agent">Agent Sessions</a>
		      <a href="#risk">Risk</a>
		      <a href="#faq">FAQ</a>
		      <a className="btn btn-primary btn-block" href="#access">Launch app</a>
		    </div>
		  </div>
		  <main>
		    <section className="section hero-section">
		      <div className="container hero reveal">
		        <h1 className="h-display hero-title" aria-label="Unlock Liquidity Without Selling Exposure">
		          <span>Unlock Liquidity Without Selling Exposure</span>
		        </h1>
		        <p className="lead">
		          Mint synthetic real-world assets, borrow USDC against them, and
		          keep market exposure while your capital stays usable.
		        </p>
		        <a className="btn btn-primary btn-lg hero-cta" href="#access">Launch app</a>
		        <div className="hero-img swap-dashboard" aria-label="Simulated astera dashboard collateralizing USDC on Stellar to mint synthetic SpaceX exposure">
		          <div className="swap-shell">
		            <div className="swap-topbar">
		              <div>
		                <span className="dashboard-label">Collateral route</span>
		                <strong>USDC on Stellar → synthetic SpaceX exposure</strong>
		              </div>
		              <span className="status-chip">
		                <img src="/assets/logos/pyth.svg" alt="" aria-hidden="true" />
		                Pyth live
		              </span>
		            </div>
		            <div className="swap-card input-card">
		              <div className="swap-card-head">
		                <span>Collateral</span>
		                <button className="network-pill" type="button" aria-label="Stellar chain selected">
		                  <span className="logo-orb dark-logo" aria-hidden="true">
		                    <img src="/assets/logos/stellar.svg" alt="" />
		                  </span>
		                  Stellar chain
		                </button>
		              </div>
		              <div className="swap-main">
		                <div className="token-stack">
		                  <span className="logo-orb" aria-hidden="true">
		                    <img src="/assets/logos/usdc.svg" alt="" />
		                  </span>
		                  <div>
		                    <strong>10,000.00</strong>
		                    <small>USDC collateral supplied on Stellar</small>
		                  </div>
		                </div>
		                <button className="asset-pill" type="button" aria-label="USDC selected">
		                  <span className="logo-orb" aria-hidden="true">
		                    <img src="/assets/logos/usdc.svg" alt="" />
		                  </span>
		                  USDC
		                </button>
		              </div>
		            </div>
		            <div className="swap-switch" aria-hidden="true">
		              <svg viewBox="0 0 24 24">
		                <path d="M7 10h10l-4-4M17 14H7l4 4" />
		              </svg>
		            </div>
		            <div className="swap-card output-card">
		              <div className="swap-card-head">
		                <span>Receive synthetic exposure</span>
		                <button className="network-pill stock-network" type="button" aria-label="Synthetic SpaceX exposure selected">
		                  <span className="logo-orb spacex-orb small" aria-hidden="true">
		                    <img src="/assets/logos/spacex-icon.svg" alt="" />
		                  </span>
		                  SpaceX
		                </button>
		              </div>
		              <div className="swap-main">
		                <div className="token-stack">
		                  <span className="logo-orb spacex-orb large" aria-hidden="true">
		                    <img src="/assets/logos/spacex-icon.svg" alt="" />
		                  </span>
		                  <div>
		                    <strong>125.00</strong>
		                    <small>sSPACEX synthetic SpaceX exposure</small>
		                  </div>
		                </div>
		                <button className="asset-pill" type="button" aria-label="sSPACEX selected">
		                  <span className="logo-orb spacex-orb small" aria-hidden="true">
		                    <img src="/assets/logos/spacex-icon.svg" alt="" />
		                  </span>
		                  sSPACEX
		                </button>
		              </div>
		            </div>
		            <div className="collateral-strip" aria-label="Collateral and mint summary">
		              <div>
		                <span>Collateral</span>
		                <strong>10,000 USDC</strong>
		              </div>
		              <div>
		                <span>Chain</span>
		                <strong>Stellar</strong>
		              </div>
		              <div>
		                <span>Mint</span>
		                <strong>sSPACEX</strong>
		              </div>
		              <div>
		                <span>Oracle</span>
		                <strong>Pyth</strong>
		              </div>
		            </div>
		            <div className="quote-row">
		              <div>
		                <span>Collateral ratio</span>
		                <strong>150%</strong>
		              </div>
		              <div>
		                <span>Health factor</span>
		                <strong>1.82</strong>
		              </div>
		              <div>
		                <span>Borrow power</span>
		                <strong>$4,000</strong>
		              </div>
		            </div>
		            <div className="route-line">
		              <span>USDC</span>
		              <i />
		              <span>Stellar</span>
		              <i />
		              <span>Soroban vault</span>
		              <i />
		              <span>sSPACEX</span>
		            </div>
		            <button className="btn btn-primary btn-lg dashboard-action" type="button">
		              Collateralize USDC
		            </button>
		          </div>
		        </div>
		      </div>
		    </section>
		    <section className="section" id="product">
		      <div className="container">
		        <div className="feature-cards">
		          <div className="card reveal">
		            <div className="product-visual mint-visual" aria-label="Synthetic minting interface for USDC collateral and sSPACEX exposure">
		              <div className="visual-top">
		                <span>Mint synthetic exposure</span>
		                <strong>150% collateral</strong>
		              </div>
		              <div className="mini-swap-card">
		                <span>Deposit</span>
		                <div>
		                  <img src="/assets/logos/usdc.svg" alt="" />
		                  <strong>10,000.00</strong>
		                  <em>USDC</em>
		                </div>
		              </div>
		              <div className="mini-swap-card receive">
		                <span>Mint</span>
		                <div>
		                  <img src="/assets/logos/spacex-icon.svg" alt="" />
		                  <strong>125.00</strong>
		                  <em>sSPACEX</em>
		                </div>
		              </div>
		              <div className="visual-route">
		                <span>USDC</span><i /><span>Stellar</span><i /><span>sSPACEX</span>
		              </div>
		            </div>
		            <div>
		              <span className="eyebrow-text">Synthetic Engine</span>
		              <h3 style={{marginTop: '.6rem'}}>
		                Mint synthetic exposure to stocks, ETFs, commodities, and
		                indices from USDC collateral
		              </h3>
		              <p className="muted" style={{marginTop: '.75rem'}}>
		                Users create synthetic exposure to SpaceX, ETFs, commodities, and indices
		                assets while oracle pricing keeps collateral ratios visible.
		              </p>
		            </div>
		          </div>
		          <div className="card reveal">
		            <div className="product-visual agent-console" aria-label="Delegated AI agent session with intent, credit limit, x402 rail, and expiry">
		              <div className="visual-top">
		                <span>Delegated agent session</span>
		                <strong>Revocable</strong>
		              </div>
		              <div className="intent-row">Buy approved inference credits under $480</div>
		              <div className="limit-grid">
		                <div><span>Credit limit</span><strong>$500</strong></div>
		                <div><span>Risk</span><strong>Low</strong></div>
		              </div>
		              <div className="spend-meter"><span /></div>
		              <div className="visual-route">
		                <span>Vault</span><i /><span>x402</span><i /><span>API</span>
		              </div>
		            </div>
		            <div>
		              <span className="eyebrow-text">Agent Credit</span>
		              <h3 style={{marginTop: '.6rem'}}>
		                Set an intent and credit limit so AI agents can make x402
		                purchases on your behalf
		              </h3>
		              <p className="muted" style={{marginTop: '.75rem'}}>
		                Delegated sessions are bounded by max spend, category rules,
		                duration, risk level, and revocation.
		              </p>
		            </div>
		          </div>
		        </div>
		      </div>
		    </section>
		    <section className="section">
		      <div className="container">
		        <div className="center reveal" style={{marginBottom: '3.5rem'}}>
		          <span className="eyebrow">Flow</span>
		          <h2 className="h2" style={{marginTop: '1rem'}}>
		            One Vault,<br />Multiple Capital Uses
		          </h2>
		          <p className="lead" style={{marginTop: '1rem'}}>
		            A single collateral position can preserve exposure, unlock stablecoin
		            liquidity, and fund bounded agent sessions.
		          </p>
		        </div>
		        <div className="capital-steps reveal">
		          <div>
		            <img src="/assets/logos/usdc.svg" alt="" />
		            <strong>Deposit USDC</strong>
		            <span>Supply collateral on Stellar.</span>
		          </div>
		          <div>
		            <img src="/assets/logos/spacex-icon.svg" alt="" />
		            <strong>Mint exposure</strong>
		            <span>Create synthetic SpaceX exposure from the vault.</span>
		          </div>
		          <div>
		            <img src="/assets/logos/x402.svg" alt="" />
		            <strong>Delegate spend</strong>
		            <span>Let agents pay through bounded x402 sessions.</span>
		          </div>
		        </div>
		      </div>
		    </section>
		    <section className="section" id="architecture">
		      <div className="container">
		        <div className="feature-row reveal">
		          <div className="product-visual architecture-visual large-visual" aria-label="astera protocol architecture with synthetic engine, oracle layer, credit engine, payment layer, and Soroban smart contracts">
		            <div className="visual-top">
		              <span>Protocol route</span>
		              <strong>Soroban live</strong>
		            </div>
		            <div className="architecture-hub">
		              <div className="module-card">
		                <img src="/assets/logos/spacex-icon.svg" alt="" />
		                <span>Synthetic Engine</span>
		                <small>mint · burn · ratios</small>
		              </div>
		              <div className="module-card">
		                <img src="/assets/logos/pyth.svg" alt="" />
		                <span>Oracle Layer</span>
		                <small>Pyth price feeds</small>
		              </div>
		              <div className="soroban-core">
		                <img src="/assets/logos/stellar.svg" alt="" />
		                <strong>Soroban</strong>
		                <small>smart contracts</small>
		              </div>
		              <div className="module-card">
		                <img src="/assets/logos/usdc.svg" alt="" />
		                <span>Credit Engine</span>
		                <small>LTV · health · limits</small>
		              </div>
		              <div className="module-card">
		                <span className="x402-mark">x402</span>
		                <span>Payment Layer</span>
		                <small>agent spend rails</small>
		              </div>
		            </div>
		            <div className="visual-route architecture-route">
		              <span>USDC vault</span><i /><span>Pyth</span><i /><span>sSPACEX credit</span><i /><span>x402</span>
		            </div>
		          </div>
		          <div>
		            <span className="eyebrow-text">Protocol Architecture</span>
		            <h2 className="h2" style={{margin: '.75rem 0 1rem'}}>
		              Built on Soroban with oracle-priced credit controls
		            </h2>
		            <p className="muted">
		              The synthetic engine, Pyth oracle layer, credit engine, payment
		              layer, and delegated agent sessions all connect through Soroban
		              smart contracts.
		            </p>
		          </div>
		        </div>
		      </div>
		    </section>
		    <section className="section" id="agent">
		      <div className="container">
		        <div className="feature-row reverse reveal">
		          <div className="product-visual agent-console large-visual" aria-label="AI agent spending session with x402 and collateral-backed credit limit">
		            <div className="visual-top">
		              <span>Agent delegated session</span>
		              <strong>Active</strong>
		            </div>
		            <div className="intent-row">Intent: buy inference, storage, and data under $500</div>
		            <div className="agent-route-panel">
		              <div>
		                <img src="/assets/logos/usdc.svg" alt="" />
		                <span>Collateral vault</span>
		                <strong>$10,000</strong>
		              </div>
		              <i />
		              <div>
		                <span className="x402-mark">x402</span>
		                <span>Agent pay rail</span>
		                <strong>$312 used</strong>
		              </div>
		            </div>
		            <div className="limit-grid">
		              <div><span>Limit</span><strong>$500</strong></div>
		              <div><span>Expiry</span><strong>7 days</strong></div>
		              <div><span>Risk</span><strong>Low</strong></div>
		            </div>
		            <div className="spend-meter"><span /></div>
		          </div>
		          <div>
		            <span className="eyebrow-text">Delegated Sessions</span>
		            <h2 className="h2" style={{margin: '.75rem 0 1rem'}}>
		              Give the agent a credit limit, not your wallet
		            </h2>
		            <p className="muted">
		              The user fills intent, acceptable risk, max spend, categories,
		              and expiry. The agent can then make approved x402 purchases from
		              collateral-backed credit.
		            </p>
		          </div>
		        </div>
		      </div>
		    </section>
		    <section className="section" id="risk">
		      <div className="container">
		        <div className="feature-cards">
		          <div className="card reveal">
		            <div className="product-visual risk-visual" aria-label="Risk monitor for health factor, loan-to-value, oracle freshness, and liquidation thresholds">
		              <div className="visual-top">
		                <span>Risk monitor</span>
		                <strong>Healthy</strong>
		              </div>
		              <div className="limit-grid">
		                <div><span>Health factor</span><strong>1.82</strong></div>
		                <div><span>LTV</span><strong>61%</strong></div>
		              </div>
		              <div className="oracle-strip">
		                <img src="/assets/logos/pyth.svg" alt="" />
		                <span>Pyth oracle update</span>
		                <strong>fresh</strong>
		              </div>
		              <svg className="risk-chart" viewBox="0 0 320 92" aria-hidden="true">
		                <path d="M8 74 62 52 116 61 174 28 230 40 312 12" />
		                <path className="risk-fill" d="M8 74 62 52 116 61 174 28 230 40 312 12 312 92 8 92Z" />
		              </svg>
		              <div className="spend-meter"><span /></div>
		            </div>
		            <div>
		              <span className="eyebrow-text">Risk Management</span>
		              <h3 style={{marginTop: '.6rem'}}>
		                Health factor, LTV, oracle freshness, and liquidations are
		                visible by design
		              </h3>
		              <p className="muted" style={{marginTop: '.75rem'}}>
		                Credit is useful because it is controlled. Borrowing power
		                updates as market prices and collateral values move.
		              </p>
		            </div>
		          </div>
		          <div className="card reveal">
		            <div className="product-visual capital-visual" aria-label="Synthetic RWA exposure becoming collateral-backed USDC liquidity">
		              <div className="visual-top">
		                <span>Capital route</span>
		                <strong>Collateral-backed credit</strong>
		              </div>
		              <div className="capital-flow">
		                <div>
		                  <img src="/assets/logos/spacex-icon.svg" alt="" />
		                  <strong>sSPACEX</strong>
		                  <span>exposure</span>
		                </div>
		                <i />
		                <div>
		                  <img src="/assets/logos/usdc.svg" alt="" />
		                  <strong>USDC</strong>
		                  <span>liquidity</span>
		                </div>
		              </div>
		              <div className="collateral-ticket">
		                <span>Collateral vault</span>
		                <strong>sSPACEX position</strong>
		                <em>150% collateral ratio</em>
		              </div>
		              <div className="visual-route">
		                <span>Hold exposure</span><i /><span>Borrow USDC</span>
		              </div>
		            </div>
		            <div>
		              <span className="eyebrow-text">Capital Efficiency</span>
		              <h3 style={{marginTop: '.6rem'}}>
		                Synthetic assets become productive collateral instead of idle
		                exposure
		              </h3>
		              <p className="muted" style={{marginTop: '.75rem'}}>
		                Users do not have to choose between holding exposure and
		                accessing liquidity. astera is designed to enable both.
		              </p>
		            </div>
		          </div>
		        </div>
		      </div>
		    </section>
		    <section className="section" id="faq">
		      <div className="container">
		        <div className="faq-layout">
		          <div className="reveal">
		            <span className="eyebrow">FAQ</span>
		            <h2 className="h2" style={{margin: '1rem 0 .75rem'}}>
		              What builders and investors ask first
		            </h2>
		            <p className="muted">
		              The short version of astera's credit and agent-spending model.
		            </p>
		          </div>
		          <div className="faq reveal">
		            <div className="faq-item">
		              <button className="faq-q" aria-expanded="false">
		                What is astera?<svg className="chev" width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="m6 9 6 6 6-6" /></svg>
		              </button>
		              <div className="faq-a">
		                <div>
		                  <p>
		                    astera is a decentralized credit protocol for synthetic
		                    real-world assets on Stellar and Soroban.
		                  </p>
		                </div>
		              </div>
		            </div>
		            <div className="faq-item">
		              <button className="faq-q" aria-expanded="false">
		                How do users borrow?<svg className="chev" width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="m6 9 6 6 6-6" /></svg>
		              </button>
		              <div className="faq-a">
		                <div>
		                  <p>
		                    Users mint synthetic assets, deposit them as collateral,
		                    and borrow USDC based on oracle-priced loan-to-value rules.
		                  </p>
		                </div>
		              </div>
		            </div>
		            <div className="faq-item">
		              <button className="faq-q" aria-expanded="false">
		                What are agent delegated sessions?<svg className="chev" width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="m6 9 6 6 6-6" /></svg>
		              </button>
		              <div className="faq-a">
		                <div>
		                  <p>
		                    They are bounded sessions where an AI agent receives intent,
		                    risk limits, expiry, and a credit limit for x402 purchases.
		                  </p>
		                </div>
		              </div>
		            </div>
		            <div className="faq-item">
		              <button className="faq-q" aria-expanded="false">
		                Why Stellar?<svg className="chev" width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="m6 9 6 6 6-6" /></svg>
		              </button>
		              <div className="faq-a">
		                <div>
		                  <p>
		                    Stellar gives astera fast settlement, low fees, USDC
		                    liquidity, and Soroban smart contracts for programmable
		                    finance.
		                  </p>
		                </div>
		              </div>
		            </div>
		            <div className="faq-item">
		              <button className="faq-q" aria-expanded="false">
		                What manages protocol risk?<svg className="chev" width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="m6 9 6 6 6-6" /></svg>
		              </button>
		              <div className="faq-a">
		                <div>
		                  <p>
		                    Oracle pricing, collateral ratios, LTV limits, health
		                    factors, and liquidation engines protect credit markets.
		                  </p>
		                </div>
		              </div>
		            </div>
		          </div>
		        </div>
		      </div>
		    </section>
		    <section className="section">
		      <div className="container">
		        <div className="center reveal protocol-heading">
		          <span className="eyebrow">Research</span>
		          <h2 className="h2" style={{marginTop: '1rem'}}>Protocol Notes</h2>
		          <p className="lead" style={{marginTop: '1rem'}}>
		            Key areas behind astera's synthetic credit layer.
		          </p>
		        </div>
		        <div className="protocol-carousel reveal" aria-label="Protocol notes carousel">
		          <button className="carousel-arrow carousel-prev" type="button" aria-label="Previous protocol note">
		            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
		          </button>
		          <div className="protocol-track">
		            <a className="blog-card protocol-card protocol-slide is-active" href="#architecture">
		              <div className="protocol-visual route-visual protocol-screen" aria-hidden="true">
		                <div className="protocol-topline">
		                  <span>Collateral route</span>
		                  <strong>healthy</strong>
		                </div>
		                <div className="protocol-swap-mini">
		                  <div className="mini-leg">
		                    <span>Supply</span>
		                    <div>
		                      <img src="/assets/logos/usdc.svg" alt="" />
		                      <strong>10,000</strong>
		                      <em>USDC</em>
		                    </div>
		                  </div>
		                  <div className="mini-switch">
		                    <img src="/assets/logos/stellar.svg" alt="" />
		                  </div>
		                  <div className="mini-leg receive">
		                    <span>Mint</span>
		                    <div>
		                      <img src="/assets/logos/spacex-icon.svg" alt="" />
		                      <strong>125.00</strong>
		                      <em>sSPACEX</em>
		                    </div>
		                  </div>
		                </div>
		                <div className="protocol-metrics">
		                  <div><span>Vault</span><strong>Soroban</strong></div>
		                  <div><span>LTV</span><strong>61%</strong></div>
		                  <div><span>HF</span><strong>1.82</strong></div>
		                </div>
		                <div className="protocol-route-line">
		                  <span>USDC</span><i /><span>Stellar</span><i /><span>sSPACEX</span>
		                </div>
		              </div>
		              <time>Architecture</time>
		              <h3>Soroban Credit Markets</h3>
		            </a>
		            <a className="blog-card protocol-card protocol-slide" href="#risk">
		              <div className="protocol-visual oracle-visual protocol-screen" aria-hidden="true">
		                <div className="protocol-topline">
		                  <span><img src="/assets/logos/pyth.svg" alt="" /> Pyth price feed</span>
		                  <strong>live</strong>
		                </div>
		                <div className="oracle-price-row">
		                  <div>
		                    <span>SPACEX</span>
		                    <strong>Oracle feed</strong>
		                  </div>
		                  <div>
		                    <span>Update</span>
		                    <strong>0.4s</strong>
		                  </div>
		                </div>
		                <svg viewBox="0 0 360 150" className="oracle-chart">
		                  <path className="chart-fill" d="M20 122 90 88 150 102 215 42 282 72 340 26 340 150 20 150Z" />
		                  <path d="M20 122 90 88 150 102 215 42 282 72 340 26" />
		                  <circle cx={215} cy={42} r={6} />
		                </svg>
		                <div className="protocol-metrics">
		                  <div><span>Asset</span><strong>sSPACEX</strong></div>
		                  <div><span>Credit</span><strong>Bounded</strong></div>
		                  <div><span>Oracle</span><strong>Pyth</strong></div>
		                </div>
		              </div>
		              <time>Risk</time>
		              <h3>Oracle-Priced Borrowing</h3>
		            </a>
		            <a className="blog-card protocol-card protocol-slide" href="#agent">
		              <div className="protocol-visual agent-visual protocol-screen" aria-hidden="true">
		                <div className="protocol-topline">
		                  <span><img src="/assets/logos/x402.svg" alt="" /> x402 agent pay</span>
		                  <strong>revocable</strong>
		                </div>
		                <div className="http-flow">
		                  <div>
		                    <span>HTTP</span>
		                    <strong>402</strong>
		                    <em>Payment Required</em>
		                  </div>
		                  <i />
		                  <div>
		                    <span>Pay</span>
		                    <strong>$0.18</strong>
		                    <em>USDC</em>
		                  </div>
		                  <i />
		                  <div>
		                    <span>Access</span>
		                    <strong>API</strong>
		                    <em>granted</em>
		                  </div>
		                </div>
		                <div className="intent-mini">Intent: approved compute credits under $480</div>
		                <div className="protocol-metrics">
		                  <div><span>Limit</span><strong>$500</strong></div>
		                  <div><span>Used</span><strong>$312</strong></div>
		                  <div><span>Expiry</span><strong>7d</strong></div>
		                </div>
		                <div className="mini-progress"><span /></div>
		              </div>
		              <time>x402</time>
		              <h3>Intent-Based Agent Spend</h3>
		            </a>
		          </div>
		          <button className="carousel-arrow carousel-next" type="button" aria-label="Next protocol note">
		            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
		          </button>
		          <div className="carousel-dots" aria-label="Protocol note slides">
		            <button type="button" className="is-active" aria-label="Show architecture note" />
		            <button type="button" aria-label="Show risk note" />
		            <button type="button" aria-label="Show x402 note" />
		          </div>
		        </div>
		      </div>
		    </section>
		    <section className="section" id="access">
		      <div className="container">
		        <div className="cta-band reveal">
		          <div className="cta-inner">
		            <div>
		              <h2>Unlock liquidity without selling your investments.</h2>
		              <p className="muted" style={{marginBottom: '1.5rem'}}>
		                Mint synthetic RWAs, borrow USDC, and delegate controlled
		                agent payments through x402.
		              </p>
		              <a className="btn btn-primary btn-lg" href="mailto:hello@astera.finance">Request access</a>
		            </div>
		            <div>
		              <h3 style={{marginBottom: '.75rem'}}>Credit for synthetic capital</h3>
		              <p className="muted">
		                astera turns synthetic exposure into collateral-backed credit,
		                and credit into programmable spending power.
		              </p>
		            </div>
		          </div>
		        </div>
		      </div>
		    </section>
		  </main>
		  <footer className="site-footer">
		    <div className="container">
		      <div className="footer-top">
		        <div>
		          <div className="brand">astera</div>
		          <p>
		            The credit layer for synthetic real-world assets on Stellar.
		          </p>
		          <div className="footer-route" aria-hidden="true">
		            <div>
		              <span>Live collateral route</span>
		              <strong>USDC → synthetic equities</strong>
		            </div>
		            <div className="footer-route-icons">
		              <img src="/assets/logos/usdc.svg" alt="" />
		              <img src="/assets/logos/stellar.svg" alt="" />
		              <img src="/assets/logos/apple.svg" alt="" />
		              <img src="/assets/logos/spacex-icon.svg" alt="" />
		              <span>sETF</span>
		            </div>
		          </div>
		        </div>
		        <div className="footer-col">
		          <h3>Product</h3>
		          <a href="#product">Synthetic Assets</a>
		          <a href="#agent">Agent Sessions</a>
		        </div>
		        <div className="footer-col">
		          <h3>Protocol</h3>
		          <a href="#architecture">Architecture</a>
		          <a href="#risk">Risk Management</a>
		        </div>
		      </div>
		      <div className="footer-bottom">
		        <span>© 2026. All rights reserved. astera</span>
		        <div className="socials">
		          <a href="#" aria-label="X"><svg width={18} height={18} viewBox="0 0 24 24" fill="currentColor"><path d="M18.9 2H22l-7.6 8.7L23 22h-6.8l-5.3-6.9L4.8 22H1.7l8.1-9.3L1 2h7l4.8 6.3L18.9 2Zm-1.2 18h1.9L7.4 4H5.4l12.3 16Z" /></svg></a>
		          <a href="#" aria-label="GitHub"><svg width={18} height={18} viewBox="0 0 24 24" fill="currentColor"><path d="M12 .5A12 12 0 0 0 8.2 23.9c.6.1.8-.3.8-.6v-2.1c-3.3.7-4-1.4-4-1.4-.5-1.3-1.3-1.7-1.3-1.7-1.1-.8.1-.8.1-.8 1.2.1 1.9 1.3 1.9 1.3 1.1 1.9 2.9 1.3 3.6 1 .1-.8.4-1.3.8-1.6-2.6-.3-5.4-1.3-5.4-5.9 0-1.3.5-2.4 1.3-3.2-.1-.3-.6-1.6.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0C17.8 4.6 18.8 5 18.8 5c.7 1.6.2 2.9.1 3.2.8.9 1.3 1.9 1.3 3.2 0 4.6-2.8 5.6-5.4 5.9.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .5Z" /></svg></a>
		        </div>
		      </div>
		    </div>
		    <div className="footer-wordmark" aria-hidden="true">astera</div>
		  </footer>
		</>
	);
}
