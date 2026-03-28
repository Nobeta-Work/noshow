package online.faramita.backend.guide.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import online.faramita.backend.common.enums.GuideStatus;
import org.hibernate.validator.constraints.URL;

public record GuideUpsertRequest(
    @NotBlank(message = "slug 不能为空")
    @Pattern(regexp = "^[a-z0-9-]{2,64}$", message = "slug 仅支持小写字母、数字和短横线")
    String slug,

    @NotBlank(message = "标题不能为空")
    @Size(max = 100, message = "标题长度不能超过100")
    String title,

    @Size(max = 120, message = "副标题长度不能超过120")
    String subtitle,

    @NotBlank(message = "简介不能为空")
    @Size(max = 300, message = "简介长度不能超过300")
    String description,

    @Size(max = 500, message = "logoUrl 长度不能超过500")
    @URL(message = "logoUrl 必须是合法 URL")
    String logoUrl,

    @NotBlank(message = "Markdown 内容不能为空")
    @Size(max = 50000, message = "Markdown 内容长度不能超过50000")
    String markdownContent,

    @Size(max = 500, message = "downloadUrl 长度不能超过500")
    @URL(message = "downloadUrl 必须是合法 URL")
    String downloadUrl,

    @Size(max = 100, message = "downloadLabel 长度不能超过100")
    String downloadLabel,

    @Size(max = 500, message = "webVersionUrl 长度不能超过500")
    @URL(message = "webVersionUrl 必须是合法 URL")
    String webVersionUrl,

    @Size(max = 100, message = "webVersionLabel 长度不能超过100")
    String webVersionLabel,

    @NotNull(message = "状态不能为空")
    GuideStatus status,

    @Min(value = 0, message = "sortOrder 不能小于0")
    @Max(value = 999999, message = "sortOrder 不能大于999999")
    Integer sortOrder
) {
}
