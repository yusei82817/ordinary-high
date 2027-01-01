# Rhythmos Volt and Star

Voltでは、Q / W / O / P キーの4レーン進行で、ノーツは上から振ってきますが、時折雷のように『降ってくるレーン』と『最終的なレーン』が変化します。<br>
Starでは、S / D / F / H / J / K キーの6レーン進行で、ノーツは下から上に来ます。

# Voltのノーツ仕様

Voltでは、シンプルな1レーン単発ノーツ(以降『普通ノーツ』)に加え、長押しノーツ、連打用スペースを広げるノーツが登場。

# Starのノーツ仕様

Starでは、普通ノーツに加え、右から左の判定バーへと飛んでくるノーツが縦3レーンあり、対応のキーは A / Z / X キーです。

---
# ソングカード登録テンプレート

以下をコピーし、作品ごとに1枚のソングカードとして追記してください。未確定の項目は `未定` のままで構いません。音源ファイルは `g2/songs/` に配置し、ファイル名を `audio` に記入します。

```yaml
- id: song-id
  title: "楽曲タイトル"
  artist: "アーティスト名"
  mode: "VOLT" # VOLT / STAR / BOTH
  difficulty:
    easy: null
    normal: null
    hard: null
    expert: null
  audio: "./songs/song-id.mp3"
  chart:
    volt: "./charts/song-id-volt.json"
    star: "./charts/song-id-star.json"
  jacket: "./songs/song-id.webp"
  duration: "00:00"
  notes: "楽曲・譜面に関する備考"
```

| 項目 | 内容 |
|---|---|
| `id` | 半角英数字とハイフンで構成する一意のID |
| `mode` | 対応モード。両対応なら `BOTH` |
| `difficulty` | 各難易度の数値。未収録は `null` |
| `audio` | 音源ファイルへの相対パス |
| `chart` | モードごとの譜面JSONへの相対パス |
| `jacket` | ジャケット画像への相対パス |
| `duration` | 再生時間。例：`02:45` |

※これは登録情報の定型文です。現時点ではゲーム内の楽曲データ読み込みには未接続です。
