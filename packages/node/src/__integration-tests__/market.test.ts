import { Blockchain } from '@emeraldpay/api';
import { EmeraldApi } from '../EmeraldApi';

jest.setTimeout(15000);

describe('MarketClient', () => {
  let api: EmeraldApi;

  beforeAll(() => {
    api = EmeraldApi.devApi();
  });

  test('Get single ETH rate', async () => {
    const client = api.market();

    const act = await client.getRate({ pair: { base: 'ETH', target: 'USD' } });

    expect(act.base).toBe('ETH');
    expect(act.target).toBe('USD');
    expect(parseFloat(act.rate)).toBeGreaterThan(50);
  });

  test('Get single Erc20 rate', async () => {
    const client = api.market();

    const act = await client.getRate({
      pair: {
        base: {
          blockchain: Blockchain.ETHEREUM,
          contractAddress: '0xdac17f958d2ee523a2206206994597c13d831ec7',
        },
        target: 'USD',
      },
    });

    expect(act.base).toMatchObject({
      blockchain: Blockchain.ETHEREUM,
      contractAddress: '0xdac17f958d2ee523a2206206994597c13d831ec7',
    });
    expect(act.target).toBe('USD');
    expect(parseFloat(act.rate)).toBeGreaterThan(0.5);
    expect(parseFloat(act.rate)).toBeLessThan(1.5);
  });

  test('Get ETH rate', async () => {
    const client = api.market();

    const act = await client.getRates([{ base: 'ETH', target: 'USD' }]);

    expect(act.length).toBe(1);
    expect(act[0].base).toBe('ETH');
    expect(act[0].target).toBe('USD');
    expect(parseFloat(act[0].rate)).toBeGreaterThan(50);
  });

  test('Get BTC rate', async () => {
    const client = api.market();

    const act = await client.getRates([{ base: 'BTC', target: 'USD' }]);

    expect(act.length).toBe(1);
    expect(act[0].base).toBe('BTC');
    expect(act[0].target).toBe('USD');
    expect(parseFloat(act[0].rate)).toBeGreaterThan(5000);
  });

  test('Get multiple rates', async () => {
    const client = api.market();

    const act = await client.getRates([
      { base: 'BTC', target: 'USD' },
      { base: 'BTC', target: 'EUR' },
      { base: 'BTC', target: 'CHF' },
      { base: 'BTC', target: 'USDT' },
      { base: 'BTC', target: 'DAI' },
      { base: 'BTC', target: 'ETH' },
      { base: 'USD', target: 'BTC' },
    ]);

    expect(act.length).toBe(7);
  });

  test('Get Erc20 rate', async () => {
    const client = api.market();

    const act = await client.getRates([
      {
        base: {
          blockchain: Blockchain.ETHEREUM,
          contractAddress: '0xdac17f958d2ee523a2206206994597c13d831ec7',
        },
        target: 'USD',
      },
    ]);

    expect(act.length).toBe(1);
    expect(act[0].base).toMatchObject({
      blockchain: Blockchain.ETHEREUM,
      contractAddress: '0xdac17f958d2ee523a2206206994597c13d831ec7',
    });
    expect(act[0].target).toBe('USD');
    expect(parseFloat(act[0].rate)).toBeGreaterThan(0.5);
    expect(parseFloat(act[0].rate)).toBeLessThan(1.5);
  });

  test('Subscribe to ETH rate', (done) => {
    const client = api.market();

    const call = client.subscribeRate({ pair: { base: 'ETH', target: 'USD' } });

    call
      .onData((rate) => {
        expect(rate.base).toBe('ETH');
        expect(rate.target).toBe('USD');
        expect(parseFloat(rate.rate)).toBeGreaterThan(50);

        call.cancel();

        done();
      })
      .onError((error) => {
        call.cancel();

        done(error);
      });
  });
});
