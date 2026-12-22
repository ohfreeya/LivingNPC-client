# LivingNPC-client

Project LivingNPC 的 3D Low-Poly 客戶端倉庫，支援直接以 Docker 啟動 3D 可玩原型，同時內含 Unity 6 LTS (C#) 正式專案骨架與 Unity WebGL Docker 建置管線。

## 目錄結構
- `web-client/`：立即可在 Docker 運行的 3D Low-Poly 雙面小鎮可玩客戶端（Three.js + TypeScript + Vite -> Non-Root Nginx），已完整串接 `LivingNPC-server` Go API。
- `unity/`：Unity 6 LTS (C# / URP) 正式 PC Steam 客戶端骨架（`UnifiedActorController`、`MacroMicroCameraSwitcher`、`AtomicEffectRunner`、`LivingNpcApiClient`）與 Git LFS 規則。
- `deploy/docker/Dockerfile.unity-webgl`：Unity WebGL CI Docker 建置管線。

## Docker 啟動（先啟動 `LivingNPC-server` 於 `:8080`）
```bash
docker compose up --build
```
啟動後開啟瀏覽器進入 **`http://localhost:3000`** 即可遊玩 3D Low-Poly 雙面邊境小鎮（`WASD` 移動、`E` 接觸轉職、`Tab` 0.6 秒切換微觀／宏觀上帝視角）。
