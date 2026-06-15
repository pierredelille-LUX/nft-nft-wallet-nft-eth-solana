# NFT Wallet Tracker

一个零依赖的静态 NFT 资产看板，用于聚合多个 Ethereum 与 Solana 地址的 NFT、原生资产余额和按 floor price 估算的 USD 价值。

## 使用

直接用浏览器打开 `index.html`，或在目录里启动一个静态服务器：

```bash
python3 -m http.server 4173
```

然后访问 `http://127.0.0.1:4173`。

## 实时数据源

- Google ID 登录：Google Identity Services，需要在 Google Cloud Console 创建 Web OAuth Client ID，并把当前访问域名加入 Authorized JavaScript origins。
- Ethereum NFT 与 ETH 余额：Alchemy NFT API / JSON-RPC，需要 Alchemy ETH API key。
- Solana NFT：Helius DAS API，需要 Helius API key。
- SOL 余额：优先走 Helius RPC；没有 Helius key 时尝试 Solana public RPC。
- ETH / SOL USD 价格：CoinGecko public API；失败时使用本地兜底价格并在“状态”视图提示。

Google Client ID、API key、地址列表、NFT 资产快照和余额快照只保存在当前浏览器的 `localStorage`，不会写入源码。

## Google ID 存储

登录后应用会解码 Google 返回的 ID token，并使用其中的 `sub` 作为稳定用户 ID。每个 Google ID 都有独立的本地 profile：

```text
nft-wallet-tracker:profile:google:<sub>
```

未登录时使用匿名 profile：

```text
nft-wallet-tracker:profile:anonymous
```

如果用户先匿名添加地址，然后第一次用 Google 登录，应用会把当前匿名地址列表、设置、NFT 资产快照和余额快照导入到该 Google ID 的 profile。再次登录同一个 Google ID 时会加载它自己的 profile，避免覆盖旧数据。

生产环境如果需要跨浏览器/跨设备同步，必须把 Google ID token 发到后端验证签名、`aud`、`iss` 和 `exp`，再用后端数据库按 Google `sub` 保存数据。当前版本是纯前端本地持久化。

## 功能

- 添加、删除 ETH 和 Solana 钱包地址。
- 使用 Google ID 切换本地 profile。
- 汇总地址列表里所有 NFT 数量、Collection 数量、原生资产余额和 NFT 估值。
- 按链、关键词和估值/集合/名称排序筛选 NFT。
- 按 Collection 和钱包维度查看聚合统计。
- 手动刷新或设置自动刷新间隔。
- 没有 API key 或没有地址时可使用演示数据查看完整界面。

## 说明

不同 NFT 数据服务商返回的 floor price 覆盖度不同。应用只会统计 API 明确返回的 floor price；缺失价格的 NFT 会显示为“待估值”，并计入未估值数量。
