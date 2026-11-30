"""Åbn et sted gennem Steder-menuen; globussen har ingen stedmarkører."""
from playwright.sync_api import expect

STEDNAVN = {'island': 'Island', 'nordatlanten': 'Grønland / Nordatlanten', 'alperne': 'Alperne'}


def aabn_sted(side, sted, tryk=lambda knap: knap.click()):
    tryk(side.locator('[data-indgang="steder"]'))
    tryk(side.locator('#dialogindhold .stedkort').filter(has=side.locator('strong', has_text=STEDNAVN[sted])).first)
    expect(side.locator('#dialogtitel')).to_have_text(STEDNAVN[sted])
