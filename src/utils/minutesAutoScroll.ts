export const MINUTES_SCROLL_BOTTOM_THRESHOLD_PX = 48

export function isNearScrollBottom(
  metrics: { scrollTop: number; clientHeight: number; scrollHeight: number },
  thresholdPx = MINUTES_SCROLL_BOTTOM_THRESHOLD_PX,
): boolean {
  return metrics.scrollHeight - metrics.clientHeight - metrics.scrollTop <= thresholdPx
}
