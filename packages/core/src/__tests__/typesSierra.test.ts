import * as field_mask_pb from "google-protobuf/google/protobuf/field_mask_pb";
import * as sierra_message_pb from "../generated/sierra.message_pb";
import * as common_pb from "../generated/common_pb";
import {Blockchain} from "../typesCommon";
import {MessageFactory} from "../typesConvert";
import {ConvertSierra, CostBreakdown, Document, DocumentNotReady, DocumentStatus, GetCostsRequest, Granularity, LogStatus, StatementDetail, StatementFormat, StatementRequest, isDocumentReady, isLogPartClose, isLogPartMessage, isLogPartStart} from "../typesSierra";

describe("groupRequestCount", () => {

    const factory: MessageFactory = (id: string) => {
        throw Error(`Unsupported type ${id}`)
    }
    const converter = new ConvertSierra(factory)

    const count = new sierra_message_pb.RequestCount()
        .setTimestamp(1700000000000)
        .setCount(15);

    test("grouped by service", () => {
        const response = new sierra_message_pb.GroupRequestCount()
            .setService("eth")
            .setCountsList([count]);

        expect(converter.groupRequestCount()(response)).toEqual({
            group: {service: "eth"},
            counts: [{timestamp: new Date(1700000000000), count: 15}],
        });
    });

    test("grouped by project", () => {
        const response = new sierra_message_pb.GroupRequestCount()
            .setProjectId("f3c2b1a0-7e6d-4c5b-8a9f-0e1d2c3b4a59")
            .setCountsList([count]);

        expect(converter.groupRequestCount()(response).group).toEqual({projectId: "f3c2b1a0-7e6d-4c5b-8a9f-0e1d2c3b4a59"});
    });

    test("fails without group", () => {
        const response = new sierra_message_pb.GroupRequestCount()
            .setCountsList([count]);

        expect(() => converter.groupRequestCount()(response)).toThrow("No group in request count");
    });
});

describe("project", () => {

    const factory: MessageFactory = (id: string) => {
        switch (id) {
            case "sierra_message_pb.GetProjectRequest":
                return new sierra_message_pb.GetProjectRequest();
            case "sierra_message_pb.UpdateProjectRequest":
                return new sierra_message_pb.UpdateProjectRequest();
            case "field_mask_pb.FieldMask":
                return new field_mask_pb.FieldMask();
            default:
                throw Error(`Unsupported type ${id}`)
        }
    }
    const converter = new ConvertSierra(factory)

    const ids = {
        orgId: "cafe0000-0000-4000-a000-000000000000",
        projectId: "f3c2b1a0-7e6d-4c5b-8a9f-0e1d2c3b4a59",
    };

    test("get request", () => {
        const result = converter.getProjectRequest(ids);

        expect(result.getOrgId()).toBe(ids.orgId);
        expect(result.getProjectId()).toBe(ids.projectId);
    });

    test("update all fields", () => {
        const result = converter.updateProjectRequest({...ids, name: "New name", description: "New description"});

        expect(result.getOrgId()).toBe(ids.orgId);
        expect(result.getProjectId()).toBe(ids.projectId);
        expect(result.getName()).toBe("New name");
        expect(result.getDescription()).toBe("New description");
        expect(result.getUpdateMask()?.getPathsList()).toEqual(["name", "description"]);
    });

    test("update mask includes only provided fields", () => {
        expect(converter.updateProjectRequest({...ids, name: "New name"}).getUpdateMask()?.getPathsList())
            .toEqual(["name"]);
        expect(converter.updateProjectRequest({...ids, name: undefined, description: "New description"}).getUpdateMask()?.getPathsList())
            .toEqual(["description"]);
    });

    test.each([null, ""])("update erases a value with %j", (value) => {
        const result = converter.updateProjectRequest({...ids, description: value});

        expect(result.getDescription()).toBe("");
        expect(result.getUpdateMask()?.getPathsList()).toEqual(["description"]);
    });

    test("update fails when nothing to update", () => {
        expect(() => converter.updateProjectRequest(ids)).toThrow("Nothing to update");
    });

    test("update survives serialization", () => {
        const request = converter.updateProjectRequest({...ids, name: "New name", description: null});

        const result = sierra_message_pb.UpdateProjectRequest.deserializeBinary(request.serializeBinary());

        expect(result.getProjectId()).toBe(ids.projectId);
        expect(result.getName()).toBe("New name");
        expect(result.getUpdateMask()?.getPathsList()).toEqual(["name", "description"]);
    });

    test("response", () => {
        const response = new sierra_message_pb.Project()
            .setOrgId(ids.orgId)
            .setProjectId(ids.projectId)
            .setName("Test")
            .setDescription("Test project")
            .setCreatedAt(1700000000000);

        expect(converter.project()(response)).toEqual({
            ...ids,
            name: "Test",
            description: "Test project",
            createdAt: new Date(1700000000000),
        });
    });
});

describe("getLogsRequest", () => {

    const factory: MessageFactory = (id: string) => {
        if (id === "sierra_message_pb.GetLogsRequest") {
            return new sierra_message_pb.GetLogsRequest();
        }
        throw Error(`Unsupported type ${id}`)
    }
    const converter = new ConvertSierra(factory)

    test("only org", () => {
        const result = converter.getLogsRequest({orgId: "cafe0000-0000-4000-a000-000000000000"});

        expect(result.getOrgId()).toBe("cafe0000-0000-4000-a000-000000000000");
        expect(result.hasProjectId()).toBeFalsy();
        expect(result.hasTokenId()).toBeFalsy();
        expect(result.hasService()).toBeFalsy();
    });

    test("all filters", () => {
        const result = converter.getLogsRequest({
            orgId: "cafe0000-0000-4000-a000-000000000000",
            projectId: "f3c2b1a0-7e6d-4c5b-8a9f-0e1d2c3b4a59",
            tokenId: "0b1a2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d",
            service: "emerald.blockchain/NativeCall",
        });

        expect(result.getOrgId()).toBe("cafe0000-0000-4000-a000-000000000000");
        expect(result.getProjectId()).toBe("f3c2b1a0-7e6d-4c5b-8a9f-0e1d2c3b4a59");
        expect(result.getTokenId()).toBe("0b1a2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d");
        expect(result.getService()).toBe("emerald.blockchain/NativeCall");
    });
});

describe("logResponse", () => {

    const factory: MessageFactory = (id: string) => {
        throw Error(`Unsupported type ${id}`)
    }
    const converter = new ConvertSierra(factory)

    function response(part: sierra_message_pb.LogResponsePart): sierra_message_pb.LogResponse {
        return new sierra_message_pb.LogResponse()
            .setRequestId("req-1")
            .setTimestamp(1700000000000)
            .setPart(part);
    }

    test("start", () => {
        const start = new sierra_message_pb.LogResponsePart.Start()
            .setOrgId("cafe0000-0000-4000-a000-000000000000")
            .setProjectId("f3c2b1a0-7e6d-4c5b-8a9f-0e1d2c3b4a59")
            .setTokenId("0b1a2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d")
            .setService("emerald.blockchain/NativeCall");

        const result = converter.logResponse()(response(new sierra_message_pb.LogResponsePart().setStart(start)));

        expect(result).toEqual({
            requestId: "req-1",
            timestamp: new Date(1700000000000),
            part: {
                type: "start",
                orgId: "cafe0000-0000-4000-a000-000000000000",
                projectId: "f3c2b1a0-7e6d-4c5b-8a9f-0e1d2c3b4a59",
                tokenId: "0b1a2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d",
                service: "emerald.blockchain/NativeCall",
            },
        });
        expect(isLogPartStart(result.part)).toBeTruthy();
        expect(result.part).not.toHaveProperty("blockchain");
    });

    test("start with blockchain", () => {
        const start = new sierra_message_pb.LogResponsePart.Start()
            .setOrgId("cafe0000-0000-4000-a000-000000000000")
            .setProjectId("f3c2b1a0-7e6d-4c5b-8a9f-0e1d2c3b4a59")
            .setTokenId("0b1a2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d")
            .setService("emerald.blockchain/NativeCall")
            .setBlockchain(common_pb.ChainRef.CHAIN_ETHEREUM);

        const result = converter.logResponse()(response(new sierra_message_pb.LogResponsePart().setStart(start)));

        expect(result.part).toEqual({
            type: "start",
            orgId: "cafe0000-0000-4000-a000-000000000000",
            projectId: "f3c2b1a0-7e6d-4c5b-8a9f-0e1d2c3b4a59",
            tokenId: "0b1a2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d",
            service: "emerald.blockchain/NativeCall",
            blockchain: Blockchain.ETHEREUM,
        });
    });

    test("start with explicitly unspecified blockchain", () => {
        // an optional field set to the default value is still sent, and should be passed as-is
        const start = new sierra_message_pb.LogResponsePart.Start()
            .setService("emerald.auth/Authenticate")
            .setBlockchain(common_pb.ChainRef.CHAIN_UNSPECIFIED);

        const result = converter.logResponse()(response(new sierra_message_pb.LogResponsePart().setStart(start)));

        expect(result.part).toHaveProperty("blockchain", Blockchain.UNSPECIFIED);
    });

    test("ok message", () => {
        const message = new sierra_message_pb.LogResponsePart.Message()
            .setStatus(sierra_message_pb.LogResponsePart.Status.STATUS_OK)
            .setResponseSize(1024);

        const result = converter.logResponse()(response(new sierra_message_pb.LogResponsePart().setMessage(message)));

        expect(result.part).toEqual({
            type: "message",
            status: LogStatus.OK,
            responseSize: 1024,
        });
        expect(isLogPartMessage(result.part)).toBeTruthy();
        expect(result.part).not.toHaveProperty("operation");
    });

    test("message with operation", () => {
        const message = new sierra_message_pb.LogResponsePart.Message()
            .setStatus(sierra_message_pb.LogResponsePart.Status.STATUS_OK)
            .setResponseSize(64)
            .setOperation("eth_getBalance");

        const result = converter.logResponse()(response(new sierra_message_pb.LogResponsePart().setMessage(message)));

        expect(result.part).toEqual({
            type: "message",
            status: LogStatus.OK,
            responseSize: 64,
            operation: "eth_getBalance",
        });
    });

    test("error message", () => {
        const message = new sierra_message_pb.LogResponsePart.Message()
            .setStatus(sierra_message_pb.LogResponsePart.Status.STATUS_ERROR)
            .setErrorMessage("Upstream is not available")
            .setResponseSize(0);

        const result = converter.logResponse()(response(new sierra_message_pb.LogResponsePart().setMessage(message)));

        expect(result.part).toEqual({
            type: "message",
            status: LogStatus.ERROR,
            errorMessage: "Upstream is not available",
            responseSize: 0,
        });
    });

    test("denied message", () => {
        const message = new sierra_message_pb.LogResponsePart.Message()
            .setStatus(sierra_message_pb.LogResponsePart.Status.STATUS_DENIED);

        const result = converter.logResponse()(response(new sierra_message_pb.LogResponsePart().setMessage(message)));

        expect(result.part).toEqual({
            type: "message",
            status: LogStatus.DENIED,
            responseSize: 0,
        });
    });

    test("close", () => {
        const close = new sierra_message_pb.LogResponsePart.Close()
            .setTotalTime(150)
            .setMessageCount(3)
            .setRequestSize(256);

        const result = converter.logResponse()(response(new sierra_message_pb.LogResponsePart().setClose(close)));

        expect(result.part).toEqual({
            type: "close",
            totalTime: 150,
            messageCount: 3,
            requestSize: 256,
        });
        expect(isLogPartClose(result.part)).toBeTruthy();
        expect(isLogPartStart(result.part)).toBeFalsy();
    });

    test("fails without kind", () => {
        expect(() => converter.logResponse()(response(new sierra_message_pb.LogResponsePart()))).toThrow("No kind in log part");
    });

    test("fails without part", () => {
        const empty = new sierra_message_pb.LogResponse()
            .setRequestId("req-1")
            .setTimestamp(1700000000000);

        expect(() => converter.logResponse()(empty)).toThrow("No part in log response");
    });
});

describe("getCostsRequest", () => {

    const factory: MessageFactory = (id: string) => {
        if (id === "sierra_message_pb.GetCostsRequest") {
            return new sierra_message_pb.GetCostsRequest();
        }
        throw Error(`Unsupported type ${id}`)
    }
    const converter = new ConvertSierra(factory)

    test("required fields only", () => {
        const result = converter.getCostsRequest({
            orgId: "cafe0000-0000-4000-a000-000000000000",
            projectId: "f3c2b1a0-7e6d-4c5b-8a9f-0e1d2c3b4a59",
            timestampFrom: new Date(1700000000000),
            granularity: Granularity.HOUR,
        });

        expect(result.getOrgId()).toBe("cafe0000-0000-4000-a000-000000000000");
        expect(result.getProjectId()).toBe("f3c2b1a0-7e6d-4c5b-8a9f-0e1d2c3b4a59");
        expect(result.getTimestampFrom()).toBe(1700000000000);
        expect(result.getTimestampTo()).toBe(0);
        expect(result.getGranularity()).toBe(sierra_message_pb.Granularity.GRANULARITY_HOUR);
        expect(result.getBreakdown()).toBe(sierra_message_pb.CostBreakdown.COST_BREAKDOWN_UNSPECIFIED);
    });

    test("all fields", () => {
        const result = converter.getCostsRequest({
            orgId: "cafe0000-0000-4000-a000-000000000000",
            projectId: "f3c2b1a0-7e6d-4c5b-8a9f-0e1d2c3b4a59",
            timestampFrom: new Date(1700000000000),
            timestampTo: new Date(1700086400000),
            granularity: Granularity.DAY,
            breakdown: CostBreakdown.COMPONENT,
        });

        expect(result.getTimestampTo()).toBe(1700086400000);
        expect(result.getGranularity()).toBe(sierra_message_pb.Granularity.GRANULARITY_DAY);
        expect(result.getBreakdown()).toBe(sierra_message_pb.CostBreakdown.COST_BREAKDOWN_COMPONENT);
    });

    test("granularity finer than an hour is not allowed by the type", () => {
        const request: GetCostsRequest = {
            orgId: "cafe0000-0000-4000-a000-000000000000",
            projectId: "f3c2b1a0-7e6d-4c5b-8a9f-0e1d2c3b4a59",
            timestampFrom: new Date(1700000000000),
            // @ts-expect-error only HOUR, DAY and MONTH are accepted for the costs
            granularity: Granularity.MINUTE,
        };
        expect(request.granularity).toBe(Granularity.MINUTE);
    });

    test("granularity matches the protobuf", () => {
        expect(Granularity.FIVE_MINUTES.valueOf()).toBe(sierra_message_pb.Granularity.GRANULARITY_5_MINUTES);
        expect(Granularity.FIFTEEN_MINUTES.valueOf()).toBe(sierra_message_pb.Granularity.GRANULARITY_15_MINUTES);
    });

    test("breakdown matches the protobuf", () => {
        expect(CostBreakdown.UNSPECIFIED.valueOf()).toBe(sierra_message_pb.CostBreakdown.COST_BREAKDOWN_UNSPECIFIED);
        expect(CostBreakdown.METHOD.valueOf()).toBe(sierra_message_pb.CostBreakdown.COST_BREAKDOWN_METHOD);
        expect(CostBreakdown.COMPONENT.valueOf()).toBe(sierra_message_pb.CostBreakdown.COST_BREAKDOWN_COMPONENT);
    });
});

describe("costSeries", () => {

    const factory: MessageFactory = (id: string) => {
        throw Error(`Unsupported type ${id}`)
    }
    const converter = new ConvertSierra(factory)

    const projectId = "f3c2b1a0-7e6d-4c5b-8a9f-0e1d2c3b4a59";

    test("per project", () => {
        const response = new sierra_message_pb.CostSeries()
            .setProjectId(projectId)
            .setCurrency("USD")
            .setCostsList([
                new sierra_message_pb.Cost().setTimestamp(1700000000000).setAmount(-1.25),
                new sierra_message_pb.Cost().setTimestamp(1700003600000).setAmount(0),
            ]);

        expect(converter.costSeries()(response)).toEqual({
            projectId,
            currency: "USD",
            costs: [
                {timestamp: new Date(1700000000000), amount: -1.25},
                {timestamp: new Date(1700003600000), amount: 0},
            ],
        });
    });

    test("per method", () => {
        const response = new sierra_message_pb.CostSeries()
            .setProjectId(projectId)
            .setCurrency("EUR")
            .setMethod("emerald.blockchain/NativeCall")
            .setCostsList([
                new sierra_message_pb.Cost().setTimestamp(1700000000000).setAmount(-0.5),
            ]);

        expect(converter.costSeries()(response)).toEqual({
            projectId,
            currency: "EUR",
            method: "emerald.blockchain/NativeCall",
            costs: [
                {timestamp: new Date(1700000000000), amount: -0.5},
            ],
        });
    });

    test("per component includes quantity, even when zero", () => {
        const response = new sierra_message_pb.CostSeries()
            .setProjectId(projectId)
            .setCurrency("USD")
            .setMethod("emerald.market/GetRates")
            .setMeasurement("usage:rates")
            .setCostsList([
                new sierra_message_pb.Cost().setTimestamp(1700000000000).setQuantity(120).setAmount(-0.12),
                new sierra_message_pb.Cost().setTimestamp(1700003600000).setQuantity(0).setAmount(0),
            ]);

        expect(converter.costSeries()(response)).toEqual({
            projectId,
            currency: "USD",
            method: "emerald.market/GetRates",
            measurement: "usage:rates",
            costs: [
                {timestamp: new Date(1700000000000), quantity: 120, amount: -0.12},
                {timestamp: new Date(1700003600000), quantity: 0, amount: 0},
            ],
        });
    });

    test("no costs", () => {
        const response = new sierra_message_pb.CostSeries()
            .setProjectId(projectId)
            .setCurrency("USD");

        expect(converter.costSeries()(response).costs).toEqual([]);
    });
});

describe("orgBilling", () => {

    const factory: MessageFactory = (id: string) => {
        if (id === "sierra_message_pb.GetOrgBillingRequest") {
            return new sierra_message_pb.GetOrgBillingRequest();
        }
        throw Error(`Unsupported type ${id}`)
    }
    const converter = new ConvertSierra(factory)

    const orgId = "cafe0000-0000-4000-a000-000000000000";

    test("request", () => {
        expect(converter.getOrgBillingRequest({orgId}).getOrgId()).toBe(orgId);
    });

    test("full price", () => {
        const response = new sierra_message_pb.OrgBilling()
            .setOrgId(orgId);

        expect(converter.orgBilling()(response)).toEqual({orgId});
    });

    test("discount without an end", () => {
        const response = new sierra_message_pb.OrgBilling()
            .setOrgId(orgId)
            .setDiscount(new sierra_message_pb.Discount().setRate(0.8));

        expect(converter.orgBilling()(response)).toEqual({
            orgId,
            discount: {rate: 0.8},
        });
    });

    test("free of charge until a date", () => {
        const response = new sierra_message_pb.OrgBilling()
            .setOrgId(orgId)
            .setDiscount(new sierra_message_pb.Discount().setRate(0).setExpiresAt(1700000000000));

        expect(converter.orgBilling()(response)).toEqual({
            orgId,
            discount: {rate: 0, expiresAt: new Date(1700000000000)},
        });
    });

    test("with billing details", () => {
        const response = new sierra_message_pb.OrgBilling()
            .setOrgId(orgId)
            .setDetails(new sierra_message_pb.BillingDetails()
                .setLegalName("Test Inc.")
                .setEmail("billing@example.com")
                .setAddress(new sierra_message_pb.PostalAddress()
                    .setLinesList(["1 Main St", "Suite 2"])
                    .setCity("Springfield")
                    .setPostalCode("12345")
                    .setCountry("US")
                )
            );

        expect(converter.orgBilling()(response)).toEqual({
            orgId,
            details: {
                legalName: "Test Inc.",
                email: "billing@example.com",
                address: {
                    lines: ["1 Main St", "Suite 2"],
                    city: "Springfield",
                    postalCode: "12345",
                    country: "US",
                },
            },
        });
    });

    test("empty billing details", () => {
        const response = new sierra_message_pb.OrgBilling()
            .setOrgId(orgId)
            .setDetails(new sierra_message_pb.BillingDetails());

        expect(converter.orgBilling()(response)).toEqual({orgId, details: {}});
    });
});

describe("projectBilling", () => {

    const factory: MessageFactory = (id: string) => {
        if (id === "sierra_message_pb.GetProjectBillingRequest") {
            return new sierra_message_pb.GetProjectBillingRequest();
        }
        throw Error(`Unsupported type ${id}`)
    }
    const converter = new ConvertSierra(factory)

    const orgId = "cafe0000-0000-4000-a000-000000000000";
    const projectId = "f3c2b1a0-7e6d-4c5b-8a9f-0e1d2c3b4a59";

    test("request", () => {
        const result = converter.getProjectBillingRequest({orgId, projectId});

        expect(result.getOrgId()).toBe(orgId);
        expect(result.getProjectId()).toBe(projectId);
    });

    test("no budget", () => {
        const response = new sierra_message_pb.ProjectBilling()
            .setOrgId(orgId)
            .setProjectId(projectId)
            .setCurrency("EUR");

        expect(converter.projectBilling()(response)).toEqual({orgId, projectId, currency: "EUR"});
    });

    test("with a budget", () => {
        const response = new sierra_message_pb.ProjectBilling()
            .setOrgId(orgId)
            .setProjectId(projectId)
            .setCurrency("USD")
            .setDailyBudget(25.5);

        expect(converter.projectBilling()(response).dailyBudget).toBe(25.5);
    });

    test("zero budget is a budget", () => {
        const response = new sierra_message_pb.ProjectBilling()
            .setOrgId(orgId)
            .setProjectId(projectId)
            .setCurrency("USD")
            .setDailyBudget(0);

        expect(converter.projectBilling()(response)).toHaveProperty("dailyBudget", 0);
    });
});

describe("balance", () => {

    const factory: MessageFactory = (id: string) => {
        if (id === "sierra_message_pb.GetBalanceRequest") {
            return new sierra_message_pb.GetBalanceRequest();
        }
        throw Error(`Unsupported type ${id}`)
    }
    const converter = new ConvertSierra(factory)

    const orgId = "cafe0000-0000-4000-a000-000000000000";
    const projectId = "f3c2b1a0-7e6d-4c5b-8a9f-0e1d2c3b4a59";

    test("request", () => {
        const result = converter.getBalanceRequest({orgId, projectId});

        expect(result.getOrgId()).toBe(orgId);
        expect(result.getProjectId()).toBe(projectId);
    });

    test("all fields", () => {
        const response = new sierra_message_pb.Balance()
            .setProjectId(projectId)
            .setSettled(new sierra_message_pb.Money().setAmount(12.5).setCurrency("USD"))
            .setSettledThrough(1700000000000)
            .setUpdatedAt(1700000123000);

        expect(converter.balance()(response)).toEqual({
            projectId,
            settled: {amount: 12.5, currency: "USD"},
            settledThrough: new Date(1700000000000),
            updatedAt: new Date(1700000123000),
        });
    });

    test("negative balance without an update time", () => {
        const response = new sierra_message_pb.Balance()
            .setProjectId(projectId)
            .setSettled(new sierra_message_pb.Money().setAmount(-3.75).setCurrency("EUR"))
            .setSettledThrough(1700000000000);

        expect(converter.balance()(response)).toEqual({
            projectId,
            settled: {amount: -3.75, currency: "EUR"},
            settledThrough: new Date(1700000000000),
        });
    });

    test("fails without settled amount", () => {
        const response = new sierra_message_pb.Balance()
            .setProjectId(projectId)
            .setSettledThrough(1700000000000);

        expect(() => converter.balance()(response)).toThrow("No settled in balance");
    });
});

describe("accountHistory", () => {

    const factory: MessageFactory = (id: string) => {
        if (id === "sierra_message_pb.GetAccountHistoryRequest") {
            return new sierra_message_pb.GetAccountHistoryRequest();
        }
        throw Error(`Unsupported type ${id}`)
    }
    const converter = new ConvertSierra(factory)

    const orgId = "cafe0000-0000-4000-a000-000000000000";
    const projectId = "f3c2b1a0-7e6d-4c5b-8a9f-0e1d2c3b4a59";

    function usd(amount: number): sierra_message_pb.Money {
        return new sierra_message_pb.Money().setAmount(amount).setCurrency("USD");
    }

    test("request with required fields only", () => {
        const result = converter.getAccountHistoryRequest({
            orgId,
            projectId,
            timestampFrom: new Date(1700000000000),
        });

        expect(result.getOrgId()).toBe(orgId);
        expect(result.getProjectId()).toBe(projectId);
        expect(result.getTimestampFrom()).toBe(1700000000000);
        expect(result.getTimestampTo()).toBe(0);
    });

    test("request with the end", () => {
        const result = converter.getAccountHistoryRequest({
            orgId,
            projectId,
            timestampFrom: new Date(1700000000000),
            timestampTo: new Date(1700604800000),
        });

        expect(result.getTimestampTo()).toBe(1700604800000);
    });

    test("day with movements", () => {
        const response = new sierra_message_pb.AccountHistoryDay()
            .setTimestamp(1699920000000)
            .setCharged(usd(-4.2))
            .setAdjusted(usd(1))
            .setPaid(usd(50))
            .setBalance(usd(46.8));

        expect(converter.accountHistoryDay()(response)).toEqual({
            timestamp: new Date(1699920000000),
            charged: {amount: -4.2, currency: "USD"},
            adjusted: {amount: 1, currency: "USD"},
            paid: {amount: 50, currency: "USD"},
            balance: {amount: 46.8, currency: "USD"},
        });
    });

    test("day when nothing happened", () => {
        const response = new sierra_message_pb.AccountHistoryDay()
            .setTimestamp(1699920000000)
            .setCharged(usd(0))
            .setAdjusted(usd(0))
            .setPaid(usd(0))
            .setBalance(usd(0));

        expect(converter.accountHistoryDay()(response)).toEqual({
            timestamp: new Date(1699920000000),
            charged: {amount: 0, currency: "USD"},
            adjusted: {amount: 0, currency: "USD"},
            paid: {amount: 0, currency: "USD"},
            balance: {amount: 0, currency: "USD"},
        });
    });

    test.each(["charged", "adjusted", "paid", "balance"])("fails without %s", (field) => {
        const response = new sierra_message_pb.AccountHistoryDay()
            .setTimestamp(1699920000000)
            .setCharged(usd(0))
            .setAdjusted(usd(0))
            .setPaid(usd(0))
            .setBalance(usd(0));
        switch (field) {
            case "charged": response.clearCharged(); break;
            case "adjusted": response.clearAdjusted(); break;
            case "paid": response.clearPaid(); break;
            case "balance": response.clearBalance(); break;
        }

        expect(() => converter.accountHistoryDay()(response)).toThrow(`No ${field} in account history day`);
    });
});

describe("requestDocumentRequest", () => {

    const factory: MessageFactory = (id: string) => {
        switch (id) {
            case "sierra_message_pb.RequestDocumentRequest": return new sierra_message_pb.RequestDocumentRequest();
            case "sierra_message_pb.StatementRequest": return new sierra_message_pb.StatementRequest();
            case "sierra_message_pb.StatementUsage": return new sierra_message_pb.StatementUsage();
            case "sierra_message_pb.StatementPayment": return new sierra_message_pb.StatementPayment();
        }
        throw Error(`Unsupported type ${id}`)
    }
    const converter = new ConvertSierra(factory)

    const orgId = "cafe0000-0000-4000-a000-000000000000";
    const projectId = "f3c2b1a0-7e6d-4c5b-8a9f-0e1d2c3b4a59";

    test("usage statement with required fields only", () => {
        const result = converter.requestDocumentRequest({
            orgId,
            projectId,
            statement: {
                timestampFrom: new Date(1700000000000),
                format: StatementFormat.CSV,
                kind: {type: "usage", granularity: Granularity.DAY},
            },
        });

        expect(result.getOrgId()).toBe(orgId);
        expect(result.getProjectId()).toBe(projectId);
        const statement = result.getStatement()!;
        expect(statement.getTimestampFrom()).toBe(1700000000000);
        expect(statement.getTimestampTo()).toBe(0);
        expect(statement.getFormat()).toBe(sierra_message_pb.StatementFormat.STATEMENT_FORMAT_CSV);
        expect(statement.getStatementTypeCase()).toBe(sierra_message_pb.StatementRequest.StatementTypeCase.REQUEST_USAGE);
        expect(statement.getRequestUsage()!.getGranularity()).toBe(sierra_message_pb.Granularity.GRANULARITY_DAY);
        expect(statement.getRequestUsage()!.getDetail()).toBe(sierra_message_pb.StatementDetail.STATEMENT_DETAIL_UNSPECIFIED);
    });

    test("usage statement with all fields", () => {
        const result = converter.requestDocumentRequest({
            orgId,
            projectId,
            statement: {
                timestampFrom: new Date(1700000000000),
                timestampTo: new Date(1702592000000),
                format: StatementFormat.PDF,
                kind: {type: "usage", granularity: Granularity.WEEK, detail: StatementDetail.METRIC},
            },
        });

        const statement = result.getStatement()!;
        expect(statement.getTimestampTo()).toBe(1702592000000);
        expect(statement.getFormat()).toBe(sierra_message_pb.StatementFormat.STATEMENT_FORMAT_PDF);
        expect(statement.getRequestUsage()!.getGranularity()).toBe(sierra_message_pb.Granularity.GRANULARITY_WEEK);
        expect(statement.getRequestUsage()!.getDetail()).toBe(sierra_message_pb.StatementDetail.STATEMENT_DETAIL_METRIC);
    });

    test("payments statement selects the type even though its message is empty", () => {
        const result = converter.requestDocumentRequest({
            orgId,
            projectId,
            statement: {
                timestampFrom: new Date(1700000000000),
                format: StatementFormat.CSV,
                kind: {type: "payments"},
            },
        });

        const statement = result.getStatement()!;
        expect(statement.getStatementTypeCase()).toBe(sierra_message_pb.StatementRequest.StatementTypeCase.REQUEST_PAYMENTS);
        expect(statement.hasRequestPayments()).toBe(true);
        expect(statement.hasRequestUsage()).toBe(false);
    });

    test("fails for an unknown statement type", () => {
        const request = {
            timestampFrom: new Date(1700000000000),
            format: StatementFormat.CSV,
            kind: {type: "invoice"},
        } as unknown as StatementRequest;

        expect(() => converter.requestDocumentRequest({orgId, projectId, statement: request}))
            .toThrow("Unsupported statement type: invoice");
    });

    test("granularity other than a day, week or month is not allowed by the type", () => {
        const request: StatementRequest = {
            timestampFrom: new Date(1700000000000),
            format: StatementFormat.CSV,
            // @ts-expect-error only DAY, WEEK and MONTH are accepted for a statement
            kind: {type: "usage", granularity: Granularity.HOUR},
        };
        expect(request.kind.type).toBe("usage");
    });

    test("format matches the protobuf", () => {
        expect(StatementFormat.PDF.valueOf()).toBe(sierra_message_pb.StatementFormat.STATEMENT_FORMAT_PDF);
        expect(StatementFormat.CSV.valueOf()).toBe(sierra_message_pb.StatementFormat.STATEMENT_FORMAT_CSV);
    });

    test("detail matches the protobuf", () => {
        expect(StatementDetail.UNSPECIFIED.valueOf()).toBe(sierra_message_pb.StatementDetail.STATEMENT_DETAIL_UNSPECIFIED);
        expect(StatementDetail.SERVICE.valueOf()).toBe(sierra_message_pb.StatementDetail.STATEMENT_DETAIL_SERVICE);
        expect(StatementDetail.METHOD.valueOf()).toBe(sierra_message_pb.StatementDetail.STATEMENT_DETAIL_METHOD);
        expect(StatementDetail.METRIC.valueOf()).toBe(sierra_message_pb.StatementDetail.STATEMENT_DETAIL_METRIC);
    });
});

describe("listDocumentsRequest", () => {

    const factory: MessageFactory = (id: string) => {
        if (id === "sierra_message_pb.ListDocumentsRequest") {
            return new sierra_message_pb.ListDocumentsRequest();
        }
        throw Error(`Unsupported type ${id}`)
    }
    const converter = new ConvertSierra(factory)

    const orgId = "cafe0000-0000-4000-a000-000000000000";
    const projectId = "f3c2b1a0-7e6d-4c5b-8a9f-0e1d2c3b4a59";

    test("required fields only", () => {
        const result = converter.listDocumentsRequest({orgId, projectId});

        expect(result.getOrgId()).toBe(orgId);
        expect(result.getProjectId()).toBe(projectId);
        expect(result.getTimestampFrom()).toBe(0);
        expect(result.getTimestampTo()).toBe(0);
        expect(result.getCursor()).toBe("");
        expect(result.getLimit()).toBe(0);
    });

    test("all fields", () => {
        const result = converter.listDocumentsRequest({
            orgId,
            projectId,
            timestampFrom: new Date(1700000000000),
            timestampTo: new Date(1702592000000),
            cursor: "0d0c0000-0000-4000-a000-000000000001",
            limit: 20,
        });

        expect(result.getTimestampFrom()).toBe(1700000000000);
        expect(result.getTimestampTo()).toBe(1702592000000);
        expect(result.getCursor()).toBe("0d0c0000-0000-4000-a000-000000000001");
        expect(result.getLimit()).toBe(20);
    });
});

describe("getDocumentRequest and downloadDocumentRequest", () => {

    const factory: MessageFactory = (id: string) => {
        switch (id) {
            case "sierra_message_pb.GetDocumentRequest": return new sierra_message_pb.GetDocumentRequest();
            case "sierra_message_pb.DownloadDocumentRequest": return new sierra_message_pb.DownloadDocumentRequest();
        }
        throw Error(`Unsupported type ${id}`)
    }
    const converter = new ConvertSierra(factory)

    const orgId = "cafe0000-0000-4000-a000-000000000000";
    const documentId = "0d0c0000-0000-4000-a000-000000000001";

    test("get", () => {
        const result = converter.getDocumentRequest({orgId, documentId});

        expect(result.getOrgId()).toBe(orgId);
        expect(result.getDocumentId()).toBe(documentId);
    });

    test("download", () => {
        const result = converter.downloadDocumentRequest({orgId, documentId});

        expect(result.getOrgId()).toBe(orgId);
        expect(result.getDocumentId()).toBe(documentId);
    });
});

describe("document", () => {

    const factory: MessageFactory = (id: string) => {
        throw Error(`Unsupported type ${id}`)
    }
    const converter = new ConvertSierra(factory)

    const orgId = "cafe0000-0000-4000-a000-000000000000";
    const projectId = "f3c2b1a0-7e6d-4c5b-8a9f-0e1d2c3b4a59";
    const documentId = "0d0c0000-0000-4000-a000-000000000001";

    function base(): sierra_message_pb.Document {
        return new sierra_message_pb.Document()
            .setDocumentId(documentId)
            .setOrgId(orgId)
            .setProjectId(projectId)
            .setIssuedAt(1700000000000);
    }

    test("pending without meta", () => {
        const response = base()
            .setStatus(sierra_message_pb.DocumentStatus.DOCUMENT_STATUS_PENDING);

        expect(converter.document()(response)).toEqual({
            documentId,
            orgId,
            projectId,
            issuedAt: new Date(1700000000000),
            status: DocumentStatus.PENDING,
            meta: {},
        });
    });

    test("ready statement", () => {
        const response = base()
            .setTitle("Usage Statement")
            .setStatus(sierra_message_pb.DocumentStatus.DOCUMENT_STATUS_READY)
            .setContentType("text/csv")
            .setSize(2048)
            .setMeta(new sierra_message_pb.DocumentMeta()
                .setPeriodFrom(1700000000000)
                .setPeriodTo(1702592000000));

        expect(converter.document()(response)).toEqual({
            documentId,
            title: "Usage Statement",
            orgId,
            projectId,
            issuedAt: new Date(1700000000000),
            status: DocumentStatus.READY,
            contentType: "text/csv",
            size: 2048,
            meta: {
                periodFrom: new Date(1700000000000),
                periodTo: new Date(1702592000000),
            },
        });
    });

    test("file fields are ignored until it's ready", () => {
        const response = base()
            .setStatus(sierra_message_pb.DocumentStatus.DOCUMENT_STATUS_FAILED)
            .setContentType("text/csv")
            .setSize(0);

        const result = converter.document()(response);
        expect(result.status).toBe(DocumentStatus.FAILED);
        expect(result).not.toHaveProperty("contentType");
        expect(result).not.toHaveProperty("size");
    });

    test("receipt with a total and a payment", () => {
        const response = base()
            .setTitle("RCPT-2026-000042")
            .setStatus(sierra_message_pb.DocumentStatus.DOCUMENT_STATUS_READY)
            .setContentType("application/pdf")
            .setSize(10240)
            .setMeta(new sierra_message_pb.DocumentMeta()
                .setTotal(new sierra_message_pb.Money().setAmount(50).setCurrency("USD"))
                .setAt(1700000123000)
                .setPaymentId("pay_123"));

        expect(converter.document()(response).meta).toEqual({
            total: {amount: 50, currency: "USD"},
            at: new Date(1700000123000),
            paymentId: "pay_123",
        });
    });

    test("zero values in meta are kept because they are explicitly set", () => {
        const response = base()
            .setStatus(sierra_message_pb.DocumentStatus.DOCUMENT_STATUS_READY)
            .setMeta(new sierra_message_pb.DocumentMeta()
                .setTotal(new sierra_message_pb.Money().setAmount(0).setCurrency("USD"))
                .setPeriodFrom(0)
                .setPeriodTo(0)
                .setAt(0)
                .setPaymentId(""));

        expect(converter.document()(response).meta).toEqual({
            total: {amount: 0, currency: "USD"},
            periodFrom: new Date(0),
            periodTo: new Date(0),
            at: new Date(0),
            paymentId: "",
        });
    });

    test("ready keeps an empty content type and a zero size as the server sent them", () => {
        const response = base()
            .setStatus(sierra_message_pb.DocumentStatus.DOCUMENT_STATUS_READY);

        expect(converter.document()(response)).toEqual({
            documentId,
            orgId,
            projectId,
            issuedAt: new Date(1700000000000),
            status: DocumentStatus.READY,
            contentType: "",
            size: 0,
            meta: {},
        });
    });

    test.each([
        [sierra_message_pb.DocumentStatus.DOCUMENT_STATUS_UNSPECIFIED, false],
        [sierra_message_pb.DocumentStatus.DOCUMENT_STATUS_PENDING, false],
        [sierra_message_pb.DocumentStatus.DOCUMENT_STATUS_READY, true],
        [sierra_message_pb.DocumentStatus.DOCUMENT_STATUS_FAILED, false],
    ])("isDocumentReady for status %s is %s", (status, ready) => {
        const document = converter.document()(base().setStatus(status).setContentType("text/csv").setSize(10));

        expect(isDocumentReady(document)).toBe(ready);
    });

    test("file fields are available only on a ready document by the type", () => {
        const document: Document = converter.document()(base()
            .setStatus(sierra_message_pb.DocumentStatus.DOCUMENT_STATUS_READY)
            .setContentType("text/csv")
            .setSize(10));

        if (isDocumentReady(document)) {
            expect(document.contentType).toBe("text/csv");
            expect(document.size).toBe(10);
        } else {
            // @ts-expect-error a document that is not ready has no file
            expect(document.size).toBeUndefined();
        }

        const notReady: DocumentNotReady = {
            documentId,
            orgId,
            projectId,
            issuedAt: new Date(1700000000000),
            meta: {},
            // @ts-expect-error a document with a file is a DocumentReady
            status: DocumentStatus.READY,
        };
        expect(notReady.status).toBe(DocumentStatus.READY);
    });

    test("status matches the protobuf", () => {
        expect(DocumentStatus.UNSPECIFIED.valueOf()).toBe(sierra_message_pb.DocumentStatus.DOCUMENT_STATUS_UNSPECIFIED);
        expect(DocumentStatus.PENDING.valueOf()).toBe(sierra_message_pb.DocumentStatus.DOCUMENT_STATUS_PENDING);
        expect(DocumentStatus.READY.valueOf()).toBe(sierra_message_pb.DocumentStatus.DOCUMENT_STATUS_READY);
        expect(DocumentStatus.FAILED.valueOf()).toBe(sierra_message_pb.DocumentStatus.DOCUMENT_STATUS_FAILED);
    });
});

describe("downloadLink", () => {

    const factory: MessageFactory = (id: string) => {
        throw Error(`Unsupported type ${id}`)
    }
    const converter = new ConvertSierra(factory)

    test("all fields", () => {
        const response = new sierra_message_pb.DownloadLink()
            .setUrl("https://example.com/doc.csv?sig=abc")
            .setExpiresAt(1700000600000)
            .setContentType("text/csv");

        expect(converter.downloadLink()(response)).toEqual({
            url: "https://example.com/doc.csv?sig=abc",
            expiresAt: new Date(1700000600000),
            contentType: "text/csv",
        });
    });
});
