# 命盤研習所

輸入一次出生資料，即可排出八字、紫微斗數、西洋占星、吠陀占星、人類圖、基因天命、生命靈數、九星氣學、梅花易數與瑪雅曆。支援單盤與全部合併的 AI 解讀文本。出生資料在瀏覽器內處理。

## GitHub Pages

將這個目錄的內容放到 GitHub 儲存庫的 `main` 分支。開啟 **Settings → Pages**，在 **Source** 選 **Deploy from a branch**，選擇 **main** 與 **/docs**，再儲存。部署成功後，Pages 設定頁會顯示可分享的網址。

## 編輯與重建

應用程式原始碼位於 `src/`，頁面、樣式與發布檔位於 `docs/`。修改 `src/` 後推送到 GitHub，GitHub Actions（`.github/workflows/build.yml`）會自動執行 `npm ci` 與 `npm run build`，並把重建好的 `docs/app.js` 提交回同一個分支。也可以在本機執行這兩個指令手動重建。

第三方授權請見 `docs/THIRD_PARTY_NOTICES.txt` 與 `docs/app.js.LEGAL.txt`。
