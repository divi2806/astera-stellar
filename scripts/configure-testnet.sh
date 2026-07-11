#!/usr/bin/env bash

# Configure the astera testnet contract from a local Stellar CLI identity.
# The identity is expected to be a funded testnet account, never a mainnet key.
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CONTRACT_ID="${ASTERA_TESTNET_CONTRACT_ID:-CC23XANUQKUXAU3ADPA3WMMRYHJTV6JPACSUY3JLP75MRATPFU5T3O6V}"
SOURCE_ACCOUNT="${STELLAR_TESTNET_IDENTITY:-astera-testnet-admin}"
XLM_SAC="CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC"
USDC_SAC="CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA"

invoke() {
  stellar contract invoke \
    --id "$CONTRACT_ID" \
    --source-account "$SOURCE_ACCOUNT" \
    --network testnet \
    -- "$@"
}

echo "Configuring collateral assets on $CONTRACT_ID"
invoke set_collateral --token "$XLM_SAC" --symbol XLM --haircut_bps 8000 --max_confidence_bps 250 >/dev/null
invoke set_collateral --token "$USDC_SAC" --symbol USDC --haircut_bps 9800 --max_confidence_bps 50 >/dev/null

echo "Registering synthetic RWA markets"
while IFS='|' read -r asset margin ltv ceiling; do
  [[ -z "$asset" ]] && continue
  invoke set_market \
    --asset "s${asset}" \
    --initial_margin_bps "$margin" \
    --borrow_ltv_bps "$ltv" \
    --max_confidence_bps 100 \
    --debt_ceiling_e8 "$ceiling" >/dev/null
done <<'MARKETS'
AAPL|15000|5500|100000000000000
MSFT|15000|5500|100000000000000
NVDA|16500|4500|100000000000000
AMZN|15000|5500|100000000000000
GOOGL|15000|5500|100000000000000
META|16000|5000|100000000000000
TSLA|17000|4250|100000000000000
NFLX|16000|4750|100000000000000
COIN|17500|4000|100000000000000
PLTR|17000|4250|100000000000000
HOOD|17500|4000|100000000000000
ABNB|16500|4500|100000000000000
RKLB|18000|4000|100000000000000
ORCL|15000|5500|100000000000000
IBM|15000|5500|100000000000000
SPY|14500|6000|150000000000000
QQQ|14500|6000|150000000000000
IWM|14500|6000|150000000000000
DIA|14500|6000|150000000000000
GLD|15500|5500|150000000000000
MARKETS

echo "Fetching Pyth Core prices from Hermes and updating the relay state"
node <<'NODE' | while IFS='|' read -r kind target price confidence published; do
const feeds = [
  ["collateral", "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC", "b7a8eba68a997cd0210c2e1e4ee811ad2d174b3611c22d9ebf16f4cb7e9ba850"],
  ["collateral", "CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA", "eaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a"],
  ["market", "sAAPL", "49f6b65cb1de6b10eaf75e7c03ca029c306d0357e91b5311b175084a5ad55688"],
  ["market", "sMSFT", "d0ca23c1cc005e004ccf1db5bf76aeb6a49218f43dac3d4b275e92de12ded4d1"],
  ["market", "sNVDA", "b1073854ed24cbc755dc527418f52b7d271f6cc967bbf8d8129112b18860a593"],
  ["market", "sAMZN", "b5d0e0fa58a1f8b81498ae670ce93c872d14434b72c364885d4fa1b257cbb07a"],
  ["market", "sGOOGL", "5a48c03e9b9cb337801073ed9d166817473697efff0d138874e0f6a33d6d5aa6"],
  ["market", "sMETA", "78a3e3b8e676a8f73c439f5d749737034b139bbbe899ba5775216fba596607fe"],
  ["market", "sTSLA", "16dad506d7db8da01c87581c87ca897a012a153557d4d578c3b9c9e1bc0632f1"],
  ["market", "sNFLX", "8376cfd7ca8bcdf372ced05307b24dced1f15b1afafdeff715664598f15a3dd2"],
  ["market", "sCOIN", "fee33f2a978bf32dd6b662b65ba8083c6773b494f8401194ec1870c640860245"],
  ["market", "sPLTR", "11a70634863ddffb71f2b11f2cff29f73f3db8f6d0b78c49f2b5f4ad36e885f0"],
  ["market", "sHOOD", "306736a4035846ba15a3496eed57225b64cc19230a50d14f3ed20fd7219b7849"],
  ["market", "sABNB", "ccab508da0999d36e1ac429391d67b3ac5abf1900978ea1a56dab6b1b932168e"],
  ["market", "sRKLB", "40589e289317e4fbd997b1a267606e20a1cc7c3e4689f9e5a5992957917816c8"],
  ["market", "sORCL", "e47ff732eaeb6b4163902bdee61572659ddf326511917b1423bae93fcdf3153c"],
  ["market", "sIBM", "cfd44471407f4da89d469242546bb56f5c626d5bef9bd8b9327783065b43c3ef"],
  ["market", "sSPY", "19e09bb805456ada3979a7d1cbb4b6d63babc3a0f8e8a9509f68afa5c4c11cd5"],
  ["market", "sQQQ", "9695e2b96ea7b3859da9ed25b7a46a920a776e2fdae19a7bcfdf2b219230452d"],
  ["market", "sIWM", "eff690a187797aa225723345d4612abec0bf0cec1ae62347c0e7b1905d730879"],
  ["market", "sDIA", "57cff3a9a4d4c87b595a2d1bd1bac0240400a84677366d632ab838bbbe56f763"],
  ["market", "sGLD", "e190f467043db04548200354889dfe0d9d314c08b8d4e62fabf4d5a3140fecca"],
];
const query = new URLSearchParams();
for (const [, , id] of feeds) query.append("ids[]", id);
query.set("parsed", "true");
const response = await fetch(`https://hermes.pyth.network/v2/updates/price/latest?${query}`);
if (!response.ok) throw new Error(`Hermes returned ${response.status}`);
const payload = await response.json();
const values = new Map(payload.parsed.map((entry) => [entry.id, entry.price]));
function e8(value, expo) {
  const raw = BigInt(value);
  const scale = expo + 8;
  return scale >= 0 ? raw * (10n ** BigInt(scale)) : raw / (10n ** BigInt(-scale));
}
for (const [kind, target, id] of feeds) {
  const price = values.get(id);
  if (!price) throw new Error(`Missing Hermes feed ${id}`);
  console.log([kind, target, e8(price.price, price.expo), e8(price.conf, price.expo), price.publish_time].join("|"));
}
NODE
  if [[ "$kind" == "collateral" ]]; then
    current=0
    if current_payload="$(stellar contract invoke --id "$CONTRACT_ID" --source-account "$SOURCE_ACCOUNT" --network testnet -- collateral_price --token "$target" 2>/dev/null)"; then
      current="$(printf '%s' "$current_payload" | sed -n 's/.*"published_at":\([0-9][0-9]*\).*/\1/p')"
      current="${current:-0}"
    fi
    if (( published > current )); then
      invoke update_collateral_price --token "$target" --price_e8 "$price" --confidence_e8 "$confidence" --published_at "$published" >/dev/null
    else
      echo "Skipping unchanged collateral price for $target"
    fi
  else
    current=0
    if current_payload="$(stellar contract invoke --id "$CONTRACT_ID" --source-account "$SOURCE_ACCOUNT" --network testnet -- market_price --asset "$target" 2>/dev/null)"; then
      current="$(printf '%s' "$current_payload" | sed -n 's/.*"published_at":\([0-9][0-9]*\).*/\1/p')"
      current="${current:-0}"
    fi
    if (( published > current )); then
      invoke update_market_price --asset "$target" --price_e8 "$price" --confidence_e8 "$confidence" --published_at "$published" >/dev/null
    else
      echo "Skipping unchanged market price for $target"
    fi
  fi
done

if [[ "${SEED_XLM_LIQUIDITY:-0}" == "1" ]]; then
  ADMIN_ADDRESS="$(stellar keys public-key "$SOURCE_ACCOUNT")"
  echo "Seeding 2,000 XLM testnet liquidity"
  invoke supply_liquidity --provider "$ADMIN_ADDRESS" --token "$XLM_SAC" --amount 20000000000 >/dev/null
else
  echo "Skipping liquidity seed. Set SEED_XLM_LIQUIDITY=1 to add 2,000 XLM to the testnet pool."
fi

echo "Testnet configuration complete."
