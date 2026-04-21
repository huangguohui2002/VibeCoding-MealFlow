export function formatCurrency(amount: number) {
  return `¥${amount.toFixed(2)}`
}

export function formatDateTime(value?: string) {
  if (!value) {
    return '--'
  }

  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
    .format(new Date(value))
    .replace(/\//g, '-')
}

export function formatTime(value?: string) {
  if (!value) {
    return '--'
  }

  return new Intl.DateTimeFormat('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
  })
    .format(new Date(value))
    .replace(/\//g, '-')
}

export function formatCountdown(target: string, now = Date.now()) {
  const remain = new Date(target).getTime() - now

  if (remain <= 0) {
    return '00:00'
  }

  const minutes = Math.floor(remain / 1000 / 60)
  const seconds = Math.floor((remain / 1000) % 60)
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

export function groupBy<T>(items: T[], getKey: (item: T) => string) {
  return items.reduce<Record<string, T[]>>((accumulator, item) => {
    const key = getKey(item)
    accumulator[key] ??= []
    accumulator[key].push(item)
    return accumulator
  }, {})
}
