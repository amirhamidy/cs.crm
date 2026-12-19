"use client";

import axiosInstance from "@/lib/axiosInstance";
import { dedupe, fetchPage, invalidate, toPaginated } from "./_core";
import type { Paginated } from "@/types/pagination";
import type {
  ApproveWorkflowPayload,
  CloseWorkflowPayload,
  OrderWorkflowDetail,
  OrderWorkflowListItem,
  PaymentWorkflowPayload,
  RejectWorkflowPayload,
  ShipWorkflowPayload,
  WorkflowItemInput,
  WorkflowStage,
  WorkflowStatus,
} from "@/types/orderWorkflow";

const KEY = "orderWorkflow:";
const BASE = "/order_workflow/api/v1";

const urls = {
  list: `${BASE}/list/`,
  detail: (id: number) => `${BASE}/${id}/`,
  approve: (id: number) => `${BASE}/${id}/approve/`,
  reject: (id: number) => `${BASE}/${id}/reject/`,
  ship: (id: number) => `${BASE}/${id}/ship/`,
  payments: (id: number) => `${BASE}/${id}/payments/`,
  close: (id: number) => `${BASE}/${id}/close/`,
  sync: (id: number) => `${BASE}/${id}/sync/`,
  items: (id: number) => `${BASE}/${id}/items/`,
  photo: (id: number) => `${BASE}/${id}/photo/`,
  photoDelete: (id: number, imageId: number) => `${BASE}/${id}/photos/${imageId}/`,
  startOrder: (orderId: number) => `${BASE}/orders/${orderId}/start/`,
  startTask: (taskId: number) => `${BASE}/tasks/${taskId}/start/`,
};

export interface OrderWorkflowListParams {
  page?: number;
  page_size?: number;
  stage?: WorkflowStage;
  status?: WorkflowStatus;
  actionable?: boolean | 1;
}

export const orderWorkflowApi = {
  page: (
    params: OrderWorkflowListParams,
    signal?: AbortSignal,
  ): Promise<Paginated<OrderWorkflowListItem>> =>
    fetchPage<OrderWorkflowListItem>(urls.list, params, signal),

  list: (params: OrderWorkflowListParams = {}) =>
    dedupe(`${KEY}list:${JSON.stringify(params)}`, async () =>
      toPaginated<OrderWorkflowListItem>(
        (await axiosInstance.get(urls.list, { params })).data,
      ),
    ),

  get: async (id: number, signal?: AbortSignal) =>
    (await axiosInstance.get<OrderWorkflowDetail>(urls.detail(id), { signal })).data,

  approve: async (id: number, payload: ApproveWorkflowPayload = {}) => {
    const { data } = await axiosInstance.post<OrderWorkflowDetail>(
      urls.approve(id),
      payload,
    );
    invalidate(KEY);
    return data;
  },

  reject: async (id: number, payload: RejectWorkflowPayload) => {
    const { data } = await axiosInstance.post<OrderWorkflowDetail>(
      urls.reject(id),
      payload,
    );
    invalidate(KEY);
    return data;
  },

  ship: async (id: number, payload: ShipWorkflowPayload = {}) => {
    const { data } = await axiosInstance.post<OrderWorkflowDetail>(
      urls.ship(id),
      payload,
    );
    invalidate(KEY);
    return data;
  },

  addPayment: async (id: number, payload: PaymentWorkflowPayload) => {
    const { data } = await axiosInstance.post<OrderWorkflowDetail>(
      urls.payments(id),
      payload,
    );
    invalidate(KEY);
    return data;
  },

  close: async (id: number, payload: CloseWorkflowPayload) => {
    const { data } = await axiosInstance.post<OrderWorkflowDetail>(
      urls.close(id),
      payload,
    );
    invalidate(KEY);
    return data;
  },

  sync: async (id: number) => {
    const { data } = await axiosInstance.post<OrderWorkflowDetail>(
      urls.sync(id),
    );
    invalidate(KEY);
    return data;
  },

  setItems: async (id: number, items: WorkflowItemInput[]) => {
    const { data } = await axiosInstance.post<OrderWorkflowDetail>(urls.items(id), { items });
    invalidate(KEY);
    return data;
  },

  uploadPhotos: async (
    id: number,
    images: File[],
    onProgress?: (percent: number) => void,
  ) => {
    const form = new FormData();
    images.forEach((image) => form.append("images", image));
    const { data } = await axiosInstance.post<OrderWorkflowDetail>(urls.photo(id), form, {
      onUploadProgress: (event) => {
        if (event.total) onProgress?.(Math.round((event.loaded / event.total) * 100));
      },
    });
    invalidate(KEY);
    return data;
  },

  deletePhoto: async (id: number, imageId: number) => {
    const { data } = await axiosInstance.delete<OrderWorkflowDetail>(
      urls.photoDelete(id, imageId),
    );
    invalidate(KEY);
    return data;
  },

  startForOrder: async (orderId: number) => {
    const { data } = await axiosInstance.post<OrderWorkflowDetail>(
      urls.startOrder(orderId),
    );
    invalidate(KEY);
    return data;
  },

  startForTask: async (taskId: number) => {
    const { data } = await axiosInstance.post<OrderWorkflowDetail>(
      urls.startTask(taskId),
    );
    invalidate(KEY);
    return data;
  },
};
