import { cmsBrowserApi } from "./static-runtime";
import { isAllowedCmsUploadFolder, isUploadResult, validateImageUploadBatch, validateSingleImageUpload } from "./upload-validation";

export async function uploadCmsImage(file: File, folder: string, signal?: AbortSignal) {
  return (await uploadCmsImages([file], folder, signal))[0];
}

export async function uploadCmsImages(files: File[], folder: string, signal?: AbortSignal) {
  if (!isAllowedCmsUploadFolder(folder)) throw new Error("Thư mục upload không hợp lệ.");
  const validation = folder === "products" ? validateImageUploadBatch(files) : validateSingleImageUpload(files);
  if (validation) throw new Error(validation);
  const body = new FormData();
  files.forEach(file => body.append("files", file, file.name));
  const result = await cmsBrowserApi.authenticated({ path: "/api/v1/uploads/images", query: { folder }, method: "POST",
    body, signal, cache: "no-store", timeoutMs: 60_000, validate: isUploadResult });
  if (result.data.length !== files.length) throw new Error("Upload không trả về đủ URL ảnh.");
  return result.data.map(item => item.url);
}
