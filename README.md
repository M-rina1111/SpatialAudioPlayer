README.md edited by Gemini 3 pro

# 🎧 Spatial Audio Player

Three.js と Web Audio API を組み合わせ、ブラウザ上で直感的に3Dサラウンド音響をシミュレート・操作できる、フロントエンド完結型の立体音響オーディオプレイヤーです。

「Liquid Glass (流体ガラス)」をテーマとした、透明感がありモダンで美しい UI/UX デザインを採用しています。

---

## ✨ 主な機能

- **🎧 HRTF（頭部伝達関数）による本格3Dサラウンド**
  - Web Audio API の `PannerNode` (HRTF方式) を使用し、リアルで滑らかな立体音響を再現。
  - 音源が頭の周りをぐるぐる回るようなリアルな臨場感をブラウザだけで体験できます。
- **🧊 Three.js による視覚的な 3D スピーカー操作**
  - 3D空間上のスピーカーオブジェクトをドラッグ＆ドロップ（または操作パネル）で自由な位置に配置可能。
  - 座標変更時には `setTargetAtTime` を使用し、耳への負担を抑えつつ吸い付くような滑らかな音源移動を実現しています。
- **🎚️ 5バンド・リアルタイムイコライザー**
  - 60Hz, 230Hz, 910Hz, 3.6kHz, 14kHz の5バンドイコライザーを搭載。
  - プリセットやスライダーによって、好みの音質にリアルタイムで補正可能です。
- **📁 完全ローカル処理（フロントエンド完結）**
  - 音声ファイルをサーバーにアップロードすることなく、ブラウザ上だけで解析・再生。
  - プライバシーに優れ、高速かつ安全に動作します。
- **💾 Cookie による状態自動保存**
  - 最後に設定したイコライザーのゲイン値やスピーカーの位置情報を自動保存し、次回アクセス時にシームレスに再開できます。

---

## 🛠️ 技術スタック

- **Core**: React 19 / Vite 8
- **3D Render**: Three.js (`@react-three/fiber`, `@react-three/drei`)
- **Audio Processing**: Web Audio API
- **Design / Icons**: Lucide React / Custom CSS (Liquid Glass Aesthetics)

---

## 🚀 ローカルでの起動方法

まずは依存パッケージをインストールします。

```bash
npm install
```

開発用サーバーを起動します。

```bash
npm run dev
```

表示されたローカルアドレス（デフォルトは `http://localhost:5173`）にブラウザでアクセスしてください。

---

## 📝 ライセンス

このプロジェクトは **[MIT ライセンス](LICENSE)** の下で公開されています。
詳細は [LICENSE](LICENSE) ファイルをご覧ください。

Copyright (c) 2026 [M-rina1111](https://github.com/M-rina1111)
