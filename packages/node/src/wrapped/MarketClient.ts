import {
  ConnectionListener,
  ConvertMarket,
  GetRateRequest,
  GetRatesRequest,
  GetRatesResponse,
  Publisher,
  Rate,
  SubscribeRateRequest,
  alwaysRetry,
  publishToPromise,
  readOnce,
} from '@emeraldpay/api';
import { ChannelCredentials } from '@grpc/grpc-js';
import { NativeChannel, callSingle, callStream } from '../channel';
import { MarketClient as ProtoMarketClient } from '../generated/market_grpc_pb';
import { classFactory } from './Factory';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { version: clientVersion } = require('../../package.json');

export class MarketClient {
  readonly client: ProtoMarketClient;
  readonly channel: NativeChannel;
  readonly credentials: ChannelCredentials;
  readonly retries: number;

  private readonly convert = new ConvertMarket(classFactory);

  constructor(address: string, credentials: ChannelCredentials, agents: string[], retries = 3) {
    const agent = [...agents, `emerald-client-node/${clientVersion}`].join(' ');

    this.client = new ProtoMarketClient(address, credentials, { 'grpc.primary_user_agent': agent });
    this.channel = new NativeChannel(this.client);
    this.credentials = credentials;
    this.retries = retries;
  }

  public setConnectionListener(listener: ConnectionListener): void {
    this.channel.setListener(listener);
  }

  /**
   * Get the rate of a single pair, either the latest or at the specified moment (timestamp or block).
   * Fails with NOT_FOUND when the pair or its rate is not available.
   */
  public getRate(request: GetRateRequest): Promise<Rate> {
    const rateRequest = this.convert.rateRequest(request);
    const mapper = this.convert.rate();

    const call = callSingle(this.client.getRate.bind(this.client), mapper);
    return publishToPromise(readOnce(this.channel, call, rateRequest, this.retries));
  }

  /**
   * @deprecated use `getRate`, as GetRates omits pairs without a rate from the response instead of an error
   */
  public getRates(request: GetRatesRequest): Promise<GetRatesResponse> {
    const ratesRequest = this.convert.ratesRequest(request);
    const mapper = this.convert.ratesResponse();

    const call = callSingle(this.client.getRates.bind(this.client), mapper);
    return publishToPromise(readOnce(this.channel, call, ratesRequest, this.retries));
  }

  /**
   * Subscribe to the rate of a currency pair.
   * The server sends the current rate first, and then its updates as they are aggregated.
   * The subscription is restored if the connection is lost.
   * A restore starts with the current rate again, so the same rate (with the same timestamp) may come twice.
   */
  public subscribeRate(request: SubscribeRateRequest): Publisher<Rate> {
    const protoRequest = this.convert.subscribeRateRequest(request);
    const mapper = this.convert.rate();

    const call = callStream(this.client.subscribeRate.bind(this.client), mapper);
    return alwaysRetry(this.channel, call, protoRequest, this.retries);
  }
}
