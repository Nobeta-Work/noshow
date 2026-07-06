package online.faramita.backend.guide.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import online.faramita.backend.common.enums.GuideStatus;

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

    @NotBlank(message = "Markdown content cannot be empty")
    @Size(max = 50000, message = "Markdown content length cannot exceed 50000")
    String markdownContent,

    @Pattern(regexp = "^(EXTERNAL_URL|FILE)$", message = "mainActionType must be EXTERNAL_URL or FILE")
    String mainActionType,

    @Size(max = 500, message = "mainExternalUrl length cannot exceed 500")
    @Pattern(regexp = "^(https?://.+|/\\S+)$", message = "mainExternalUrl must be an absolute URL or site-relative path")
    String mainExternalUrl,
    
    Long mainFileId,

    @Size(max = 100, message = "mainLinkLabel length cannot exceed 100")
    String mainLinkLabel,

    @Pattern(regexp = "^(EXTERNAL_URL|FILE)$", message = "secondaryActionType must be EXTERNAL_URL or FILE")
    String secondaryActionType,

    @Size(max = 500, message = "secondaryExternalUrl length cannot exceed 500")
    @Pattern(regexp = "^(https?://.+|/\\S+)$", message = "secondaryExternalUrl must be an absolute URL or site-relative path")
    String secondaryExternalUrl,
    
    Long secondaryFileId,

    @Size(max = 100, message = "secondaryLinkLabel length cannot exceed 100")
    String secondaryLinkLabel,

    @Size(max = 500, message = "downloadUrl length cannot exceed 500")
    @Pattern(regexp = "^(https?://.+|/\\S+)$", message = "downloadUrl must be an absolute URL or site-relative path")
    String downloadUrl,

    @Size(max = 100, message = "downloadLabel length cannot exceed 100")
    String downloadLabel,

    @Size(max = 500, message = "webVersionUrl length cannot exceed 500")
    @Pattern(regexp = "^(https?://.+|/\\S+)$", message = "webVersionUrl must be an absolute URL or site-relative path")
    String webVersionUrl,

    @Size(max = 100, message = "webVersionLabel length cannot exceed 100")
    String webVersionLabel,

    @NotNull(message = "status cannot be null")
    GuideStatus status,

    @Min(value = 0, message = "sortOrder cannot be less than 0")
    @Max(value = 999999, message = "sortOrder cannot be greater than 999999")
    Integer sortOrder
) {
}

