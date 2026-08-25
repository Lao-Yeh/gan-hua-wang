# 「誰是幹話王」部署說明

本專案是 React + Express + tRPC + Drizzle 的全端多人網站，正式版支援 3–9 位玩家以房間代碼跨裝置連線，不包含單人測試模式。前端程式可以放在 GitHub 管理，但跨裝置房間、角色權限與遊戲狀態需要伺服器和 MySQL/TiDB 資料庫，因此不能只部署到 GitHub Pages；GitHub Pages 是靜態檔案服務，無法執行本專案的 Express API。

## 本機檢查

```bash
pnpm install
pnpm check
pnpm test
pnpm build
```

## 推送到 GitHub

```bash
git init
git add .
git commit -m "Build Who Is The Bullshitter multiplayer card game"
git branch -M main
git remote add origin https://github.com/<你的帳號>/<你的儲存庫>.git
git push -u origin main
```

請不要提交 `.env` 或任何真正的憑證。部署服務上需要設定 `DATABASE_URL`、`JWT_SECRET`，以及專案模板所需的 `VITE_APP_ID`、`OAUTH_SERVER_URL`、`VITE_OAUTH_PORTAL_URL` 與 Forge 設定；本遊戲流程不要求玩家登入，但模板仍保留管理用 OAuth 基礎結構。若僅使用 GitHub 作為程式碼儲存庫，推送完成即可；若要讓朋友實際連線，還必須把同一個儲存庫連到可執行 Node.js 與 MySQL/TiDB 的主機。

## 建議部署方式

建立 GitHub 儲存庫後，將整個專案連接到能執行 Node.js 的服務。Build command 使用 `pnpm install --frozen-lockfile && pnpm build`，Start command 使用 `pnpm start`，Node.js 版本使用 22 以上。Production 服務需要提供 `DATABASE_URL` 與 `JWT_SECRET`，並先讓資料庫套用 `drizzle/` 下的 migration；服務必須將 HTTP server 的 `$PORT` 傳給應用程式，不要在平台上固定自訂 port。

若只需要和朋友使用，最快的做法是使用 Manus 內建的預覽與發佈流程；GitHub 可以作為程式碼備份與版本管理。若選擇第三方主機，請確認它支援長請求、Node.js server 與 MySQL/TiDB 連線，否則房間同步會無法工作。

## 目前同步策略

第一版使用伺服器保存房間狀態，前端每約 1.2 秒輪詢一次，並以 7 秒心跳更新連線狀態。這讓不同手機不需要額外安裝 App 就能加入同一房間。玩家的重連憑證存於裝置的 localStorage，重新整理後會嘗試恢復原本席位；憑證失效時應重新輸入房間代碼與暱稱。

## 遊戲資料安全邊界

每個玩家建立或加入房間後會取得簽名重連憑證。讀取房間狀態、查看角色、切換準備、開始遊戲、猜測與推進回合都必須以伺服器驗證該憑證。答案只在老實人的倒數期間由伺服器回傳給老實人，倒數結束後會被前端與伺服器視為不可見，結果階段才公開。
