package cn.nobeta.backend.guide.dto;

import cn.nobeta.backend.common.enums.GuideStatus;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record GuideUpsertRequest(
    @NotBlank(message = "slug cannot be empty")
    @Pattern(regexp = "^[a-z0-9-]{2,64}$", message = "slug only supports lowercase letters, numbers, and dashes")
    String slug,

    @NotBlank(message = "title cannot be empty")
    @Size(max = 100, message = "title length cannot exceed 100")
    String title,

    @Size(max = 120, message = "subtitle length cannot exceed 120")
    String subtitle,

    @NotBlank(message = "description cannot be empty")
    @Size(max = 300, message = "description length cannot exceed 300")
    String description,

    @Size(max = 500, message = "logoUrl length cannot exceed 500")
    @Pattern(regexp = "^(https?://.+|/\\S+)$", message = "logoUrl must be an absolute URL or site-relative path")
    String logoUrl,

    @Size(max = 500, message = "mainUrl length cannot exceed 500")
    @Pattern(regexp = "^(https?://.+|/\\S+)$", message = "mainUrl must be an absolute URL or site-relative path")
    String mainUrl,

    @Size(max = 100, message = "mainLabel length cannot exceed 100")
    String mainLabel,

    @Size(max = 500, message = "subUrl length cannot exceed 500")
    @Pattern(regexp = "^(https?://.+|/\\S+)$", message = "subUrl must be an absolute URL or site-relative path")
    String subUrl,

    @Size(max = 100, message = "subLabel length cannot exceed 100")
    String subLabel,

    @Size(max = 50000, message = "Markdown content length cannot exceed 50000")
    String markdownContent,

    @NotNull(message = "status cannot be null")
    GuideStatus status,

    @Min(value = 0, message = "sortOrder cannot be less than 0")
    @Max(value = 999999, message = "sortOrder cannot be greater than 999999")
    Integer sortOrder
) {
}
