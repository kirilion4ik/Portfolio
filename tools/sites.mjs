// Every public page of every site, without the language in front. `get` reads the API of the site for the pages that come from data.
const plain = (...list) => async () => list
export const SITES = {
  portfolio: { host: 'kirilion', port: 5186, pages: plain('') },
  glianets: { host: 'glianets-detailing', port: 5183, pages: plain('', '/booking') },
  plai: { host: 'plai-cabins', port: 5181, pages: async (get) => ['', '/booking', ...(await get('/shop')).cabins.map((c) => `/cabins/${c.slug}`)] },
  makiv: { host: 'makiv-flowers', port: 5182, pages: async (get) => ['', '/checkout', ...(await get('/shop')).products.map((p) => `/bouquets/${p.slug}`)] },
  proiavka: { host: 'proiavka-photo', port: 5184, pages: plain('', '/booking') },
  dotyk: { host: 'dotyk-volley', port: 5185, pages: plain('', '/play') },
  restaurant: {
    host: 'restaurant', port: 5173, folder: '..', dist: 'client/dist', key: 'polumysok',
    pages: async (get) => ['', '/menu', ...(await get('/categories')).map((c) => `/menu/${c.slug}`), ...(await get('/dishes')).map((d) => `/dish/${d.slug}`), '/search', '/cart', '/checkout', '/order-confirmed', '/reserve', '/about', '/contacts', '/faq', '/delivery', '/returns', '/privacy', '/terms', '/login', '/register', '/account', '/account/orders']
  }
}
