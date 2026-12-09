import axiosInstance from "@/lib/axiosInstance";
import { apiRoutes } from "../apiRoutes";
import type {
  TransferRequest,
  ApproveTransferPayload,
  RejectTransferPayload,
  TransferRequestStatus,
} from "@/types/transferRequest";
import type { TaskItem } from "@/types/task";

interface FetchTransferRequestsParams {
  status?: TransferRequestStatus;
  task?: number;
}

export async function fetchTransferRequests(
  params?: FetchTransferRequestsParams
): Promise<TransferRequest[]> {
  const searchParams = new URLSearchParams();
  if (params?.status) searchParams.append("status", params.status);
  if (params?.task) searchParams.append("task", params.task.toString());

  const url = params
    ? `${apiRoutes.transferRequests}?${searchParams.toString()}`
    : apiRoutes.transferRequests;

  const response = await axiosInstance.get<{ results: TransferRequest[] } | TransferRequest[]>(url);
  // Handle both paginated and non-paginated responses
  const data = response.data;
  return Array.isArray(data) ? data : (data.results || []);
}

export async function fetchTransferRequest(
  id: number
): Promise<TransferRequest> {
  const response = await axiosInstance.get<TransferRequest>(
    apiRoutes.transferRequest(id)
  );
  return response.data;
}

export async function approveTransferRequest(
  id: number,
  payload: ApproveTransferPayload
): Promise<TaskItem> {
  const response = await axiosInstance.post<TaskItem>(
    apiRoutes.approveTransferRequest(id),
    payload
  );
  return response.data;
}

export async function rejectTransferRequest(
  id: number,
  payload: RejectTransferPayload
): Promise<TaskItem> {
  const response = await axiosInstance.post<TaskItem>(
    apiRoutes.rejectTransferRequest(id),
    payload
  );
  return response.data;
}
