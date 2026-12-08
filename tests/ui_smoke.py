"""Optional browser checks. Install Playwright and run this file with --channel msedge on Windows."""
import argparse
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

PAGE = (Path(__file__).resolve().parents[1]/'goggles_bridge/app/ui/index.html').as_uri()


def check(page, pictures=None):
    errors = []
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    page.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' else None)
    get = page.locator

    def open_state(query):
        page.goto(f'{PAGE}?state={query}')
        expect(get('body')).to_have_class('ready' if 'step=' not in query and query != 'fresh' else 'guiding ready')
        expect(get('#demo')).to_be_visible()

    def picture(name):
        if pictures:
            page.screenshot(path=pictures/f'{name}.png', animations='disabled')

    open_state('fresh')
    expect(get('#guide-title')).to_contain_text('飞行眼镜')
    picture('guide')
    get('#guide-action').click()
    expect(get('#guide-status-text')).to_have_text('驱动已安装')
    get('#guide .language').click()
    expect(get('#guide-title')).to_have_text('Install the DJI USB driver')
    expect(get('html')).to_have_attribute('lang', 'en')
    get('#guide .language').click()
    expect(get('#guide-skip')).to_have_text('跳过')
    get('#guide-skip').click()
    expect(get('#guide')).to_be_hidden()

    for query, headline in [('nodriver', '安装 DJI USB 驱动'), ('unplugged', '连接眼镜'),
                            ('waiting', '等待开启大疆虚拟飞行'), ('error', '眼镜拒绝了串流请求'),
                            ('noscreen&mac', '允许录制屏幕'), ('untested', '开启大疆虚拟飞行'),
                            ('streaming', '正在向 DJI Goggles 2 串流'), ('idle&lang=en', 'Open DJI Virtual Flight')]:
        open_state(query)
        expect(get('#headline')).to_have_text(headline)
        if query == 'unplugged':
            expect(get('#action')).to_be_disabled()
            picture('unplugged')
        if query == 'untested':
            expect(get('#notice')).to_contain_text('已验证的版本')
        if query == 'noscreen&mac':
            expect(get('#opt-capture')).to_be_hidden()
        if query == 'streaming':
            expect(get('#stats')).to_contain_text('最大帧')
            expect(get('#opt-bitrate_mbps')).to_be_disabled()
            picture('streaming')
            get('.bar .language').click()
            expect(get('#action')).to_have_text('Stop')
            expect(get('#opt-bitrate_mbps')).to_be_disabled()
            get('#action').click()
            expect(get('#opt-bitrate_mbps')).to_be_enabled()
        assert page.evaluate('document.body.scrollWidth <= innerWidth && document.body.scrollHeight <= innerHeight')
        assert page.evaluate("!document.body.innerText.includes('undefined')")

    page.set_viewport_size(dict(width=940, height=620))
    open_state('update')
    expect(get('#update')).to_have_text('更新至 0.2.0')
    get('.bar .language').click()
    expect(get('#update')).to_have_text('Update to 0.2.0')
    get('.bar .language').click()
    expect(get('#opt-capture')).to_have_accessible_name('屏幕采集方式')
    get('[aria-describedby="tip-capture"]').hover()
    expect(get('#tip-capture')).to_be_visible()
    expect(get('#tip-capture')).to_contain_text('桌面复制')
    get('#opt-capture').select_option('ddagrab')
    get('#display-picker button').last.click()
    get('#opt-bitrate_mbps').select_option('40')
    get('input[name=fps][value="60"]').click()
    expect(get('#opt-bitrate_mbps')).to_have_value('')
    expect(get('#opt-bitrate_mbps option').first).to_have_text('自动（24 Mbps）')
    get('.bar .language').click()
    expect(get('#opt-capture')).to_have_value('ddagrab')
    expect(get('#display-picker button').last).to_have_attribute('aria-checked', 'true')
    expect(get('input[name=fps][value="60"]')).to_be_checked()
    get('.bar .language').click()
    get('#open-guide').click()
    expect(get('#guide-title')).to_have_text('开启大疆虚拟飞行')
    get('#guide-action').click()
    expect(get('#guide-title')).to_have_text('正在串流', timeout=10000)
    get('#guide-action').click()
    expect(get('#locked')).to_be_visible()
    get('#action').click()
    expect(get('#action')).to_have_text('开始串流')
    expect(get('#opt-bitrate_mbps')).to_be_enabled()
    assert not errors, errors


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--channel', help='Installed browser channel, for example msedge')
    parser.add_argument('--pictures', type=Path, help='Optional folder for simulated UI screenshots')
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel=args.channel)
        try:
            check(browser.new_page(viewport=dict(width=1120, height=700), reduced_motion='reduce'), args.pictures)
        finally:
            browser.close()
    print('Browser checks passed')
