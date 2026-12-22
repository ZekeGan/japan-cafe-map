'use client'

// 整個網站外框都壞掉時的最後防線。
// 不使用共用元件、樣式與翻譯，因為它們可能正是出錯的原因。
export default function GlobalError() {
  return (
    <html lang="en">
      <body style={{ fontFamily: 'sans-serif', textAlign: 'center' }}>
        <h1 style={{ marginTop: '30vh' }}>Something went wrong</h1>
        <p>發生錯誤，請重新載入。／エラーが発生しました。</p>
        <button
          type="button"
          onClick={() => location.reload()}
        >
          Reload・重新載入・再読み込み
        </button>
      </body>
    </html>
  )
}
