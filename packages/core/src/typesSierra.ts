import * as sierra_message_pb from './generated/sierra.message_pb';
import { DataMapper } from './Publisher';
import { Blockchain, UUID } from "./typesCommon";
import { MessageFactory } from './typesConvert';

export interface Project {
  orgId: UUID;
  projectId: UUID;
  name: string;
  description: string;
  createdAt: Date;
}

export interface Org {
  orgId: UUID;
  name: UUID;
  description: string;
  createdAt: Date;
}

export interface CreateProjectRequest {
  orgId: UUID;
  name: string;
  description: string;
}

export interface CreateProjectResponse {
  projectId: UUID;
}

export interface ListProjectsRequest {
  orgId: UUID;
}

/**
 * Request for a single project.
 */
export interface GetProjectRequest {
  /**
   * Organization the project belongs to.
   */
  orgId: UUID;
  projectId: UUID;
}

/**
 * Request to update an existing project.
 *
 * Only the fields that are set (i.e., not `undefined`) are updated, all other fields keep their current values.
 * To erase a stored value set it to `null` (an empty string erases it as well).
 * At least one field to update must be provided.
 */
export interface UpdateProjectRequest {
  /**
   * Organization the project belongs to. It only identifies the project and cannot be changed.
   */
  orgId: UUID;
  /**
   * The project to update.
   */
  projectId: UUID;
  /**
   * New name of the project.
   */
  name?: string | null;
  /**
   * New description of the project.
   */
  description?: string | null;
}

export interface GetOrgRequest {
  orgId: UUID;
}

export enum Granularity {
  UNSPECIFIED = 0,
  SECOND = 1,
  MINUTE = 2,
  HOUR = 3,
  DAY = 4,
  WEEK = 5,
  MONTH = 6,
  FIVE_MINUTES = 7,
  FIFTEEN_MINUTES = 8,
}

export enum GroupBy {
  UNSPECIFIED = 0,
  SERVICE = 1,
  PROJECT = 2,
}

export interface GetRequestCountRequest {
  orgId: UUID;
  timestampFrom?: Date;
  timestampTo?: Date;
  projectIds?: UUID[];
  services?: string[];
  granularity?: Granularity;
  groupBy?: GroupBy;
}

export interface RequestCount {
  timestamp: Date;
  count: number;
}

export interface GroupService {
  service: string;
}

export interface GroupProjectId {
  projectId: UUID;
}

export interface GroupRequestCount {
  group: GroupService | GroupProjectId;
  counts: RequestCount[];
}

export interface GetTokenStatRequest {
  orgId: UUID;
  tokenIds?: UUID[];
}

export interface TokenStat {
  tokenId: UUID;
  lastTimestamp: Date;
}

/**
 * Filter for a subscription to the request logs.
 */
export interface GetLogsRequest {
  /**
   * Organization to get logs for.
   */
  orgId: UUID;
  /**
   * Project filter. Not set means all the projects in the organization.
   */
  projectId?: UUID;
  /**
   * Token filter. Not set means all the tokens. When set, the `projectId` is required.
   */
  tokenId?: UUID;
  /**
   * Service filter, as a full method name (ex. `emerald.blockchain/NativeCall`) or a namespace (ex. `emerald.blockchain`).
   * Not set means all the services.
   */
  service?: string;
}

/**
 * Status of a response sent by the server for a logged request.
 */
export enum LogStatus {
  OK = 0,
  DENIED = 1,
  ERROR = 2,
}

/**
 * Sent at the beginning of a request, with the basic info about the request.
 */
export interface LogPartStart {
  type: 'start';
  orgId: UUID;
  projectId: UUID;
  tokenId: UUID;
  /**
   * Full service name, ex. `emerald.blockchain/NativeCall`
   */
  service: string;
  /**
   * Blockchain the request was made for. Not set if the service is not related to a specific blockchain.
   */
  blockchain?: Blockchain;
}

/**
 * Sent when the server sends a response message for the request.
 */
export interface LogPartMessage {
  type: 'message';
  status: LogStatus;
  /**
   * Human-readable error description, set only when the status is an error.
   */
  errorMessage?: string;
  /**
   * Size of the response in bytes.
   */
  responseSize: number;
  /**
   * An operation in the service call, ex. a JSON RPC method name (`eth_getBalance`) for `emerald.blockchain/NativeCall`.
   * Not set if the service doesn't have operations.
   */
  operation?: string;
}

/**
 * Sent when the request is finished.
 */
export interface LogPartClose {
  type: 'close';
  /**
   * Total time of the request in milliseconds.
   */
  totalTime: number;
  /**
   * Number of messages sent by the server for this request (not counting the start and close parts).
   * May be zero if the request was dropped before processing.
   */
  messageCount: number;
  /**
   * Total size of the request in bytes.
   */
  requestSize: number;
}

export type LogPart = LogPartStart | LogPartMessage | LogPartClose;

/**
 * A single event of a request log. A request typically produces `start -> message* -> close` events
 * sharing the same `requestId`, though some of them may be dropped when the request volume is high.
 */
export interface LogResponse {
  requestId: string;
  /**
   * Time when the event happened on the server.
   */
  timestamp: Date;
  part: LogPart;
}

/**
 * How a cost series is split. Every series always belongs to a single project.
 */
export enum CostBreakdown {
  /**
   * One series per project.
   */
  UNSPECIFIED = 0,
  /**
   * One series per project and method.
   */
  METHOD = 1,
  /**
   * One series per project, method and measurement, which is the level a price is set at.
   */
  COMPONENT = 2,
}

/**
 * The granularity accepted for the costs. Anything finer than an hour is rejected by the server with
 * `INVALID_ARGUMENT`, because an hour is the smallest period a charge exists for.
 */
export type CostGranularity = Granularity.HOUR | Granularity.DAY | Granularity.MONTH;

/**
 * Request for the costs of a project over time.
 * The costs are based on the latest rating of each hour, so a recent cost may change until its hour is settled.
 */
export interface GetCostsRequest {
  orgId: UUID;
  projectId: UUID;
  /**
   * Beginning of the period, inclusive. Rounded down to the hour by the server.
   */
  timestampFrom: Date;
  /**
   * End of the period, exclusive. Rounded up to the hour by the server. Not set means now.
   */
  timestampTo?: Date;
  /**
   * Size of each period in the series.
   */
  granularity: CostGranularity;
  /**
   * How to split the series. Not set means one series per project.
   */
  breakdown?: CostBreakdown;
}

/**
 * Cost of a single period of a series.
 */
export interface Cost {
  /**
   * Beginning of the period.
   */
  timestamp: Date;
  /**
   * The priced quantity. Set only for a series broken down by `COMPONENT` (i.e., the series has a `measurement`).
   */
  quantity?: number;
  /**
   * What the project is charged for the period, in the currency of the series.
   * It's the list price at the organization's rate and the currency's exchange rate. For a settled hour these
   * are the rates it was settled at, and for an hour not settled yet, the rates in effect now.
   *
   * NOTE: It's a floating point value intended for display, the exact figures are kept by the accounting.
   */
  amount: number;
}

/**
 * Costs of a project over time, split further when a breakdown is requested.
 */
export interface CostSeries {
  projectId: UUID;
  /**
   * ISO 4217 currency of every `amount` in the series, which is the project's currency. Ex. `USD`.
   */
  currency: string;
  /**
   * The method of the series. Set when the breakdown is `METHOD` or `COMPONENT`.
   */
  method?: string;
  /**
   * The measurement of the series, ex. `response` or `usage:rates`. Set when the breakdown is `COMPONENT`.
   */
  measurement?: string;
  /**
   * One per period of the requested granularity, in order, including the periods with zero cost.
   */
  costs: Cost[];
}

export interface GetOrgBillingRequest {
  orgId: UUID;
}

/**
 * The rate an organization is charged at now.
 */
export interface Discount {
  /**
   * The fraction of the list price paid: `0.8` is twenty percent off, `0` is free of charge.
   */
  rate: number;
  /**
   * When the discount ends. Not set means it has no end.
   */
  expiresAt?: Date;
}

export interface PostalAddress {
  lines: string[];
  city?: string;
  region?: string;
  postalCode?: string;
  /**
   * ISO 3166-1 alpha-2 country code, ex. `US`.
   */
  country?: string;
}

/**
 * Who is invoiced, and where the documents go.
 */
export interface BillingDetails {
  /**
   * The name the documents are issued to.
   */
  legalName?: string;
  /**
   * Where the documents are sent.
   */
  email?: string;
  address?: PostalAddress;
  /**
   * VAT or an equivalent, as the tax authority spells it.
   */
  taxId?: string;
}

/**
 * The terms of an organization. What is agreed with the customer applies to every project of it.
 */
export interface OrgBilling {
  orgId: UUID;
  /**
   * The discount in effect now. Not set means the full price.
   */
  discount?: Discount;
  /**
   * NOTE: not implemented on the server yet, so it's never set for now.
   */
  details?: BillingDetails;
}

export interface GetProjectBillingRequest {
  orgId: UUID;
  projectId: UUID;
}

/**
 * The terms of a project.
 */
export interface ProjectBilling {
  projectId: UUID;
  orgId: UUID;
  /**
   * ISO 4217 currency the project is charged and paid in, ex. `USD`. It's set when the project is created and never changes.
   */
  currency: string;
  /**
   * The most the project may spend in a UTC day, in the project's `currency` at list price, before it's disabled until
   * the day ends.
   * Not set means no budget.
   */
  dailyBudget?: number;
}

/**
 * A sum of money.
 */
export interface Money {
  /**
   * Negative is what the project owes or was charged.
   *
   * NOTE: It's a floating point value intended for display, the exact figures are kept by the accounting.
   */
  amount: number;
  /**
   * ISO 4217 currency code, ex. `USD`.
   */
  currency: string;
}

export interface GetBalanceRequest {
  orgId: UUID;
  projectId: UUID;
}

/**
 * The balance of a project.
 */
export interface Balance {
  projectId: UUID;
  /**
   * The sum of the ledger: what was paid minus what was charged, in the project's currency.
   * Negative means the project owes.
   *
   * It's recalculated as new usage data comes in, and may be amended later even for the same `settledThrough`.
   * In rare cases late data may take up to 72 hours to be included.
   */
  settled: Money;
  /**
   * The hour up to which all the usage is charged into `settled`. The usage after it is not included.
   */
  settledThrough: Date;
  /**
   * When the balance was last updated. Not set when the server doesn't provide it.
   */
  updatedAt?: Date;
}

/**
 * Request for the account history of a project, one item per UTC day.
 */
export interface GetAccountHistoryRequest {
  orgId: UUID;
  projectId: UUID;
  /**
   * Beginning of the period, inclusive. Rounded down to the UTC day by the server.
   */
  timestampFrom: Date;
  /**
   * End of the period, exclusive. Rounded up to the UTC day by the server. Not set means now.
   */
  timestampTo?: Date;
}

/**
 * One day of a project's account: what it was charged, what it paid, and the balance at the end of the day.
 *
 * Amounts are counted on the day the money moved, so a correction of an earlier hour counts on the day it was posted.
 * Days when nothing happened are included, with zero amounts.
 */
export interface AccountHistoryDay {
  /**
   * Start of the UTC day.
   */
  timestamp: Date;
  /**
   * Usage charged that day, including corrections of earlier hours.
   */
  charged: Money;
  /**
   * Money moved by an operator that day, can be either sign.
   */
  adjusted: Money;
  /**
   * Payments credited that day, zero or positive.
   */
  paid: Money;
  /**
   * The balance at the end of the day, in the project's currency.
   */
  balance: Money;
}

/**
 * The file format of a statement.
 */
export enum StatementFormat {
  /**
   * NOTE: not implemented on the server yet, it answers `UNIMPLEMENTED` for now.
   */
  PDF = 1,
  /**
   * RFC 4180 with a header row. The amounts are not rounded, and there are no totals.
   */
  CSV = 2,
}

/**
 * How the costs of a period are split in a usage statement.
 */
export enum StatementDetail {
  /**
   * One row per period, a period with no usage included.
   */
  UNSPECIFIED = 0,
  /**
   * One row per period and API service, ex. `emerald.Blockchain`.
   */
  SERVICE = 1,
  /**
   * One row per period and method, ex. `/emerald.Blockchain/NativeCall`.
   */
  METHOD = 2,
  /**
   * One row per period, method and measurement, with the priced quantity, which is the level a price is set at.
   */
  METRIC = 3,
}

/**
 * The granularity accepted for a usage statement, in UTC. Anything else is rejected by the server with `INVALID_ARGUMENT`.
 */
export type StatementGranularity = Granularity.DAY | Granularity.WEEK | Granularity.MONTH;

/**
 * A statement of what the project was charged for its usage: only the settled hours, at the rate each was settled at,
 * including the amendments. The period of the statement ends where the settled hours end.
 */
export interface StatementUsage {
  type: 'usage';
  /**
   * Size of each row's period. A row is labelled by the first day of its calendar period as `yyyy-MM-dd`: a Monday for
   * a `WEEK` (ISO weeks), the 1st for a `MONTH`. The first and the last rows may cover only a part of their period.
   */
  granularity: StatementGranularity;
  /**
   * How to split the costs of each period. Not set means one row per period.
   */
  detail?: StatementDetail;
}

/**
 * A statement of the payments, bonuses and other adjustments of the project, by the day the money moved.
 * The period of the statement ends at the last whole hour that ended at least 5 minutes ago, when an entry is final.
 */
export interface StatementPayments {
  type: 'payments';
}

export type StatementType = StatementUsage | StatementPayments;

/**
 * A statement over a period of at most 3 years. Any period can be requested, and the statement ends where what is known ends.
 */
export interface StatementRequest {
  /**
   * Beginning of the period, inclusive. Rounded down to the hour by the server.
   */
  timestampFrom: Date;
  /**
   * End of the period, exclusive. Rounded up to the hour by the server. Not set means now.
   */
  timestampTo?: Date;
  format: StatementFormat;
  /**
   * What the statement is about: the usage, or the payments.
   */
  kind: StatementType;
}

/**
 * Request to make a document.
 *
 * The period is first cut at what is known, and the `meta.periodTo` of the returned document says where it ends.
 * Two requests for the same thing, with the same period after the cut, give the same document while it's pending or ready.
 * A request made later, when more is known, covers more and makes a new document.
 */
export interface RequestDocumentRequest {
  orgId: UUID;
  projectId: UUID;
  statement: StatementRequest;
}

/**
 * Request for the documents issued for a project, newest first, paged by a cursor.
 */
export interface ListDocumentsRequest {
  orgId: UUID;
  projectId: UUID;
  /**
   * Only the documents issued at or after it.
   */
  timestampFrom?: Date;
  /**
   * Only the documents issued before it. Not set means now.
   */
  timestampTo?: Date;
  /**
   * The `documentId` of the last document already received, to get the next page. Not set starts from the newest.
   */
  cursor?: UUID;
  /**
   * The most documents to return. The server's default is 50, and it allows at most 100.
   */
  limit?: number;
}

export interface GetDocumentRequest {
  orgId: UUID;
  documentId: UUID;
}

export interface DownloadDocumentRequest {
  orgId: UUID;
  documentId: UUID;
}

export enum DocumentStatus {
  UNSPECIFIED = 0,
  /**
   * Being made, and the file is not there yet.
   */
  PENDING = 1,
  /**
   * The file can be downloaded.
   */
  READY = 2,
  /**
   * Could not be made. Request it again.
   */
  FAILED = 3,
}

/**
 * The figures of a document that can be shown without opening it. Each is set only when the document has it:
 * an invoice has a period and a total, a statement has a period and no total, a receipt has a moment and a payment,
 * and a receipt of a failed charge has no total at all.
 */
export interface DocumentMeta {
  /**
   * The amount on the document, in the project's currency.
   */
  total?: Money;
  /**
   * Beginning of the period the document covers, inclusive.
   */
  periodFrom?: Date;
  /**
   * End of the period the document covers, exclusive.
   */
  periodTo?: Date;
  /**
   * The moment the document is about, when it's about one.
   */
  at?: Date;
  /**
   * The payment the document is about.
   */
  paymentId?: string;
}

/**
 * The fields every document has, whether its file is made or not.
 */
interface DocumentBase {
  documentId: UUID;
  /**
   * Ex. the public id printed on an invoice, like `INV-2026-000123`, or the kind of the report.
   */
  title?: string;
  orgId: UUID;
  /**
   * The project the document is for. Two projects of one organization get separate documents.
   */
  projectId: UUID;
  /**
   * When the document was requested. It doesn't change when the document is made, so a list ordered by it stays in order.
   */
  issuedAt: Date;
  meta: DocumentMeta;
}

/**
 * A document whose file is made and can be downloaded with `downloadDocument`.
 */
export interface DocumentReady extends DocumentBase {
  status: DocumentStatus.READY;
  /**
   * MIME type of the file, ex. `application/pdf`.
   */
  contentType: string;
  /**
   * Size of the file in bytes.
   */
  size: number;
}

/**
 * A document that has no file to download: it's still being made (`PENDING`), or it could not be made (`FAILED`).
 */
export interface DocumentNotReady extends DocumentBase {
  status: Exclude<DocumentStatus, DocumentStatus.READY>;
}

/**
 * A document issued to the customer, such as an invoice, a receipt or a statement. It never changes once issued.
 * Check the `status`, or use `isDocumentReady`, to tell whether it has a file.
 */
export type Document = DocumentReady | DocumentNotReady;

/**
 * Where to download the file of a document from. The link is only for the caller, and it expires.
 */
export interface DownloadLink {
  url: string;
  /**
   * When the link stops working.
   */
  expiresAt: Date;
  /**
   * MIME type of the file, ex. `application/pdf`.
   */
  contentType: string;
}

export function isLogPartStart(part: LogPart): part is LogPartStart {
  return part.type === 'start';
}

export function isLogPartMessage(part: LogPart): part is LogPartMessage {
  return part.type === 'message';
}

export function isLogPartClose(part: LogPart): part is LogPartClose {
  return part.type === 'close';
}

export function isDocumentReady(document: Document): document is DocumentReady {
  return document.status === DocumentStatus.READY;
}

export class ConvertSierra {
  private readonly factory: MessageFactory;

  constructor(factory: MessageFactory) {
    this.factory = factory;
  }

  public createProjectRequest(request: CreateProjectRequest): sierra_message_pb.CreateProjectRequest {
    const result: sierra_message_pb.CreateProjectRequest = this.factory('sierra_message_pb.CreateProjectRequest');
    result.setOrgId(request.orgId);
    result.setName(request.name);
    result.setDescription(request.description);
    return result;
  }

  public listProjectsRequest(request: ListProjectsRequest): sierra_message_pb.ListProjectsRequest {
    const result: sierra_message_pb.ListProjectsRequest = this.factory('sierra_message_pb.ListProjectsRequest');
    result.setOrgId(request.orgId);
    return result;
  }

  public getProjectRequest(request: GetProjectRequest): sierra_message_pb.GetProjectRequest {
    const result: sierra_message_pb.GetProjectRequest = this.factory('sierra_message_pb.GetProjectRequest');
    result.setOrgId(request.orgId);
    result.setProjectId(request.projectId);
    return result;
  }

  /**
   * @throws Error if there are no fields to update
   */
  public updateProjectRequest(request: UpdateProjectRequest): sierra_message_pb.UpdateProjectRequest {
    const result: sierra_message_pb.UpdateProjectRequest = this.factory('sierra_message_pb.UpdateProjectRequest');
    result.setOrgId(request.orgId);
    result.setProjectId(request.projectId);

    // The paths are the field names as defined in the protobuf, not the JS names
    const paths: string[] = [];
    if (request.name !== undefined) {
      paths.push('name');
      result.setName(request.name ?? '');
    }
    if (request.description !== undefined) {
      paths.push('description');
      result.setDescription(request.description ?? '');
    }
    if (paths.length === 0) {
      throw new Error('Nothing to update. Specify at least one field to update');
    }

    const mask = this.factory('field_mask_pb.FieldMask');
    mask.setPathsList(paths);
    result.setUpdateMask(mask);

    return result;
  }

  public getOrgRequest(request: GetOrgRequest): sierra_message_pb.GetOrgRequest {
    const result: sierra_message_pb.GetOrgRequest = this.factory('sierra_message_pb.GetOrgRequest');
    result.setOrgId(request.orgId);
    return result;
  }

  public getRequestCountRequest(request: GetRequestCountRequest): sierra_message_pb.GetRequestCountRequest {
    const result: sierra_message_pb.GetRequestCountRequest = this.factory('sierra_message_pb.GetRequestCountRequest');
    result.setOrgId(request.orgId)
    if (request.timestampFrom) {
      result.setTimestampFrom(request.timestampFrom.getTime());
    }
    if (request.timestampTo) {
      result.setTimestampTo(request.timestampTo.getTime())
    }
    if (request.projectIds) {
      result.setProjectIdsList(request.projectIds)
    }
    if (request.services) {
      result.setServicesList(request.services)
    }
    if (request.granularity) {
      result.setGranularity(request.granularity.valueOf())
    }
    if (request.groupBy) {
      result.setGroupBy(request.groupBy.valueOf());
    }
    return result;
  }

  public project(): DataMapper<sierra_message_pb.Project, Project> {
    return (response) => ({
      orgId: response.getOrgId(),
      projectId: response.getProjectId(),
      name: response.getName(),
      description: response.getDescription(),
      createdAt: new Date(response.getCreatedAt()),
    });
  }

  public org(): DataMapper<sierra_message_pb.Org, Org> {
    return (response) => ({
      orgId: response.getOrgId(),
      name: response.getName(),
      description: response.getDescription(),
      createdAt: new Date(response.getCreatedAt()),
    });
  }

  public requestCount(): DataMapper<sierra_message_pb.RequestCount, RequestCount> {
    return (response) => ({
      timestamp: new Date(response.getTimestamp()),
      count: response.getCount(),
    });
  }

  public groupRequestCount(): DataMapper<sierra_message_pb.GroupRequestCount, GroupRequestCount> {
    return (response) => {
      let group: GroupService | GroupProjectId;
      if (response.hasService()) {
        group = {
          service: response.getService(),
        };
      } else if (response.hasProjectId()) {
        group = {
          projectId: response.getProjectId(),
        };
      } else {
        throw new Error('No group in request count');
      }
      return {
        group: group,
        counts: response.getCountsList().map(this.requestCount()),
      };
    };
  }

  public getTokenStatRequest(request: GetTokenStatRequest): sierra_message_pb.GetTokenStatRequest {
    const result: sierra_message_pb.GetTokenStatRequest = this.factory('sierra_message_pb.GetTokenStatRequest');
    result.setOrgId(request.orgId);
    if (request.tokenIds) {
      result.setTokenIdsList(request.tokenIds);
    }
    return result;
  }

  public tokenStat(): DataMapper<sierra_message_pb.TokenStat, TokenStat> {
    return (response) => {
      return {
        tokenId: response.getTokenId(),
        lastTimestamp: new Date(response.getLastTimestamp()),
      };
    };
  }

  public getLogsRequest(request: GetLogsRequest): sierra_message_pb.GetLogsRequest {
    const result: sierra_message_pb.GetLogsRequest = this.factory('sierra_message_pb.GetLogsRequest');
    result.setOrgId(request.orgId);
    if (request.projectId) {
      result.setProjectId(request.projectId);
    }
    if (request.tokenId) {
      result.setTokenId(request.tokenId);
    }
    if (request.service) {
      result.setService(request.service);
    }
    return result;
  }

  public logPart(): DataMapper<sierra_message_pb.LogResponsePart, LogPart> {
    return (response) => {
      const start = response.getStart();
      if (start) {
        const result: LogPartStart = {
          type: 'start',
          orgId: start.getOrgId(),
          projectId: start.getProjectId(),
          tokenId: start.getTokenId(),
          service: start.getService(),
        };
        const blockchain = start.getBlockchain();
        if (start.hasBlockchain() && blockchain !== undefined) {
          result.blockchain = blockchain.valueOf();
        }
        return result;
      }
      const message = response.getMessage();
      if (message) {
        const result: LogPartMessage = {
          type: 'message',
          status: message.getStatus().valueOf(),
          responseSize: message.getResponseSize(),
        };
        if (message.hasErrorMessage()) {
          result.errorMessage = message.getErrorMessage();
        }
        if (message.hasOperation()) {
          result.operation = message.getOperation();
        }
        return result;
      }
      const close = response.getClose();
      if (close) {
        return {
          type: 'close',
          totalTime: close.getTotalTime(),
          messageCount: close.getMessageCount(),
          requestSize: close.getRequestSize(),
        };
      }
      throw new Error('No kind in log part');
    };
  }

  public logResponse(): DataMapper<sierra_message_pb.LogResponse, LogResponse> {
    return (response) => {
      const part = response.getPart();
      if (!part) {
        throw new Error('No part in log response');
      }
      return {
        requestId: response.getRequestId(),
        timestamp: new Date(response.getTimestamp()),
        part: this.logPart()(part),
      };
    };
  }

  public getCostsRequest(request: GetCostsRequest): sierra_message_pb.GetCostsRequest {
    const result: sierra_message_pb.GetCostsRequest = this.factory('sierra_message_pb.GetCostsRequest');
    result.setOrgId(request.orgId);
    result.setProjectId(request.projectId);
    result.setTimestampFrom(request.timestampFrom.getTime());
    if (request.timestampTo) {
      result.setTimestampTo(request.timestampTo.getTime());
    }
    result.setGranularity(request.granularity.valueOf());
    if (request.breakdown) {
      result.setBreakdown(request.breakdown.valueOf());
    }
    return result;
  }

  /**
   * @param withQuantity `true` for a series that has a quantity in its costs, i.e. the one broken down by component.
   *  The quantity cannot be checked on the cost itself, because zero is a valid quantity.
   */
  public cost(withQuantity: boolean): DataMapper<sierra_message_pb.Cost, Cost> {
    return (response) => {
      const result: Cost = {
        timestamp: new Date(response.getTimestamp()),
        amount: response.getAmount(),
      };
      if (withQuantity) {
        result.quantity = response.getQuantity();
      }
      return result;
    };
  }

  public costSeries(): DataMapper<sierra_message_pb.CostSeries, CostSeries> {
    return (response) => {
      // proto3 strings have no presence, so an empty string means the field is not set
      const method = response.getMethod();
      const measurement = response.getMeasurement();
      const result: CostSeries = {
        projectId: response.getProjectId(),
        currency: response.getCurrency(),
        costs: response.getCostsList().map(this.cost(measurement.length > 0)),
      };
      if (method.length > 0) {
        result.method = method;
      }
      if (measurement.length > 0) {
        result.measurement = measurement;
      }
      return result;
    };
  }

  public getOrgBillingRequest(request: GetOrgBillingRequest): sierra_message_pb.GetOrgBillingRequest {
    const result: sierra_message_pb.GetOrgBillingRequest = this.factory('sierra_message_pb.GetOrgBillingRequest');
    result.setOrgId(request.orgId);
    return result;
  }

  public discount(): DataMapper<sierra_message_pb.Discount, Discount> {
    return (response) => {
      const result: Discount = {
        rate: response.getRate(),
      };
      const expiresAt = response.getExpiresAt();
      // zero means no end
      if (expiresAt > 0) {
        result.expiresAt = new Date(expiresAt);
      }
      return result;
    };
  }

  public postalAddress(): DataMapper<sierra_message_pb.PostalAddress, PostalAddress> {
    return (response) => {
      const result: PostalAddress = {
        lines: response.getLinesList(),
      };
      setIfNotEmpty(result, 'city', response.getCity());
      setIfNotEmpty(result, 'region', response.getRegion());
      setIfNotEmpty(result, 'postalCode', response.getPostalCode());
      setIfNotEmpty(result, 'country', response.getCountry());
      return result;
    };
  }

  public billingDetails(): DataMapper<sierra_message_pb.BillingDetails, BillingDetails> {
    return (response) => {
      const result: BillingDetails = {};
      setIfNotEmpty(result, 'legalName', response.getLegalName());
      setIfNotEmpty(result, 'email', response.getEmail());
      const address = response.getAddress();
      if (address) {
        result.address = this.postalAddress()(address);
      }
      setIfNotEmpty(result, 'taxId', response.getTaxId());
      return result;
    };
  }

  public orgBilling(): DataMapper<sierra_message_pb.OrgBilling, OrgBilling> {
    return (response) => {
      const result: OrgBilling = {
        orgId: response.getOrgId(),
      };
      const discount = response.getDiscount();
      if (discount) {
        result.discount = this.discount()(discount);
      }
      const details = response.getDetails();
      if (details) {
        result.details = this.billingDetails()(details);
      }
      return result;
    };
  }

  public getProjectBillingRequest(request: GetProjectBillingRequest): sierra_message_pb.GetProjectBillingRequest {
    const result: sierra_message_pb.GetProjectBillingRequest = this.factory('sierra_message_pb.GetProjectBillingRequest');
    result.setOrgId(request.orgId);
    result.setProjectId(request.projectId);
    return result;
  }

  public projectBilling(): DataMapper<sierra_message_pb.ProjectBilling, ProjectBilling> {
    return (response) => {
      const result: ProjectBilling = {
        projectId: response.getProjectId(),
        orgId: response.getOrgId(),
        currency: response.getCurrency(),
      };
      // an `optional` field, so zero is a valid budget, and only an absent one means no budget
      if (response.hasDailyBudget()) {
        result.dailyBudget = response.getDailyBudget();
      }
      return result;
    };
  }

  public money(): DataMapper<sierra_message_pb.Money, Money> {
    return (response) => ({
      amount: response.getAmount(),
      currency: response.getCurrency(),
    });
  }

  public getBalanceRequest(request: GetBalanceRequest): sierra_message_pb.GetBalanceRequest {
    const result: sierra_message_pb.GetBalanceRequest = this.factory('sierra_message_pb.GetBalanceRequest');
    result.setOrgId(request.orgId);
    result.setProjectId(request.projectId);
    return result;
  }

  public balance(): DataMapper<sierra_message_pb.Balance, Balance> {
    return (response) => {
      const result: Balance = {
        projectId: response.getProjectId(),
        settled: this.requiredMoney(response.getSettled(), 'settled', 'balance'),
        settledThrough: new Date(response.getSettledThrough()),
      };
      const updatedAt = response.getUpdatedAt();
      // zero means not provided
      if (updatedAt > 0) {
        result.updatedAt = new Date(updatedAt);
      }
      return result;
    };
  }

  public getAccountHistoryRequest(request: GetAccountHistoryRequest): sierra_message_pb.GetAccountHistoryRequest {
    const result: sierra_message_pb.GetAccountHistoryRequest = this.factory('sierra_message_pb.GetAccountHistoryRequest');
    result.setOrgId(request.orgId);
    result.setProjectId(request.projectId);
    result.setTimestampFrom(request.timestampFrom.getTime());
    if (request.timestampTo) {
      result.setTimestampTo(request.timestampTo.getTime());
    }
    return result;
  }

  public accountHistoryDay(): DataMapper<sierra_message_pb.AccountHistoryDay, AccountHistoryDay> {
    return (response) => ({
      timestamp: new Date(response.getTimestamp()),
      charged: this.requiredMoney(response.getCharged(), 'charged', 'account history day'),
      adjusted: this.requiredMoney(response.getAdjusted(), 'adjusted', 'account history day'),
      paid: this.requiredMoney(response.getPaid(), 'paid', 'account history day'),
      balance: this.requiredMoney(response.getBalance(), 'balance', 'account history day'),
    });
  }

  public statementRequest(request: StatementRequest): sierra_message_pb.StatementRequest {
    const result: sierra_message_pb.StatementRequest = this.factory('sierra_message_pb.StatementRequest');
    result.setTimestampFrom(request.timestampFrom.getTime());
    if (request.timestampTo) {
      result.setTimestampTo(request.timestampTo.getTime());
    }
    result.setFormat(request.format.valueOf());
    const statement = request.kind;
    switch (statement.type) {
      case 'usage': {
        const usage: sierra_message_pb.StatementUsage = this.factory('sierra_message_pb.StatementUsage');
        usage.setGranularity(statement.granularity.valueOf());
        if (statement.detail) {
          usage.setDetail(statement.detail.valueOf());
        }
        result.setRequestUsage(usage);
        break;
      }
      case 'payments':
        // the message is empty, but it still has to be set to select the type of the statement
        result.setRequestPayments(this.factory('sierra_message_pb.StatementPayment'));
        break;
      default:
        // unreachable with a valid type, but protects JS users from sending a statement of no type
        throw new Error(`Unsupported statement type: ${(statement as { type: unknown }).type}`);
    }
    return result;
  }

  public requestDocumentRequest(request: RequestDocumentRequest): sierra_message_pb.RequestDocumentRequest {
    const result: sierra_message_pb.RequestDocumentRequest = this.factory('sierra_message_pb.RequestDocumentRequest');
    result.setOrgId(request.orgId);
    result.setProjectId(request.projectId);
    result.setStatement(this.statementRequest(request.statement));
    return result;
  }

  public listDocumentsRequest(request: ListDocumentsRequest): sierra_message_pb.ListDocumentsRequest {
    const result: sierra_message_pb.ListDocumentsRequest = this.factory('sierra_message_pb.ListDocumentsRequest');
    result.setOrgId(request.orgId);
    result.setProjectId(request.projectId);
    if (request.timestampFrom) {
      result.setTimestampFrom(request.timestampFrom.getTime());
    }
    if (request.timestampTo) {
      result.setTimestampTo(request.timestampTo.getTime());
    }
    if (request.cursor) {
      result.setCursor(request.cursor);
    }
    if (request.limit) {
      result.setLimit(request.limit);
    }
    return result;
  }

  public getDocumentRequest(request: GetDocumentRequest): sierra_message_pb.GetDocumentRequest {
    const result: sierra_message_pb.GetDocumentRequest = this.factory('sierra_message_pb.GetDocumentRequest');
    result.setOrgId(request.orgId);
    result.setDocumentId(request.documentId);
    return result;
  }

  public downloadDocumentRequest(request: DownloadDocumentRequest): sierra_message_pb.DownloadDocumentRequest {
    const result: sierra_message_pb.DownloadDocumentRequest = this.factory('sierra_message_pb.DownloadDocumentRequest');
    result.setOrgId(request.orgId);
    result.setDocumentId(request.documentId);
    return result;
  }

  public documentMeta(): DataMapper<sierra_message_pb.DocumentMeta, DocumentMeta> {
    return (response) => {
      // all the fields are `optional`, so a zero is a valid value, and only an absent one means it's not set
      const result: DocumentMeta = {};
      const total = response.getTotal();
      if (response.hasTotal() && total) {
        result.total = this.money()(total);
      }
      const periodFrom = response.getPeriodFrom();
      if (response.hasPeriodFrom() && periodFrom !== undefined) {
        result.periodFrom = new Date(periodFrom);
      }
      const periodTo = response.getPeriodTo();
      if (response.hasPeriodTo() && periodTo !== undefined) {
        result.periodTo = new Date(periodTo);
      }
      const at = response.getAt();
      if (response.hasAt() && at !== undefined) {
        result.at = new Date(at);
      }
      const paymentId = response.getPaymentId();
      if (response.hasPaymentId() && paymentId !== undefined) {
        result.paymentId = paymentId;
      }
      return result;
    };
  }

  public document(): DataMapper<sierra_message_pb.Document, Document> {
    return (response) => {
      const meta = response.getMeta();
      const base: DocumentBase = {
        documentId: response.getDocumentId(),
        orgId: response.getOrgId(),
        projectId: response.getProjectId(),
        issuedAt: new Date(response.getIssuedAt()),
        meta: meta ? this.documentMeta()(meta) : {},
      };
      setIfNotEmpty(base, 'title', response.getTitle());
      const status: DocumentStatus = response.getStatus().valueOf();
      if (status === DocumentStatus.READY) {
        return {
          ...base,
          status,
          contentType: response.getContentType(),
          size: response.getSize(),
        };
      }
      // the file is described only once it's made. Before that the server leaves the fields empty, so they're
      // not copied, as a zero size would be misleading
      return {...base, status};
    };
  }

  public downloadLink(): DataMapper<sierra_message_pb.DownloadLink, DownloadLink> {
    return (response) => ({
      url: response.getUrl(),
      expiresAt: new Date(response.getExpiresAt()),
      contentType: response.getContentType(),
    });
  }

  /**
   * Converts a sum the server must always provide, and fails if it's missing instead of making up a zero in an unknown currency.
   */
  private requiredMoney(value: sierra_message_pb.Money | undefined, field: string, message: string): Money {
    if (!value) {
      throw new Error(`No ${field} in ${message}`);
    }
    return this.money()(value);
  }

}

/**
 * Sets the value only when it's not empty, because a proto3 string has no presence and an empty one means it's not set.
 */
function setIfNotEmpty<T, K extends keyof T>(target: T, key: K, value: string): void {
  if (value.length > 0) {
    target[key] = value as T[K];
  }
}