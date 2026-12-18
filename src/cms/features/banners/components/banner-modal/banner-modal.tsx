"use client";
import { LoaderCircle, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { ResponsiveModal } from "@/cms/components/responsive-modal/responsive-modal";
import { useCmsConfirm } from "@/cms/context/cms-confirm";
import { CmsButton } from "@/cms/components/ui/button";
import { focusCmsFormIssue, useFormValidationFeedback } from "@/cms/hooks/use-form-validation-feedback";
import { useUnsavedChangesWarning } from "@/cms/hooks/use-unsaved-changes-warning";
import { CmsApiError } from "@/cms/lib/api/errors";
import { notify } from "@/cms/lib/notifications";
import { useBannerForm } from "../../hooks/use-banner-form";
import { useBannerMutations } from "../../hooks/use-banner-mutations";
import { useBannerDetail } from "../../hooks/use-banners";
import { formToBannerCreate, formToBannerPatch } from "../../schemas/banner.schema";
import type { Banner, BannerFormValues, BannerModalState } from "../../types";
import { BannerDetail } from "../banner-detail/banner-detail";
import { BannerFields } from "../banner-fields/banner-fields";
import styles from "./banner-modal.module.css";
const FORM_ID = "banner-form";
export function BannerModal({ state, onStateChange, onDelete }: { state: BannerModalState; onStateChange: (state: BannerModalState) => void; onDelete: (banner: Banner) => void }) { const askConfirm = useCmsConfirm(); const mode = state?.mode ?? "detail"; const detail = useBannerDetail(state && "id" in state ? state.id : undefined); const banner = detail.data; const form = useBannerForm({ state, banner }); const mutations = useBannerMutations(); const [uploads, setUploads] = useState({ desktop: false, mobile: false }); const isEditing = mode === "create" || mode === "edit"; const uploadPending = uploads.desktop || uploads.mobile; const pending = mutations.create.isPending || mutations.update.isPending; const onInvalid = useFormValidationFeedback<BannerFormValues>({ formId: FORM_ID }); useUnsavedChangesWarning(isEditing && (form.formState.isDirty || uploadPending)); const close = () => { setUploads({ desktop: false, mobile: false }); onStateChange(null); }; const confirmDiscard = async () => !pending && (
    !isEditing || (!form.formState.isDirty && !uploadPending) || await askConfirm({
      title: "Bỏ thay đổi?",
      message: "Bỏ các thay đổi chưa lưu?",
      confirmLabel: "Bỏ thay đổi",
      destructive: true,
    })
  ); const backendError = (error: unknown) => { if (error instanceof CmsApiError) { const fields = Object.entries(error.fields ?? {}).filter(([field]) => field in form.getValues()); fields.forEach(([field, message], index) => form.setError(field as keyof BannerFormValues, { message }, { shouldFocus: index === 0 })); form.setError("root.server", { message: error.message }); if (fields[0]) focusCmsFormIssue(FORM_ID, fields[0][0]); } else form.setError("root.server", { message: "Không thể lưu banner lúc này." }); };
  const submit = form.handleSubmit(async (values) => { if (uploadPending) { const message = "Hãy tải các ảnh đã chọn lên trước khi lưu."; const field = uploads.desktop ? "desktopImageUrl" : "mobileImageUrl"; form.setError(field, { message }); form.setError("root.server", { message }); notify.error(message, `validation:${FORM_ID}`); focusCmsFormIssue(FORM_ID, field); return; } try { let saved: Banner | null = null; if (mode === "create") saved = await mutations.create.mutateAsync(formToBannerCreate(values)); else if (banner) { const patch = formToBannerPatch(values, banner); if (!Object.keys(patch).length) { notify.info("Không có thay đổi để lưu.", "banner-no-changes"); return; } saved = await mutations.update.mutateAsync({ id: banner.id, input: patch }); } if (saved) onStateChange({ mode: "detail", id: saved.id }); } catch (error) { backendError(error); } }, onInvalid);
  const title = mode === "create" ? "Thêm banner" : mode === "edit" ? "Chỉnh sửa banner" : "Chi tiết banner";
  return <ResponsiveModal open={Boolean(state)} onOpenChange={(open) => { if (!open) close(); }} onBeforeClose={confirmDiscard} title={title} description={mode === "detail" ? "Thông tin banner hiện tại từ hệ thống." : "Tải ảnh lên trước khi lưu biểu mẫu."} size="xl" footer={state ? isEditing ? <><CmsButton type="button" variant="outline" disabled={pending} onClick={async () => { if (await confirmDiscard()) close(); }}>Hủy</CmsButton><CmsButton type="submit" form={FORM_ID} disabled={pending}>{pending ? <LoaderCircle className={styles.spin} aria-hidden="true" size={16} /> : null}Lưu banner</CmsButton></> : banner ? <><CmsButton type="button" variant="outline" onClick={() => onDelete(banner)}><Trash2 aria-hidden="true" size={16} /> Xóa</CmsButton><CmsButton type="button" onClick={() => onStateChange({ mode: "edit", id: banner.id })}><Pencil aria-hidden="true" size={16} /> Chỉnh sửa</CmsButton></> : null : null}>
    {!state ? null : (mode === "detail" || mode === "edit") && detail.isLoading ? <p className={styles.state}>Đang tải chi tiết…</p> : detail.error ? <div className={styles.state} role="alert"><p>{detail.error instanceof Error ? detail.error.message : "Không thể tải chi tiết."}</p><CmsButton type="button" variant="outline" onClick={() => detail.refetch()}>Thử lại</CmsButton></div> : mode === "detail" && banner ? <BannerDetail banner={banner} /> : isEditing ? <form id={FORM_ID} className={styles.form} noValidate onSubmit={submit} onChange={() => form.clearErrors("root.server")}><BannerFields form={form} onUploadPending={(key, value) => { setUploads((current) => ({ ...current, [key]: value })); if (!value) { form.clearErrors(key === "desktop" ? "desktopImageUrl" : "mobileImageUrl"); form.clearErrors("root.server"); } }} />{form.formState.errors.root?.server?.message ? <p className={styles.alert} role="alert">{form.formState.errors.root.server.message}</p> : null}<p className={styles.note}>Ảnh đã tải lên có thể vẫn được lưu nếu bạn đóng biểu mẫu hoặc lưu banner thất bại.</p></form> : <p className={styles.state}>Không tìm thấy banner.</p>}
  </ResponsiveModal>; }
