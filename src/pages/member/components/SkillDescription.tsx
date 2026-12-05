// スキルの説明文。{0} {1} … に入る効果量だけを太字にする。
// before を渡すと、値が変わる箇所を「前→後」で出す（スキル Lv 上げの窓）
export default function SkillDescription({
  template,
  values,
  before,
  className,
}: {
  template: string
  values: number[]
  before?: number[]
  className: string
}) {
  // split の奇数番目が {n} の n
  const parts = template.split(/\{(\d+)\}/)
  return (
    <p className={className}>
      {parts.map((part, i) => {
        if (i % 2 === 0) return part
        const n = Number(part)
        const prev = before?.[n]
        return prev !== undefined && prev !== values[n] ? (
          <span key={i}>
            <s>{prev}</s>→<b>{values[n]}</b>
          </span>
        ) : (
          <b key={i}>{values[n]}</b>
        )
      })}
    </p>
  )
}
