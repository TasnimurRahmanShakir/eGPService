export interface ProblemDetails {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  errors?: Record<string, string[]>;
}

export interface CursorPagedResult<T> {
  items: T[];
  nextCursor: number | null;
  prevCursor: number | null;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  totalCount: number;
}

export interface ClientDto {
  id: number;
  name: string;
  phone: string;
  email: string;
  openingBalance: number;
  openingBalanceType: number; // 0 = Advance, 1 = Due
  openingBalanceTypeName: 'Advance' | 'Due';
  currentAdvance: number;
  currentDue: number;
  totalCharge: number;
  totalPayment: number;
  totalDiscount: number;
  netBalance: number;
  hasPurchasedSolution: boolean;
  solutionValidUptoUtc: string | null;
  createdAtUtc: string;
  createdBy: string;
  canEditOpeningBalance?: boolean;
}

export interface SubscriptionDto {
  id: number;
  solutionName: string;
  startDateUtc: string;
  validUptoUtc: string;
  isActive: boolean;
}

export interface ClientTenderSummaryDto {
  id: number;
  tenderId: string;
  closingDateTimeUtc: string;
  department: string;
  chargeAmount: number;
  totalPaid: number;
  dueAmount: number;
}

export interface ClientLedgerTransactionDto {
  id: number;
  amount: number;
  referenceType: string;
  description: string;
  transactionDateUtc: string;
  referenceId: number | null;
  debitAmount?: number;
  creditAmount?: number;
  transactionCategory?: string;
  paymentChannel?: string;
  referenceDocumentNo?: string;
}

export interface ClientDetailDto extends ClientDto {
  subscriptions: SubscriptionDto[];
  tenders: ClientTenderSummaryDto[];
  ledgerTransactions?: ClientLedgerTransactionDto[];
}

export interface TendererMappingDto {
  tendererId: number;
  clientId?: number;
  clientName?: string;
  tendererName: string;
  username: string;
  mailId: string;
  password?: string;
  passwordStatus: string;
  liquid1Status?: boolean | null;
  liquid2Status?: boolean | null;
  boQStatus?: boolean | null;
  liquidStatus?: boolean | null;
  jvcaStatus: boolean | null;
  submitStatus: boolean | null;
  fillStatus: boolean | null;
  mapStatus: boolean | null;
  rateStatus: boolean | null;
  lessPercentage: number | null;
  chargeAmount: number;
  remarks?: string;
  totalPaid?: number;
  dueAmount?: number;
}

export interface TenderClientDto {
  id: number;
  tenderId: number;
  clientId: number;
  clientName: string;
  phone?: string | null;
  totalChargeAmount: number;
  totalPaidAmount?: number;
  totalDueAmount?: number;
  tenderers: TendererMappingDto[];
}

export interface TenderDto {
  id: number;
  clientId: number | null;
  clientName: string | null;
  tenderId: string;
  closingDateTimeUtc: string;
  department: string;
  liquidAssetAmount: number;
  appCode: string;
  totalChargeAmount: number;
  totalPaidAmount?: number;
  totalDueAmount?: number;
  chargeAmount: number;
  totalPaid?: number;
  dueAmount?: number;
  createdAtUtc: string;
  clients?: TenderClientDto[];
  tenderers: TendererMappingDto[];
}

export interface TenderClosingIndexDto {
  date: string;
  dateUtc: string;
  tenderCount: number;
  clientCount: number;
  totalChargeAmount: number;
}

export interface TenderPaymentDto {
  id: number;
  clientId: number;
  clientName?: string;
  amountPaid: number;
  paymentDateUtc: string;
  paymentMethod: string;
  remarks: string;
  tendererId?: number | null;
  tendererName?: string;
}

export interface TenderDetailDto extends TenderDto {
  clients?: TenderClientDto[];
  tenderers: TendererMappingDto[];
  payments: TenderPaymentDto[];
}

export interface TendererDto {
  id: number;
  name: string;
  username: string;
  password?: string;
  createdAtUtc: string;
}

export interface AuditLogDto {
  id: number;
  moduleName: string;
  recordId: number;
  actionType: string;
  actionMessage: string;
  ipAddress: string;
  deviceInfo: string;
  osInfo: string;
  userAgent: string;
  timestampUtc: string;
  performedBy: string;
  userId?: number | null;
  username?: string | null;
  sessionId?: string | null;
  category?: string;
  oldValuesJson?: string | null;
  newValuesJson?: string | null;
  changedColumns?: string | null;
  status?: string;
}

export enum PortalType {
  AdminPortal = 1,
  ClientPortal = 2
}

export enum PermissionCategory {
  Menu = 1,
  Tab = 2,
  Action = 3,
  DataVisibility = 4
}

export enum PermissionOverrideEffect {
  Grant = 1,
  Deny = 2
}

export enum DataScopeType {
  All = 1,
  OwnOnly = 2,
  TenantOnly = 3,
  TenantOwnOnly = 4
}

export interface DataScopeDto {
  scopeType: DataScopeType;
  maxHistoryDays?: number | null;
}

export interface RoleDataScopeDto {
  moduleName: string;
  scopeType: DataScopeType;
  maxHistoryDays?: number | null;
}

export interface AuthMeResponse {
  userId: number;
  username: string;
  fullName: string;
  targetPortal: PortalType;
  clientId?: number | null;
  isSystemAdmin: boolean;
  isTenantAdmin: boolean;
  currentSessionId?: string | null;
  roles: string[];
  permissions: string[];
  dataScopes: Record<string, DataScopeDto>;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAtUtc: string;
  sessionExpiresAtUtc: string;
  rememberMe: boolean;
  sessionId: string;
  user: AuthMeResponse;
}

export interface RefreshResponse {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAtUtc: string;
  sessionExpiresAtUtc: string;
  rememberMe: boolean;
  sessionId: string;
}

export interface UserSessionDto {
  id: string;
  userId: number;
  username: string;
  fullName: string;
  deviceName: string;
  deviceType: string;
  browser: string;
  osInfo: string;
  ipAddress: string;
  rememberMe: boolean;
  loginAtUtc: string;
  lastActivityAtUtc: string;
  expiresAtUtc: string;
  isRevoked: boolean;
  isCurrent: boolean;
}

export interface PermissionItemDto {
  id: number;
  key: string;
  targetPortal: PortalType;
  menuGroup?: string | null;
  category: PermissionCategory;
  module: string;
  displayName: string;
  description: string;
  displayOrder: number;
}

export interface PermissionCatalogResponse {
  permissions: PermissionItemDto[];
  scopedModules: string[];
}

export interface RoleDto {
  id: number;
  name: string;
  description: string;
  targetPortal: PortalType;
  clientId?: number | null;
  isSystemRole: boolean;
  isSystemAdmin: boolean;
  isActive: boolean;
  userCount: number;
  permissionKeys: string[];
  dataScopes: RoleDataScopeDto[];
}

export interface UserRoleSummaryDto {
  roleId: number;
  roleName: string;
}

export interface UserPermissionOverrideDto {
  permissionKey: string;
  effect: PermissionOverrideEffect;
  reason?: string | null;
}

export interface UserDto {
  id: number;
  username: string;
  fullName: string;
  email?: string | null;
  phone?: string | null;
  targetPortal: PortalType;
  clientId?: number | null;
  clientName?: string | null;
  isSystemAdmin: boolean;
  isTenantAdmin: boolean;
  isActive: boolean;
  mustChangePassword: boolean;
  failedLoginCount: number;
  lockoutEndUtc?: string | null;
  lastLoginAtUtc?: string | null;
  createdAtUtc: string;
  roles: UserRoleSummaryDto[];
  permissionOverrides: UserPermissionOverrideDto[];
  dataScopes: RoleDataScopeDto[];
  activeSessionsCount: number;
}

export interface CashCollectionDto {
  id: number;
  voucherNo: string;
  clientId: number;
  clientName: string;
  clientPhone?: string | null;
  totalDueBefore: number;
  amountCollected: number;
  discountAmount: number;
  totalDueAfter: number;
  paymentMethod: string;
  trxId?: string | null;
  senderPhone?: string | null;
  bankName?: string | null;
  branchName?: string | null;
  bankAccountNo?: string | null;
  chequeNo?: string | null;
  chequeDate?: string | null;
  referenceNo?: string | null;
  remarks: string;
  collectionDateUtc: string;
  collectedById: string;
  collectedByName: string;
  createdAtUtc: string;
}

export interface CashCollectionSummaryDto {
  totalCollectedToday: number;
  totalCollectedThisMonth: number;
  totalCollectedAllTime: number;
  totalMarketDue: number;
  totalVouchersCount: number;
  totalCollectedLastMonth?: number;
  dailyTrend?: number[];
}


export interface TenderSaleDto {
  id: number;
  date?: string | null;
  organization: string;
  workName: string;
  tenderId: string;
  license: string;
  documentFee: number;
  paymentBy: string;
  ts: number;
  margin: number;
  poCommission: number;
  cs: number;
  pg: number;
  tenderWinner: string;
  workValue: number;
  sell: number;
  totalInvest: number;
  commission: number;
  paid: number;
  totalDiscount: number;
  due: number;
  soldClient: string;
  soldClientPhone: string;
  remarks: string;
  createdAtUtc: string;
  createdBy: string;
  lastModifiedAtUtc?: string | null;
  modifiedBy?: string | null;
}

export interface TenderSaleSummaryDto {
  totalCount: number;
  totalWorkValue: number;
  totalSell: number;
  totalInvest: number;
  totalCommission: number;
  totalPaid: number;
  totalDiscount: number;
  totalDue: number;
}

export interface TenderSaleCashCollectionDto {
  id: number;
  voucherNo: string;
  tenderSaleId: number;
  tenderId?: string | null;
  organization?: string | null;
  soldClient?: string | null;
  soldClientPhone?: string | null;
  totalDueBefore: number;
  amountCollected: number;
  discountAmount: number;
  totalDueAfter: number;
  paymentMethod: string;
  trxId?: string | null;
  senderPhone?: string | null;
  bankName?: string | null;
  branchName?: string | null;
  bankAccountNo?: string | null;
  chequeNo?: string | null;
  chequeDate?: string | null;
  referenceNo?: string | null;
  remarks: string;
  collectionDateUtc: string;
  collectedById: string;
  collectedByName: string;
  createdAtUtc: string;
}
export enum InvoiceStatus {
  Unpaid = 'Unpaid',
  PartiallyPaid = 'PartiallyPaid',
  Paid = 'Paid',
  Cancelled = 'Cancelled'
}

export enum InvoiceType {
  Tender = 'Tender',
  OpeningBalance = 'OpeningBalance',
  TenderSale = 'TenderSale'
}

export interface InvoiceItemDto {
  id: number;
  invoiceId: number;
  tenderId?: number | null;
  tenderTendererMappingId?: number | null;
  description: string;
  quantity: number;
  unitPrice: number;
  amount: number;
}

export interface InvoicePaymentDto {
  id: number;
  invoiceId: number;
  voucherNo: string;
  paymentDateUtc: string;
  paymentMethod: string;
  amount: number;
  discountAmount: number;
  balanceAfter: number;
  remarks: string;
}

export interface InvoiceDto {
  id: number;
  invoiceNumber: string;
  clientId?: number | null;
  clientName?: string | null;
  clientPhone?: string | null;
  clientEmail?: string | null;
  tenderId?: number | null;
  tenderRefId?: string | null;
  tenderSaleId?: number | null;
  invoiceType: InvoiceType;
  invoiceDateUtc: string;
  status: InvoiceStatus;
  subTotalAmount: number;
  discountAmount: number;
  totalAmount: number;
  totalPaid: number;
  dueAmount: number;
  remarks: string;
  itemCount: number;
  items: InvoiceItemDto[];
  payments?: InvoicePaymentDto[];
}

export interface PaymentAccountDto {
  id: number;
  accountType: 'Bank' | 'MFS';
  providerName: string;
  accountName: string;
  accountNumber: string;
  branchName?: string | null;
  routingNumber?: string | null;
  accountCategory?: string | null;
  displayOrder: number;
  isActive: boolean;
}

export interface DashboardCashflowPointDto {
  label: string;
  collected: number;
  billed: number;
}

export interface DashboardMethodShareDto {
  method: string;
  amount: number;
  count: number;
}

export interface DashboardDebtorDto {
  id: number;
  name: string;
  sourceType: string;
  subLabel?: string | null;
  dueAmount: number;
}

export interface DashboardClosingTenderDto {
  id: number;
  tenderId: string;
  department: string;
  closingDateTimeUtc: string;
  clientCount: number;
  licenseCount: number;
}

export interface DashboardWorkloadPointDto {
  label: string;
  tenderCount: number;
  licenseCount: number;
}

export interface DashboardSummaryDto {
  period: string;
  periodLabel: string;
  cashCollected: number;
  previousCashCollected: number;
  totalInvoiced: number;
  tenderSalesRevenue: number;
  tenderSalesInvestment: number;
  tenderSalesNetProfit: number;
  totalClientDue: number;
  totalTenderSaleDue: number;
  totalMarketDue: number;
  totalTendersCount: number;
  activeClientsCount: number;
  subscribedClientsCount: number;
  closingSoonCount: number;
  activeLicensesCount: number;
  pendingSubmissionsCount: number;
  completedSubmissionsCount: number;
  pendingBoqCount: number;
  pendingRateCount: number;
  cashflowSeries: DashboardCashflowPointDto[];
  paymentMethodBreakdown: DashboardMethodShareDto[];
  topDebtors: DashboardDebtorDto[];
  upcomingClosings: DashboardClosingTenderDto[];
  closingWorkloadSeries: DashboardWorkloadPointDto[];
}

