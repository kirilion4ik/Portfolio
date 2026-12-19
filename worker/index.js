// The pages are saved HTML files; only the bare address needs a decision: which language to open.
export default {
  fetch(request) {
    const lang = request.headers.get('cookie')?.match(/\blang=(uk|en)\b/)?.[1] || (/^(uk|ru)/i.test(request.headers.get('accept-language') || 'uk') ? 'uk' : 'en')
    return new Response(null, { status: 302, headers: { location: `/${lang}${new URL(request.url).search}`, vary: 'accept-language, cookie' } })
  }
}
