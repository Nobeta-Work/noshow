// Keep horizontal scrolling local, so selecting a tag or preview never moves the page.
export function reveal(track: HTMLElement | undefined, selector: string) {
  const item = track?.querySelector<HTMLButtonElement>(selector)
  if (!track || !item) return
  const left = item.offsetLeft
  if (left < track.scrollLeft + 3 || left + item.offsetWidth > track.scrollLeft + track.clientWidth - 3) {
    track.scrollLeft = left - (track.clientWidth - item.offsetWidth) / 2
  }
  return item
}

export function scrollTrack(event: WheelEvent) {
  if (event.ctrlKey || event.shiftKey || event.deltaX || !event.deltaY) return
  const track = event.currentTarget as HTMLElement
  const start = track.scrollLeft
  const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? track.clientWidth : 1
  track.scrollLeft += event.deltaY * unit
  if (track.scrollLeft !== start) event.preventDefault()
}
