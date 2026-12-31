export type AnalysisSection =
  | "sales"
  | "customers"
  | "warehouse"
  | "production"
  | "orders"
  | "purchasing";

export type AnalysisPeriod = "weekly" | "monthly" | "yearly";

export interface AnalyzePayload {
  section: AnalysisSection;
  period: AnalysisPeriod;
  question?: string;
}

export interface AnalyzeResponse {
  section: AnalysisSection;
  period: AnalysisPeriod;
  analysis: string;
  data: Record<string, unknown>;
}

/* ---------- ساختار داده‌ی هر بخش (همه اختیاری برای رندر مقاوم) ---------- */

export interface PercentChange {
  percent?: number;
  direction?: "up" | "down" | "flat";
}

export interface ChartPoint {
  key?: string;
  label?: string;
  value?: number;
}

export interface SalesData {
  sales_chart?: {
    period?: string;
    total?: number;
    empty?: boolean;
    points?: ChartPoint[];
  };
  cancelled_by_department?: {
    period?: string;
    total?: number;
    items?: { department_id?: number; name?: string; count?: number }[];
  };
}

export interface CustomersData {
  summary?: {
    employees?: { count?: number; change?: PercentChange };
    active_customers?: {
      count?: number;
      total?: number;
      percent?: number;
      change?: PercentChange;
    };
    projects_in_progress?: { count?: number; change?: PercentChange };
  };
  sources?: {
    period?: string;
    total?: number;
    items?: { name?: string; count?: number; percent?: number }[];
  };
}

export interface WarehouseData {
  low_stock_count?: number;
  low_stock_sample?: {
    product__name?: string;
    warehouse__name?: string;
    current_quantity?: number;
    minimum_stock?: number;
  }[];
  transactions?: {
    transaction_type?: string;
    count?: number;
    quantity?: number;
  }[];
}

export interface ProductionData {
  machines?: {
    machine__name?: string;
    hours?: number;
    produced?: number;
    waste?: number;
    standard_production?: number;
    standard_waste?: number;
  }[];
}

export interface OrdersData {
  open_by_stage_and_status?: {
    stage?: string;
    status?: string;
    count?: number;
  }[];
  not_updated_for_7_days?: { stage?: string; count?: number }[];
  payments_in_period?: { count?: number; total?: number };
}

export interface PurchasingData {
  purchase_tasks_by_status?: { status?: string; count?: number }[];
  quality_control_by_status?: { status?: string; count?: number }[];
}
