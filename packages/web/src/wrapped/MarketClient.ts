import { alwaysRetry, ConvertMarket, Publisher, publishToPromise, readOnce, market } from "@emeraldpay/api";
import { callPromise, callStream, WebChannel } from "../channel";
import * as market_rpc from '../generated/MarketServiceClientPb';
import { classFactory } from "./Factory";
import {CredentialsContext} from "../credentials";

export class MarketClient {
    readonly client: market_rpc.MarketClient;
    readonly channel: WebChannel;
    readonly retries: number;

    private readonly convert = new ConvertMarket(classFactory);

    constructor(hostname: string, channel: WebChannel, credentials: CredentialsContext, retries = 3) {
        this.client = new market_rpc.MarketClient(hostname, null, credentials.options);
        this.channel = channel;
        this.retries = retries;
    }

    /**
     * Get the rate of a single pair, either the latest or at the specified moment (timestamp or block).
     * Fails with NOT_FOUND when the pair or its rate is not available.
     */
    public getRate(request: market.GetRateRequest): Promise<market.Rate> {
        const req = this.convert.rateRequest(request);
        const mapper = this.convert.rate();

        const call = callPromise(this.client.getRate.bind(this.client), mapper);
        return publishToPromise(readOnce(this.channel, call, req, this.retries));
    }

    /**
     * @deprecated use `getRate`, as GetRates omits pairs without a rate from the response instead of an error
     */
    public getRates(request: market.GetRatesRequest): Promise<market.GetRatesResponse> {
        const req = this.convert.ratesRequest(request);
        const mapper = this.convert.ratesResponse();

        const call = callPromise(this.client.getRates.bind(this.client), mapper);
        return publishToPromise(readOnce(this.channel, call, req, this.retries));
    }

    public getRatesSeries(request: market.GetRateSeriesRequest): Promise<market.GetRateSeriesResponse> {
        const req = this.convert.rateSeriesRequest(request);
        const mapper = this.convert.rateSeriesResponse();

        const call = callPromise(this.client.getRateSeries.bind(this.client), mapper);
        return publishToPromise(readOnce(this.channel, call, req, this.retries));
    }

    /**
     * Subscribe to the rate of a currency pair.
     * The server sends the current rate first, and then its updates as they are aggregated.
     * The subscription is restored if the connection is lost.
     * A restore starts with the current rate again, so the same rate (with the same timestamp) may come twice.
     */
    public subscribeRate(request: market.SubscribeRateRequest): Publisher<market.Rate> {
        const req = this.convert.subscribeRateRequest(request);
        const mapper = this.convert.rate();

        const call = callStream(this.client.subscribeRate.bind(this.client), mapper);
        return alwaysRetry(this.channel, call, req, this.retries);
    }

}
