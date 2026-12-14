import * as common_pb from "../generated/common_pb";
import * as market_pb from "../generated/market_pb";
import {MessageFactory} from "../typesConvert";
import {ConvertMarket} from "../typesMarket";
import {Blockchain} from "../typesCommon";

describe("pairResponse", () => {

    const factory: MessageFactory = (id: string) => {
        throw Error(`Unsupported type ${id}`)
    }
    const converter = new ConvertMarket(factory)

    test("base currency pair", () => {
        const rate = new market_pb.Rate()
            .setBase("ETH")
            .setTarget("USD");

        expect(converter.pairResponse(rate)).toEqual({base: "ETH", target: "USD"});
    });

    test("erc20 target", () => {
        const erc20 = new common_pb.Erc20Asset()
            .setChain(common_pb.ChainRef.CHAIN_ETHEREUM)
            .setContractAddress("0xdac17f958d2ee523a2206206994597c13d831ec7");
        const rate = new market_pb.Rate()
            .setBase("USD")
            .setErc20Target(erc20);

        expect(converter.pairResponse(rate)).toEqual({
            base: "USD",
            target: {blockchain: common_pb.ChainRef.CHAIN_ETHEREUM, contractAddress: "0xdac17f958d2ee523a2206206994597c13d831ec7"},
        });
    });

    test("fails without base currency", () => {
        const rate = new market_pb.Rate()
            .setTarget("USD");

        expect(() => converter.pairResponse(rate)).toThrow("No base currency in rate");
    });

    test("fails without target currency", () => {
        const rate = new market_pb.Rate()
            .setBase("ETH");

        expect(() => converter.pairResponse(rate)).toThrow("No target currency in rate");
    });
});

describe("ratesRequest", () => {

    const factory: MessageFactory = (id: string) => {
        switch (id) {
            case 'market_pb.GetRatesRequest':
                return new market_pb.GetRatesRequest();
            case 'market_pb.Pair':
                return new market_pb.Pair();
            default:
                throw Error(`Unsupported type ${id}`);
        }
    }
    const converter = new ConvertMarket(factory)

    test("list of pairs", () => {
        const act = converter.ratesRequest([{base: "ETH", target: "USD"}]);

        expect(act.getPairsList().length).toBe(1);
        expect(act.getPairsList()[0].getBase()).toBe("ETH");
        expect(act.getPairsList()[0].getTarget()).toBe("USD");
    });

    test("object with pairs", () => {
        const act = converter.ratesRequest({pairs: [{base: "ETH", target: "USD"}, {base: "BTC", target: "EUR"}]});

        expect(act.getPairsList().length).toBe(2);
        expect(act.getPairsList()[1].getBase()).toBe("BTC");
    });

    test("pairs at timestamp", () => {
        const act = converter.ratesRequest({timestamp: new Date(1700000000000), pairs: [{base: "ETH", target: "USD"}]});

        expect(act.getPairsList().length).toBe(1);
        expect(act.getTimestamp()).toBe(1700000000000);
    });

    test("fails without pairs", () => {
        // possible only when called from JavaScript, or with a type cast
        expect(() => converter.ratesRequest({} as never)).toThrow("No pairs in rates request");
    });
});

describe("rateRequest", () => {

    const factory: MessageFactory = (id: string) => {
        switch (id) {
            case 'market_pb.GetRateRequest':
                return new market_pb.GetRateRequest();
            case 'market_pb.Pair':
                return new market_pb.Pair();
            case 'common_pb.BlockRef':
                return new common_pb.BlockRef();
            case 'common_pb.Erc20Asset':
                return new common_pb.Erc20Asset();
            default:
                throw Error(`Unsupported type ${id}`);
        }
    }
    const converter = new ConvertMarket(factory)

    test("latest", () => {
        const act = converter.rateRequest({pair: {base: "ETH", target: "USD"}});

        expect(act.getPair()?.getBase()).toBe("ETH");
        expect(act.getPair()?.getTarget()).toBe("USD");
        expect(act.getAtRefTypeCase()).toBe(market_pb.GetRateRequest.AtRefTypeCase.AT_REF_TYPE_NOT_SET);
    });

    test("at timestamp as date", () => {
        const act = converter.rateRequest({pair: {base: "ETH", target: "USD"}, timestamp: new Date(1700000000000)});

        expect(act.getTimestamp()).toBe(1700000000000);
    });

    test("at timestamp as number", () => {
        const act = converter.rateRequest({pair: {base: "ETH", target: "USD"}, timestamp: 1700000000000});

        expect(act.getTimestamp()).toBe(1700000000000);
    });

    test("at block height", () => {
        const act = converter.rateRequest({
            pair: {base: "ETH", target: "USD"},
            block: {blockchain: Blockchain.ETHEREUM, height: 18000000},
        });

        expect(act.getBlock()?.getBlockchain()).toBe(common_pb.ChainRef.CHAIN_ETHEREUM);
        expect(act.getBlock()?.getHeight()).toBe(18000000);
    });

    test("erc20 base", () => {
        const act = converter.rateRequest({
            pair: {
                base: {blockchain: Blockchain.ETHEREUM, contractAddress: "0xdac17f958d2ee523a2206206994597c13d831ec7"},
                target: "USD",
            },
        });

        expect(act.getPair()?.getErc20Base()?.getContractAddress()).toBe("0xdac17f958d2ee523a2206206994597c13d831ec7");
        expect(act.getPair()?.getTarget()).toBe("USD");
    });

    test("fails without pair", () => {
        // possible only when called from JavaScript, or with a type cast
        expect(() => converter.rateRequest({} as never)).toThrow("No pair in rate request");
    });
});

describe("rateSeriesResponse", () => {

    const factory: MessageFactory = (id: string) => {
        throw Error(`Unsupported type ${id}`)
    }
    const converter = new ConvertMarket(factory)

    test("converts", () => {
        const response = new market_pb.GetRateSeriesResponse()
            .setPair(new market_pb.Pair().setBase("ETH").setTarget("USD"))
            .setRatesList([new market_pb.RateAt().setRate("3000.50").setTimestamp(1700000000000)]);

        expect(converter.rateSeriesResponse()(response)).toEqual({
            pair: {base: "ETH", target: "USD"},
            rates: [{rate: "3000.50", timestamp: new Date(1700000000000)}],
        });
    });

    test("fails without pair", () => {
        const response = new market_pb.GetRateSeriesResponse()
            .setRatesList([new market_pb.RateAt().setRate("3000.50").setTimestamp(1700000000000)]);

        expect(() => converter.rateSeriesResponse()(response)).toThrow("Invalid response: no pair");
    });
});

describe("subscribeRateRequest", () => {

    const factory: MessageFactory = (id: string) => {
        switch (id) {
            case "market_pb.SubscribeRateRequest":
                return new market_pb.SubscribeRateRequest();
            case "market_pb.Pair":
                return new market_pb.Pair();
            default:
                throw Error(`Unsupported type ${id}`)
        }
    }
    const converter = new ConvertMarket(factory)

    test("converts", () => {
        const act = converter.subscribeRateRequest({pair: {base: "ETH", target: "USD"}});

        expect(act.getPair()?.getBase()).toBe("ETH");
        expect(act.getPair()?.getTarget()).toBe("USD");
    });
});

describe("rate", () => {

    const factory: MessageFactory = (id: string) => {
        throw Error(`Unsupported type ${id}`)
    }
    const converter = new ConvertMarket(factory)

    test("converts with timestamp", () => {
        const rate = new market_pb.Rate()
            .setBase("ETH")
            .setTarget("USD")
            .setRate("3000.50")
            .setTimestamp(1700000000000);

        expect(converter.rate()(rate)).toEqual({
            base: "ETH",
            target: "USD",
            rate: "3000.50",
            timestamp: new Date(1700000000000),
        });
    });

    test("converts without timestamp", () => {
        const rate = new market_pb.Rate()
            .setBase("ETH")
            .setTarget("USD")
            .setRate("3000.50");

        expect(converter.rate()(rate)).toEqual({
            base: "ETH",
            target: "USD",
            rate: "3000.50",
            timestamp: undefined,
        });
    });
});
