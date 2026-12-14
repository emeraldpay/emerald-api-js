import * as market_pb from './generated/market_pb';
import { Granularity } from './generated/market_pb';
import * as common_pb from './generated/common_pb';
import { DataMapper } from './Publisher';
import { Blockchain, ConvertCommon, Erc20Asset, isErc20Asset } from './typesCommon';
import { MessageFactory, required } from './typesConvert';

export type CryptoCurrency = 'BTC' | 'ETC' | 'ETH';
export type StablecoinCurrency = 'DAI' | 'USDT' | 'USDC';
export type CountryCurrency =
  | 'USD'
  | 'EUR'
  | 'CAD'
  | 'GBP'
  | 'RUB'
  | 'JPY'
  | 'CHF'
  | 'CNY'
  | 'MXN'
  | 'BRL'
  | 'HKD'
  | 'KRW'
  | 'SGD'
  | 'INR';
export type TestCurrency = 'MONOPOLY' | 'KOVAN' | 'TEST_BTC' | 'TEST_BTC_V4' | 'SEPOLIA';

export type BaseCurrency = CryptoCurrency | StablecoinCurrency | CountryCurrency | TestCurrency;
export type AnyCurrency = BaseCurrency | Erc20Asset;


/**
 * Currency pair
 */
export type Pair = {
  base: AnyCurrency;
  target: AnyCurrency;
};

/**
 * Request the rate of a single pair. Without `timestamp` or `block` it requests the latest available rate.
 * Note, the rates are averaged from multiple exchanges and there is always a slight delay to fetch the trades.
 * Because of that, when requesting the latest rate, it may fluctuate a little between the requests.
 *
 * The server responds with NOT_FOUND when the pair or its rate is not available.
 */
export type GetRateRequest = {
  pair: Pair;
} | {
  pair: Pair;
  /**
   * Request the rate at the specified moment.
   */
  timestamp: number | Date;
} | {
  pair: Pair;
  /**
   * Request the rate at the moment of the specified block.
   */
  block: BlockRefAtHeight | BlockRefAtHash;
};

/**
 * Request the rate at specified moment.
 * @deprecated use GetRateRequest with `getRate`
 */
export type GetRatesRequestAt = {
  /**
   * Request the rate at the specified moment.
   */
  timestamp: number | Date;
  /**
   * The rates
   */
  pairs: Pair[];
}

/**
 * Request the rate at the moment of the specified block.
 * @deprecated use GetRateRequest with `getRate`
 */
export type GetRatesRequestByBlock = {
  /**
   * Request the rate at the moment of the specified block.
   */
  block: BlockRefAtHeight | BlockRefAtHash;
  /**
   * The rates
   */
  pairs: Pair[];
}

/**
 * Reference to a block by its height.
 */
export type BlockRefAtHeight = {
  /**
   * The blockchain to which the block belongs.
   */
  blockchain: Blockchain,
  /**
   * The height of the block.
   */
  height: number,
}

/**
 * Reference to a block by its hash.
 */
export type BlockRefAtHash = {
  /**
   * The blockchain to which the block belongs.
   */
  blockchain: Blockchain,
  /**
   * The hash of the block.
   */
  hash: string
}

/**
 * Request the latest available rate.
 * Note, there rates are averaged from multiple exchanges and it always a slight delay to fetch the trades.
 * Because of that, when requesting the latest rate, it may fluctuate a little between the requests.
 * @deprecated use GetRateRequest with `getRate`
 */
export type GetRatesRequestLatest = Pair[] | { pairs: Pair[] }

/**
 * Request the rates. It can be either the latest available rates, or the rates at the specified moment (timestamp or block).
 * @deprecated use GetRateRequest with `getRate`, as GetRates omits pairs without a rate from the response instead of an error
 */
export type GetRatesRequest = GetRatesRequestLatest | GetRatesRequestAt | GetRatesRequestByBlock;

export type GetRateSeriesRequest = {
  /**
   The pair to get rate
  */
  pair: Pair;
  /**
   * Granularity for the timestamp points in the response
   * Note that the timestamps in the response are aligned by the granularity, i.e., when asked with granularity of an Hour the response contains prices for HH:00:00 timestamp
   */
  granularity: "SECOND" | "MINUTE" | "5_MINUTES" | "15_MINUTES" | "HOUR" | "DAY" | "WEEK";
  /**
   * Start timestamp of the period to get rates for (inclusive)
   */
  from: number | Date;
  /**
   * End timestamp of the period to get rates for (inclusive)
   */
  to: number | Date;
}

/**
 * Subscribe to the rate of a currency pair. The server sends the current rate first, and then its updates as they are aggregated.
 * When the subscription is restored after a lost connection, it starts with the current rate again, so the same rate
 * (with the same timestamp) may come twice.
 */
export type SubscribeRateRequest = {
  pair: Pair;
};

/**
 * Currency pair with the exchange rate.
 */
export type Rate = {
  base: AnyCurrency;
  target: AnyCurrency;
  /**
   * exchange rate decimal encoded as a string
   */
  rate: string;

  /**
   * Timestamp of the moment when the rate was established.
   * It points to the moment when the last time one of the components of the pair was traded, which affected the rate.
   * It's assumed that if there were no trades between that moment, and the moment of the request then the rate is still valid.
   * I.e., it's the last known evidence of the rate. If multiple pairs requested, the timestamp of each pair may be different.
   */
  timestamp?: Date;
};

export type RateAt = {
  /**
   * exchange rate decimal encoded as a string
   */
  rate: string;

  /**
   * Timestamp of the moment when the rate was established.
   * It points to the moment when the last time one of the components of the pair was traded, which affected the rate.
   * It's assumed that if there were no trades between that moment, and the moment of the request then the rate is still valid.
   * I.e., it's the last known evidence of the rate
   */
  timestamp: Date;
}

/**
 * @deprecated use `getRate`, which returns a single Rate
 */
export type GetRatesResponse = Rate[];

export type GetRateSeriesResponse = {
  pair: Pair;
  rates: RateAt[];
}

export class ConvertMarket {
  private readonly factory: MessageFactory;

  private common: ConvertCommon;

  constructor(factory: MessageFactory, common: ConvertCommon = new ConvertCommon(factory)) {
    this.factory = factory;
    this.common = common;
  }

  public pair(pair: Pair): market_pb.Pair {
    const pairProto: market_pb.Pair = this.factory('market_pb.Pair');

    if (isErc20Asset(pair.base)) {
      pairProto.setErc20Base(this.common.pbErc20Asset(pair.base));
    } else {
      pairProto.setBase(pair.base);
    }

    if (isErc20Asset(pair.target)) {
      pairProto.setErc20Target(this.common.pbErc20Asset(pair.target));
    } else {
      pairProto.setTarget(pair.target);
    }
    return pairProto;
  }

  public pairResponse(rate: market_pb.Rate | market_pb.Pair): Pair {
    let base: AnyCurrency;

    const erc20Base = rate.getErc20Base();
    if (erc20Base) {
      base = this.common.erc20Asset(erc20Base);
    } else if (rate.hasBase()) {
      base = rate.getBase() as BaseCurrency;
    } else {
      throw new Error('No base currency in rate');
    }

    let target: AnyCurrency;

    const erc20Target = rate.getErc20Target();
    if (erc20Target) {
      target = this.common.erc20Asset(erc20Target);
    } else if (rate.hasTarget()) {
      target = rate.getTarget() as BaseCurrency;
    } else {
      throw new Error('No target currency in rate');
    }


    return {
      base: base,
      target: target,
    }
  }

  /**
   * Convert TypeScript type to Protobuf message
   * @param request
   * @deprecated use `rateRequest`
   */
  public ratesRequest(request: GetRatesRequest): market_pb.GetRatesRequest {
    const req: market_pb.GetRatesRequest = this.factory('market_pb.GetRatesRequest');

    const pairsList: Pair[] = Array.isArray(request) ? request : request.pairs;

    // the types guarantee it, but a JavaScript caller may pass anything
    if (!Array.isArray(pairsList)) {
      throw new Error('No pairs in rates request');
    }

    pairsList.forEach((pair) => {
      let pairProto = this.pair(pair);
      req.addPairs(pairProto);
    });

    if ('timestamp' in request) {
      req.setTimestamp(request.timestamp instanceof Date ? request.timestamp.getTime() : request.timestamp);
    } else if ('block' in request) {
      req.setBlock(this.blockRef(request.block));
    }

    return req;
  }

  /**
   * Convert TypeScript type to Protobuf message
   * @param request
   */
  public rateRequest(request: GetRateRequest): market_pb.GetRateRequest {
    const req: market_pb.GetRateRequest = this.factory('market_pb.GetRateRequest');

    // the types guarantee it, but a JavaScript caller may pass anything
    if (request == null || request.pair == null) {
      throw new Error('No pair in rate request');
    }
    req.setPair(this.pair(request.pair));

    if ('timestamp' in request) {
      req.setTimestamp(request.timestamp instanceof Date ? request.timestamp.getTime() : request.timestamp);
    } else if ('block' in request) {
      req.setBlock(this.blockRef(request.block));
    }

    return req;
  }

  private blockRef(blockRef: BlockRefAtHeight | BlockRefAtHash): common_pb.BlockRef {
    const blockRefProto: common_pb.BlockRef = this.factory('common_pb.BlockRef');
    blockRefProto.setBlockchain(blockRef.blockchain.valueOf());
    if ('height' in blockRef) {
      blockRefProto.setHeight(blockRef.height);
    } else if ('hash' in blockRef) {
      blockRefProto.setBlockId(blockRef.hash);
    }
    return blockRefProto;
  }

  /**
   * Convert Protobuf message to TypeScript type
   * @deprecated use `rate` with the response of GetRate
   */
  public ratesResponse(): DataMapper<market_pb.GetRatesResponse, GetRatesResponse> {
    const mapRate = this.rate();
    return (value) => value.getRatesList().map(mapRate);
  }

  /**
   * Convert a single Rate Protobuf message to TypeScript type
   */
  public rate(): DataMapper<market_pb.Rate, Rate> {
    return (rate) => {
      const pair: Pair = this.pairResponse(rate);
      let timestamp: Date | undefined = undefined;
      if (rate.getTimestamp() > 0) {
        timestamp = new Date(rate.getTimestamp());
      }
      return {
        base: pair.base,
        target: pair.target,
        rate: rate.getRate(),
        timestamp: timestamp,
      };
    };
  }

  public subscribeRateRequest(request: SubscribeRateRequest): market_pb.SubscribeRateRequest {
    const req: market_pb.SubscribeRateRequest = this.factory('market_pb.SubscribeRateRequest');
    req.setPair(this.pair(request.pair));
    return req;
  }

  public rateSeriesRequest(request: GetRateSeriesRequest): market_pb.GetRateSeriesRequest {
    const req: market_pb.GetRateSeriesRequest = this.factory('market_pb.GetRateSeriesRequest');
    req.setPair(this.pair(request.pair));

    if (request.granularity === "SECOND") {
      req.setGranularity(Granularity.GRANULARITY_SECOND)
    } else if (request.granularity === "MINUTE") {
      req.setGranularity(Granularity.GRANULARITY_MINUTE)
    //@ts-ignore
    } else if (request.granularity === "5_MINUTES" || request.granularity === "FIVE_MINUTES") {
      req.setGranularity(Granularity.GRANULARITY_FIVE_MINUTES)
    //@ts-ignore
    } else if (request.granularity === "15_MINUTES" || request.granularity === "FIFTEEN_MINUTES") {
      req.setGranularity(Granularity.GRANULARITY_FIFTEEN_MINUTES)
    } else if (request.granularity === "HOUR") {
      req.setGranularity(Granularity.GRANULARITY_HOUR)
    } else if (request.granularity === "DAY") {
      req.setGranularity(Granularity.GRANULARITY_DAY)
    } else if (request.granularity === "WEEK") {
      req.setGranularity(Granularity.GRANULARITY_WEEK)
    } else {
      throw new Error(`Unsupported granularity: ${request.granularity}`);
    }
    req.setFromTimestamp(request.from instanceof Date ? request.from.getTime() : request.from);
    req.setToTimestamp(request.to instanceof Date ? request.to.getTime() : request.to);
    return req;
  }

  public rateSeriesResponse(): DataMapper<market_pb.GetRateSeriesResponse, GetRateSeriesResponse> {
    return (value) => {
      let pair: Pair = this.pairResponse(required(value.getPair(), 'pair'));
      let rates: RateAt[] = value.getRatesList().map((protoRate) => {
        return {
          rate: protoRate.getRate(),
          timestamp: new Date(protoRate.getTimestamp()),
        }
      });

      return {
        pair,
        rates
      }
    }
  }
}
