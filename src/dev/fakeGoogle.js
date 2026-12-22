// 假的 Google 地圖：只實作本專案用到的部分，在瀏覽器中執行。
// 界面測試與 pnpm dev 都用它，因此不需金鑰、不產生費用，結果也不受 Google 影響。
;(() => {
  // 界面測試會先準備好資料；沒有時就是 pnpm dev，使用下面的範例店家
  const isDev = !window.__fake
  const sample = (id, index = 0) => ({
    id,
    displayName: `範例咖啡 ${id.slice(-4)}`,
    shortFormattedAddress: '假地圖的範例地址',
    googleMapsURI: 'https://maps.google.com/',
    businessStatus: index === 5 ? 'CLOSED_TEMPORARILY' : 'OPERATIONAL',
    location: {
      lat: 35.684 - Math.floor(index / 3) * 0.005,
      lng: 139.763 + (index % 3) * 0.004,
    },
  })
  window.__fake ??= {
    shops: [...Array(6).keys()].map(i => sample(`dev-sample-000${i + 1}`, i)),
    state: { searches: [], details: [], maps: 0 },
  }
  const { shops, state } = window.__fake

  class LatLng {
    constructor(lat, lng) {
      this.value = { lat, lng }
    }
    toJSON() {
      return this.value
    }
  }

  class FakeMap {
    constructor(element, options) {
      this.element = element
      this.zoom = options.zoom
      this.center = options.center
      this.listeners = new Set()
      window.__map = this
      state.maps++
      if (isDev) {
        element.textContent = '開發用假地圖（不會產生 Google 費用）'
        element.style.cssText =
          'background:#dfe8dc;display:grid;place-items:center;color:#666'
        // 假地圖不能拖曳，點一下空白處就當作移動過
        element.addEventListener('click', event => {
          if (event.target === element) this.emit('dragend')
        })
      }
    }
    getZoom() {
      return this.zoom
    }
    getCenter() {
      return new LatLng(this.center.lat, this.center.lng)
    }
    panTo(center) {
      this.center = center
    }
    addListener(name, run) {
      const listener = { name, run }
      this.listeners.add(listener)
      return { remove: () => this.listeners.delete(listener) }
    }
    // 以下供測試模擬使用者操作
    emit(name) {
      this.listeners.forEach(item => item.name === name && item.run())
    }
    zoomTo(zoom) {
      this.zoom = zoom
      this.emit('zoom_changed')
    }
  }

  class OverlayView {
    setMap(map) {
      if (!map) return this.onRemove()
      this.map = map
      this.onAdd()
      this.draw()
    }
    getPanes() {
      return { overlayMouseTarget: this.map.element }
    }
    getProjection() {
      return {
        fromLatLngToDivPixel: ({ value }) => ({
          x: 180 + (value.lng - 139.767) * 20000,
          y: 350 - (value.lat - 35.681) * 20000,
        }),
      }
    }
  }

  const FIELDS = shop => ({
    ...shop,
    location: new LatLng(shop.location.lat, shop.location.lng),
  })

  class Place {
    constructor({ id }) {
      this.id = id
    }
    async fetchFields({ fields }) {
      state.details.push({ id: this.id, fields })
      const shop =
        shops.find(item => item.id === this.id) ?? (isDev && sample(this.id))
      if (!shop) throw new Error('NOT_FOUND')
      Object.assign(this, FIELDS(shop))
    }
    static async searchNearby(request) {
      state.searches.push(request.locationRestriction)
      if (state.searchFails) throw new Error('QUOTA')
      return { places: shops.map(FIELDS) }
    }
  }

  window.google = {
    maps: { Map: FakeMap, LatLng, OverlayView, places: { Place } },
  }
  window.__onGoogleMaps?.()
})()
