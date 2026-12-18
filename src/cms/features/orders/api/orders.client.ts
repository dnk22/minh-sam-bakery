import { cmsBrowserApi } from "@/cms/lib/api/static-runtime";

import { isOrder, isOrderList } from "../lib/order-data";
import { ORDER_VIEW_CONFIG } from "../lib/order-views";
import type { Order, OrderList, OrderListParams, OrderView, UpdateOrderStatusInput } from "../types";

export async function getOrders(
  view: OrderView, params: OrderListParams, signal?: AbortSignal,
): Promise<OrderList> {
  const config = ORDER_VIEW_CONFIG[view];
  return (await cmsBrowserApi.authenticated({
    path: config.endpoint === "history" ? "/api/v1/orders/history" : "/api/v1/orders",
    query: {
      page: params.page,
      limit: params.limit,
      createdFrom: params.createdFrom,
      createdTo: params.createdTo,
      search: params.search,
      status: [...config.statuses],
      deliveryDate: params.deliveryDate,
      deliveryTime: params.deliveryTime,
    },
    cache: "no-store",
    signal,
    validate: isOrderList,
  })).data;
}

export async function getOrder(id: string, signal?: AbortSignal): Promise<Order> {
  return (await cmsBrowserApi.authenticated({
    path: `/api/v1/orders/${encodeURIComponent(id)}`,
    cache: "no-store", signal, validate: isOrder,
  })).data;
}

export async function updateOrderStatus(
  id: string, input: UpdateOrderStatusInput, signal?: AbortSignal,
): Promise<Order> {
  return (await cmsBrowserApi.authenticated({
    path: `/api/v1/orders/${encodeURIComponent(id)}/update`,
    method: "PUT", body: input, cache: "no-store", signal, validate: isOrder,
  })).data;
}
