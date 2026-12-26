export enum AuditAction {
  // Authentication actions
  LOGIN = 'LOGIN',
  LOGOUT = 'LOGOUT',
  PASSWORD_RESET = 'PASSWORD_RESET',
  PASSWORD_CHANGE = 'PASSWORD_CHANGE',

  // CRUD operations
  CREATE = 'CREATE',
  READ = 'READ',
  UPDATE = 'UPDATE',
  DELETE = 'DELETE',
  VIEW = 'VIEW',
  EXPORT = 'EXPORT',

  // Member-specific actions
  MEMBER_CREATED = 'MEMBER_CREATED',
  MEMBER_UPDATED = 'MEMBER_UPDATED',
  MEMBER_DELETED = 'MEMBER_DELETED',
  MEMBER_STATUS_CHANGED = 'MEMBER_STATUS_CHANGED',
  MEMBER_ROLE_ASSIGNED = 'MEMBER_ROLE_ASSIGNED',

  // Inventory actions
  INVENTORY_ITEM_CREATED = 'INVENTORY_ITEM_CREATED',
  INVENTORY_ITEM_UPDATED = 'INVENTORY_ITEM_UPDATED',
  INVENTORY_ITEM_DELETED = 'INVENTORY_ITEM_DELETED',
  INVENTORY_STOCK_ADDED = 'INVENTORY_STOCK_ADDED',
  INVENTORY_STOCK_REMOVED = 'INVENTORY_STOCK_REMOVED',
  INVENTORY_ITEM_TRANSFERRED = 'INVENTORY_ITEM_TRANSFERRED',
  INVENTORY_MOVEMENT = 'INVENTORY_MOVEMENT',
  STOCK_ADJUSTMENT = 'STOCK_ADJUSTMENT',

  // Group actions
  GROUP_CREATED = 'GROUP_CREATED',
  GROUP_UPDATED = 'GROUP_UPDATED',
  GROUP_MEMBER_ADDED = 'GROUP_MEMBER_ADDED',
  GROUP_MEMBER_REMOVED = 'GROUP_MEMBER_REMOVED',

  // Report actions
  REPORT_GENERATED = 'REPORT_GENERATED',
  REPORT_DOWNLOADED = 'REPORT_DOWNLOADED',

  // Bulk actions
  BULK_IMPORT = 'BULK_IMPORT',
  BULK_UPDATE = 'BULK_UPDATE',
  BULK_DELETE = 'BULK_DELETE',
  BULK_OPERATION = 'BULK_OPERATION',

  // Financial actions
  FINANCIAL_TRANSACTION = 'FINANCIAL_TRANSACTION',
  OFFERING_RECORDED = 'OFFERING_RECORDED',
  EXPENSE_CREATED = 'EXPENSE_CREATED',

  // System actions
  SYSTEM_CONFIG_CHANGED = 'SYSTEM_CONFIG_CHANGED',
  BACKUP_CREATED = 'BACKUP_CREATED',
  DATA_EXPORT = 'DATA_EXPORT',
}

export enum AuditEntity {
  MEMBER = 'MEMBER',
  USER = 'USER',
  GROUP = 'GROUP',
  UNIT = 'UNIT',
  MINISTRY = 'MINISTRY',
  INVENTORY_ITEM = 'INVENTORY_ITEM',
  INVENTORY_CATEGORY = 'INVENTORY_CATEGORY',
  INVENTORY_MOVEMENT = 'INVENTORY_MOVEMENT',
  SERVICE_REPORT = 'SERVICE_REPORT',
  FIRST_TIMER = 'FIRST_TIMER',
  ATTENDANCE = 'ATTENDANCE',
  FINANCIAL_TRANSACTION = 'FINANCIAL_TRANSACTION',
  OFFERING = 'OFFERING',
  EXPENSE = 'EXPENSE',
  SYSTEM = 'SYSTEM',
  SYSTEM_CONFIG = 'SYSTEM_CONFIG',
  AUDIT_LOG = 'AUDIT_LOG',
}

export enum AuditSeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical',
}

export interface AuditLog {
  _id: string;
  action: AuditAction;
  entityType: AuditEntity;
  entityId: string;
  performedBy: {
    _id: string;
    firstName: string;
    lastName: string;
    email: string;
    systemRoles: string[];
  };
  performedByName: string;
  performedByEmail: string;
  performedByRoles: string[];
  description?: string;
  oldValues?: Record<string, any>;
  newValues?: Record<string, any>;
  metadata?: {
    ipAddress?: string;
    userAgent?: string;
    source?: string;
    requestId?: string;
    sessionId?: string;
    location?: {
      country?: string;
      city?: string;
      coordinates?: [number, number];
    };
  };
  tableName?: string;
  severity: AuditSeverity;
  isSystemGenerated: boolean;
  relatedUnit?: {
    _id: string;
    name: string;
    type: string;
  };
  relatedDistrict?: {
    _id: string;
    name: string;
    type: string;
  };
  tags?: string[];
  timestamp: string;
  createdAt: string;
}

export interface AuditLogQuery {
  action?: AuditAction;
  entityType?: AuditEntity;
  entityId?: string;
  performedBy?: string;
  startDate?: string;
  endDate?: string;
  severity?: AuditSeverity;
  relatedUnit?: string;
  relatedDistrict?: string;
  tags?: string[];
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface AuditLogStatistics {
  actionCounts: Array<{ _id: string; count: number }>;
  entityCounts: Array<{ _id: string; count: number }>;
  severityCounts: Array<{ _id: string; count: number }>;
  dailyActivity: Array<{ _id: string; count: number }>;
  topUsers: Array<{
    _id: { id: string; name: string; email: string };
    count: number;
  }>;
  totalCount: number;
}