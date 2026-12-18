import { hasPaymentProofImageSignature, isPaymentProofUploadResult, validatePaymentProofFile } from "../../../../lib/contracts/order/payment-proof.ts";
import { createBrowserApi } from "../../../../lib/api/browser-client.ts";
import { publicApi } from "../../../../lib/api/browser-public.ts";
import { BackendRequestError } from "../../../../lib/api/errors.ts";
import { permitsStaticSession } from "../../../../lib/api/static-deployment.ts";

export async function uploadPaymentProof(file: File, signal: AbortSignal, fetchImpl?: typeof fetch): Promise<string> {
  const validation = validatePaymentProofFile(file);
  if (validation) throw new Error(validation);
  if (!await hasPaymentProofImageSignature(file)) throw new Error("Nội dung ảnh không hợp lệ.");
  if (!fetchImpl && !permitsStaticSession(process.env.NEXT_PUBLIC_STATIC_CHECKOUT)) {
    throw new Error("Chưa thể tải chứng từ qua phiên bản này.");
  }
  const body = new FormData();
  body.append("files", file);
  const send = fetchImpl ? createBrowserApi({ fetchImpl, recoverSession: async () => null }).publicRequest : publicApi;
  try {
    const response = await send({ path: "/api/v1/public/upload/qr/pay", method: "POST", body, cache: "no-store",
      signal, timeoutMs: 40_000, validate: isPaymentProofUploadResult });
    if (response.code !== 201) throw new Error("Kết quả tải ảnh không hợp lệ. Vui lòng thử lại.");
    return response.data[0].url;
  } catch (error) {
    if (error instanceof BackendRequestError && error.status === 413) throw new Error("Ảnh quá lớn. Vui lòng chọn ảnh nhỏ hơn.");
    throw new Error("Không thể tải ảnh chứng từ. Vui lòng thử lại.");
  }
}
