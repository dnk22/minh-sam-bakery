import { isCreateOrderInput, isOrder } from "../../../../lib/contracts/order/order.schema.ts";
import type { CreateOrderInput } from "../../../../lib/contracts/order/order.types.ts";
import { createBrowserApi } from "../../../../lib/api/browser-client.ts";
import { publicApi } from "../../../../lib/api/browser-public.ts";
import { BackendRequestError } from "../../../../lib/api/errors.ts";
import { permitsStaticSession } from "../../../../lib/api/static-deployment.ts";

export class CheckoutSubmitError extends Error {
  readonly uncertain: boolean;

  constructor(message: string, uncertain = false) {
    super(message);
    this.name = "CheckoutSubmitError";
    this.uncertain = uncertain;
  }
}

export async function createOrder(input: CreateOrderInput, fetchImpl?: typeof fetch) {
  if (!isCreateOrderInput(input) || JSON.stringify(input).length > 64_000) {
    throw new CheckoutSubmitError("Thông tin đặt hàng không hợp lệ.");
  }
  if (!fetchImpl && !permitsStaticSession(process.env.NEXT_PUBLIC_STATIC_CHECKOUT)) {
    throw new CheckoutSubmitError("Chưa thể đặt hàng qua phiên bản này.");
  }
  const send = fetchImpl ? createBrowserApi({ fetchImpl, recoverSession: async () => null }).publicRequest : publicApi;
  const uncertain = "Chưa xác minh được kết quả tạo đơn. Vui lòng liên hệ cửa hàng trước khi đặt lại.";
  try {
    const { data } = await send({ path: "/api/v1/public/orders/create", method: "POST", body: input,
      cache: "no-store", timeoutMs: 25_000, validate: isOrder });
    if (data.status !== "PENDING_CONFIRMATION") throw new CheckoutSubmitError(uncertain, true);
    return data;
  } catch (error) {
    if (error instanceof BackendRequestError && (error.kind === "http" || error.kind === "application") &&
        [400, 404, 409, 422, 429].includes(error.code ?? error.status ?? 0) &&
        (error.status ?? 500) < 500) {
      throw new CheckoutSubmitError("Không thể tạo đơn với thông tin hiện tại. Vui lòng kiểm tra lại sản phẩm và thông tin nhận bánh.");
    }
    throw new CheckoutSubmitError(uncertain, true);
  }
}
