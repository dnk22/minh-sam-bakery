"use client";
import { Controller, useWatch, type UseFormReturn } from "react-hook-form";
import { ImageUpload } from "@/cms/components/image-upload/image-upload";
import { CmsFormField } from "@/cms/components/ui/form-field/form-field";
import { CmsInput } from "@/cms/components/ui/input/input";
import { CmsFormSelect } from "@/cms/components/ui/select/select";
import { BANNER_POSITION_OPTIONS } from "@/lib/banner/positions";
import type { BannerFormValues } from "../../types";
import { BannerConfigFields } from "../banner-config-fields/banner-config-fields";
import styles from "./banner-fields.module.css";
export function BannerFields({
  form,
  onUploadPending,
}: {
  form: UseFormReturn<BannerFormValues>;
  onUploadPending: (key: "desktop" | "mobile", pending: boolean) => void;
}) {
  const selectedPosition = useWatch({ control: form.control, name: "position" });
  const errors = form.formState.errors;
  return (
    <div className={styles.sections}>
      <section>
        <h3>Thông tin hiển thị</h3>
        <div className={styles.grid}>
          <CmsFormField
            fieldName="title"
            htmlFor="banner-title"
            label="Tiêu đề"
            required
            error={errors.title?.message}
          >
            <CmsInput id="banner-title" {...form.register("title")} />
          </CmsFormField>
          <CmsFormField
            fieldName="position"
            htmlFor="banner-position"
            label="Vị trí"
            required
            error={errors.position?.message}
          >
            <CmsFormSelect
              id="banner-position"
              options={[
                { value: "", label: "Chọn vị trí" },
                ...BANNER_POSITION_OPTIONS.filter(option => option.value !== "products_hero" || selectedPosition === "products_hero"),
              ]}
              control={form.control}
              name="position"
            />
          </CmsFormField>
          <CmsFormField
            fieldName="link"
            htmlFor="banner-link"
            label="Liên kết"
            error={errors.link?.message}
            // description="Đường dẫn nội bộ bắt đầu bằng / hoặc URL http(s)."
          >
            <CmsInput
              id="banner-link"
              placeholder="/danh-muc/banh-kem"
              {...form.register("link")}
            />
          </CmsFormField>
          <CmsFormField
            fieldName="sortOrder"
            htmlFor="banner-sort"
            label="Thứ tự"
            error={errors.sortOrder?.message}
          >
            <CmsInput
              id="banner-sort"
              type="number"
              step="1"
              {...form.register("sortOrder", { valueAsNumber: true })}
            />
          </CmsFormField>
        </div>
      </section>
      <section>
        <h3>Hình ảnh</h3>
        <div className={styles.images}>
          <Controller
            control={form.control}
            name="desktopImageUrl"
            render={({ field }) => (
              <CmsFormField
                fieldName="desktopImageUrl"
                label="Ảnh desktop"
                required
                error={errors.desktopImageUrl?.message}
              >
                <ImageUpload
                  folder="banners"
                  value={field.value || null}
                  onChange={(url) => field.onChange(url ?? "")}
                  onPendingChange={(pending) =>
                    onUploadPending("desktop", pending)
                  }
                  altText="Ảnh banner desktop"
                  pendingMessage="Hãy tải ảnh desktop trước khi lưu banner."
                />
              </CmsFormField>
            )}
          />
          <Controller
            control={form.control}
            name="mobileImageUrl"
            render={({ field }) => (
              <CmsFormField
                fieldName="mobileImageUrl"
                label="Ảnh mobile"
                error={errors.mobileImageUrl?.message}
              >
                <ImageUpload
                  folder="banners"
                  value={field.value || null}
                  onChange={(url) => field.onChange(url ?? "")}
                  onPendingChange={(pending) =>
                    onUploadPending("mobile", pending)
                  }
                  altText="Ảnh banner mobile"
                  pendingMessage="Hãy tải ảnh mobile trước khi lưu banner."
                />
              </CmsFormField>
            )}
          />
        </div>
      </section>
      <BannerConfigFields form={form} key={selectedPosition} />
      <section>
        <h3>Lịch và trạng thái</h3>
        <div className={styles.grid}>
          <CmsFormField
            fieldName="startsAt"
            htmlFor="banner-start"
            label="Bắt đầu"
            error={errors.startsAt?.message}
          >
            <CmsInput
              id="banner-start"
              type="datetime-local"
              {...form.register("startsAt")}
            />
          </CmsFormField>
          <CmsFormField
            fieldName="endsAt"
            htmlFor="banner-end"
            label="Kết thúc"
            error={errors.endsAt?.message}
          >
            <CmsInput
              id="banner-end"
              type="datetime-local"
              {...form.register("endsAt")}
            />
          </CmsFormField>
        </div>
        <label className={styles.check} htmlFor="banner-active">
          <input
            id="banner-active"
            type="checkbox"
            {...form.register("isActive")}
          />{" "}
          Banner đang hoạt động
        </label>
      </section>
    </div>
  );
}
