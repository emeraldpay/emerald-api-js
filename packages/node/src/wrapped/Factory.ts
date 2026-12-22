import { MessageFactory } from '@emeraldpay/api';
import * as address_message_pb from '../generated/address.message_pb';
import * as auth_message_pb from '../generated/auth_pb';
import * as field_mask_pb from 'google-protobuf/google/protobuf/field_mask_pb';
import * as blockchain_pb from '../generated/blockchain_pb';
import * as common_pb from '../generated/common_pb';
import * as market_pb from '../generated/market_pb';
import * as sierra_message_pb from "../generated/sierra.message_pb";
import * as token_message_pb from '../generated/token.message_pb';
import * as transaction_message_pb from '../generated/transaction.message_pb';

export const classFactory: MessageFactory = (id: string) => {
  switch (id) {
      // Google Protobuf
    case 'field_mask_pb.FieldMask':
      return new field_mask_pb.FieldMask();
      // Common
    case 'common_pb.AnyAddress':
      return new common_pb.AnyAddress();
    case 'common_pb.Asset':
      return new common_pb.Asset();
    case 'common_pb.Chain':
      return new common_pb.Chain();
    case 'common_pb.Erc20Asset':
      return new common_pb.Erc20Asset();
    case 'common_pb.MultiAddress':
      return new common_pb.MultiAddress();
    case 'common_pb.SingleAddress':
      return new common_pb.SingleAddress();
    case 'common_pb.XpubAddress':
      return new common_pb.XpubAddress();
      // Auth
    case 'auth_pb.RefreshRequest':
      return new auth_message_pb.RefreshRequest();
    case 'auth_pb.AuthRequest':
      return new auth_message_pb.AuthRequest();
    case 'auth_pb.AuthResponse':
      return new auth_message_pb.AuthResponse();
    case 'auth_pb.ListTokensRequest':
      return new auth_message_pb.ListTokensRequest();
    case 'auth_pb.IssueTokenRequest':
      return new auth_message_pb.IssueTokenRequest();
    case 'auth_pb.UpdateTokenRequest':
      return new auth_message_pb.UpdateTokenRequest();
    case 'auth_pb.GetTokenRequest':
      return new auth_message_pb.GetTokenRequest();
    case 'auth_pb.DeleteTokenRequest':
      return new auth_message_pb.DeleteTokenRequest();
      // Address
    case 'address_message_pb.DescribeRequest':
      return new address_message_pb.DescribeRequest();
    case 'address_message_pb.DescribeXpubRequest':
      return new address_message_pb.DescribeXpubRequest();
      // Blockchain
    case 'blockchain_pb.AddressBalance':
      return new blockchain_pb.AddressBalance();
    case 'blockchain_pb.BalanceRequest':
      return new blockchain_pb.BalanceRequest();
    case 'blockchain_pb.EstimateFeeRequest':
      return new blockchain_pb.EstimateFeeRequest();
    case 'blockchain_pb.NativeCallItem':
      return new blockchain_pb.NativeCallItem();
    case 'blockchain_pb.NativeCallRequest':
      return new blockchain_pb.NativeCallRequest();
    case 'blockchain_pb.TxStatus':
      return new blockchain_pb.TxStatus();
    case 'blockchain_pb.TxStatusRequest':
      return new blockchain_pb.TxStatusRequest();
      // Market
    case 'market_pb.GetRateRequest':
      return new market_pb.GetRateRequest();
    case 'market_pb.GetRatesRequest':
      return new market_pb.GetRatesRequest();
    case 'market_pb.SubscribeRateRequest':
      return new market_pb.SubscribeRateRequest();
    case 'market_pb.Pair':
      return new market_pb.Pair();
    case 'common_pb.BlockRef':
      return new common_pb.BlockRef();
      // Token
    case 'token_message_pb.AddressAllowanceRequest':
      return new token_message_pb.AddressAllowanceRequest();
    case 'token_message_pb.AddressTokenRequest':
      return new token_message_pb.AddressTokenRequest();
      // Transaction
    case 'transaction_message_pb.GetTransactionsRequest':
      return new transaction_message_pb.GetTransactionsRequest();
    case 'transaction_message_pb.SubscribeTransactionsRequest':
      return new transaction_message_pb.SubscribeTransactionsRequest();
      // Sierra
    case 'sierra_message_pb.CreateProjectRequest':
      return new sierra_message_pb.CreateProjectRequest();
    case 'sierra_message_pb.ListProjectsRequest':
      return new sierra_message_pb.ListProjectsRequest();
    case 'sierra_message_pb.GetProjectRequest':
      return new sierra_message_pb.GetProjectRequest();
    case 'sierra_message_pb.UpdateProjectRequest':
      return new sierra_message_pb.UpdateProjectRequest();
    case 'sierra_message_pb.GetOrgRequest':
      return new sierra_message_pb.GetOrgRequest();
    case 'sierra_message_pb.GetRequestCountRequest':
      return new sierra_message_pb.GetRequestCountRequest();
    case 'sierra_message_pb.GetTokenStatRequest':
      return new sierra_message_pb.GetTokenStatRequest();
    case 'sierra_message_pb.GetLogsRequest':
      return new sierra_message_pb.GetLogsRequest();
    case 'sierra_message_pb.GetCostsRequest':
      return new sierra_message_pb.GetCostsRequest();
    case 'sierra_message_pb.GetOrgBillingRequest':
      return new sierra_message_pb.GetOrgBillingRequest();
    case 'sierra_message_pb.GetProjectBillingRequest':
      return new sierra_message_pb.GetProjectBillingRequest();
    case 'sierra_message_pb.GetBalanceRequest':
      return new sierra_message_pb.GetBalanceRequest();
    case 'sierra_message_pb.GetAccountHistoryRequest':
      return new sierra_message_pb.GetAccountHistoryRequest();
    case 'sierra_message_pb.RequestDocumentRequest':
      return new sierra_message_pb.RequestDocumentRequest();
    case 'sierra_message_pb.StatementRequest':
      return new sierra_message_pb.StatementRequest();
    case 'sierra_message_pb.StatementUsage':
      return new sierra_message_pb.StatementUsage();
    case 'sierra_message_pb.StatementPayment':
      return new sierra_message_pb.StatementPayment();
    case 'sierra_message_pb.ListDocumentsRequest':
      return new sierra_message_pb.ListDocumentsRequest();
    case 'sierra_message_pb.GetDocumentRequest':
      return new sierra_message_pb.GetDocumentRequest();
    case 'sierra_message_pb.DownloadDocumentRequest':
      return new sierra_message_pb.DownloadDocumentRequest();

    default:
      throw Error(`Unsupported type: ${id}`);
  }
};
