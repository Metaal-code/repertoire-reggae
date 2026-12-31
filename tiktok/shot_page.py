import sys, asyncio
from playwright.async_api import async_playwright
# usage: shot_page.py SLUG OUT.png   (site served on 127.0.0.1:8765)
slug, out = sys.argv[1], sys.argv[2]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={'width':1280,'height':800}, device_scale_factor=1.5)
        await pg.route('**/*', lambda r: r.abort() if not r.request.url.startswith('http://127.0.0.1') else r.continue_())
        await pg.goto(f'http://127.0.0.1:8765/a/{slug}/', wait_until='load')
        await pg.add_style_tag(content='.vid iframe{background:#000 url(/og/%s.jpg) center/cover}'%slug)
        await pg.wait_for_timeout(800)
        await pg.screenshot(path=out, full_page=True)
        await b.close()
asyncio.run(main())
