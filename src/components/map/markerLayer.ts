/**
 * 把 React 畫出的標記固定在地圖座標上。
 * container 內每個元素以 data-lat、data-lng 標示位置，地圖縮放時一次重新計算。
 */
export function createMarkerLayer(
  map: google.maps.Map,
  container: HTMLElement
) {
  class MarkerLayer extends google.maps.OverlayView {
    onAdd() {
      this.getPanes()!.overlayMouseTarget.append(container)
    }
    draw() {
      const projection = this.getProjection()
      if (!projection) return
      for (const element of container.children as Iterable<Element>) {
        if (!(element instanceof HTMLElement)) continue
        const { lat, lng } = element.dataset
        const point = projection.fromLatLngToDivPixel(
          new google.maps.LatLng(Number(lat), Number(lng))
        )
        if (!point) continue
        element.style.left = `${point.x}px`
        element.style.top = `${point.y}px`
      }
    }
    onRemove() {
      container.remove()
    }
  }

  const layer = new MarkerLayer()
  layer.setMap(map)
  return { draw: () => layer.draw(), remove: () => layer.setMap(null) }
}
