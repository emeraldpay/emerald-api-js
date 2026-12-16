import {Publisher, publishToPromise, readOnce, sierra} from "@emeraldpay/api";
import {WebChannel, callPromise, callStream} from "../channel";
import {CredentialsContext} from "../credentials";
import * as sierra_rpc from '../generated/SierraServiceClientPb';
import {classFactory} from "./Factory";

/**
 * Billing of a project, as seen by a customer.
 */
export class SierraBillingClient {
    readonly client: sierra_rpc.BillingClient;
    readonly channel: WebChannel;
    readonly retries: number;

    private readonly convert = new sierra.ConvertSierra(classFactory);

    constructor(hostname: string, channel: WebChannel, credentials: CredentialsContext, retries = 3) {
        this.client = new sierra_rpc.BillingClient(hostname, null, credentials.options);
        this.channel = channel;
        this.retries = retries;
    }

    /**
     * What the project costs over time, one series per project, or split by method or component when a breakdown is requested.
     * A recent cost may change until its hour is settled.
     */
    public getCosts(request: sierra.GetCostsRequest): Publisher<sierra.CostSeries> {
        const req = this.convert.getCostsRequest(request);
        const mapper = this.convert.costSeries();

        const call = callStream(this.client.getCosts.bind(this.client), mapper);
        return readOnce(this.channel, call, req, this.retries);
    }

    /**
     * The terms of the organization, which apply to every project of it, such as the current discount.
     */
    public getOrgBilling(request: sierra.GetOrgBillingRequest): Promise<sierra.OrgBilling> {
        const req = this.convert.getOrgBillingRequest(request);
        const mapper = this.convert.orgBilling();

        const call = callPromise(this.client.getOrgBilling.bind(this.client), mapper);
        return publishToPromise(readOnce(this.channel, call, req, this.retries));
    }

    /**
     * The terms of the project, such as its currency and daily budget.
     */
    public getProjectBilling(request: sierra.GetProjectBillingRequest): Promise<sierra.ProjectBilling> {
        const req = this.convert.getProjectBillingRequest(request);
        const mapper = this.convert.projectBilling();

        const call = callPromise(this.client.getProjectBilling.bind(this.client), mapper);
        return publishToPromise(readOnce(this.channel, call, req, this.retries));
    }

    /**
     * The current balance of the project: the sum of its ledger, and the moment up to which the usage is charged into it.
     */
    public getBalance(request: sierra.GetBalanceRequest): Promise<sierra.Balance> {
        const req = this.convert.getBalanceRequest(request);
        const mapper = this.convert.balance();

        const call = callPromise(this.client.getBalance.bind(this.client), mapper);
        return publishToPromise(readOnce(this.channel, call, req, this.retries));
    }

    /**
     * The account of the project day by day: what was charged, adjusted and paid, and the balance at the end of each UTC day.
     */
    public getAccountHistory(request: sierra.GetAccountHistoryRequest): Publisher<sierra.AccountHistoryDay> {
        const req = this.convert.getAccountHistoryRequest(request);
        const mapper = this.convert.accountHistoryDay();

        const call = callStream(this.client.getAccountHistory.bind(this.client), mapper);
        return readOnce(this.channel, call, req, this.retries);
    }

    /**
     * Starts making a document, such as a statement over a period. It answers at once with the document as `PENDING`,
     * and it takes a while until it's `READY` (see `getDocument`).
     *
     * Fails with `INVALID_ARGUMENT` when nothing of the period is known yet, and with `UNIMPLEMENTED` for a PDF.
     */
    public requestDocument(request: sierra.RequestDocumentRequest): Promise<sierra.Document> {
        const req = this.convert.requestDocumentRequest(request);
        const mapper = this.convert.document();

        const call = callPromise(this.client.requestDocument.bind(this.client), mapper);
        // retries are allowed, because the server gives the same document for the same request while it's pending or
        // ready. NOTE: without `timestampTo` the period ends at what is known by then, so a retry may still make a new one
        return publishToPromise(readOnce(this.channel, call, req, this.retries));
    }

    /**
     * The documents issued for the project, such as invoices, receipts and statements, newest first.
     * Returns at most one page; to get the next one, pass the `documentId` of the last received document as the `cursor`.
     */
    public listDocuments(request: sierra.ListDocumentsRequest): Publisher<sierra.Document> {
        const req = this.convert.listDocumentsRequest(request);
        const mapper = this.convert.document();

        const call = callStream(this.client.listDocuments.bind(this.client), mapper);
        return readOnce(this.channel, call, req, this.retries);
    }

    /**
     * A single document, to check whether it's `READY` to be downloaded.
     */
    public getDocument(request: sierra.GetDocumentRequest): Promise<sierra.Document> {
        const req = this.convert.getDocumentRequest(request);
        const mapper = this.convert.document();

        const call = callPromise(this.client.getDocument.bind(this.client), mapper);
        return publishToPromise(readOnce(this.channel, call, req, this.retries));
    }

    /**
     * A short-lived link to the file of a `READY` document. Fails with `FAILED_PRECONDITION` for a document that is
     * pending or failed.
     */
    public downloadDocument(request: sierra.DownloadDocumentRequest): Promise<sierra.DownloadLink> {
        const req = this.convert.downloadDocumentRequest(request);
        const mapper = this.convert.downloadLink();

        const call = callPromise(this.client.downloadDocument.bind(this.client), mapper);
        return publishToPromise(readOnce(this.channel, call, req, this.retries));
    }

}
