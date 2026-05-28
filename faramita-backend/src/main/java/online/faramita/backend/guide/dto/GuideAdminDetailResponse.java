package online.faramita.backend.guide.dto;

import online.faramita.backend.common.enums.GuideStatus;

import java.time.LocalDateTime;

public record GuideAdminDetailResponse(
    Long id,
    String slug,
    String title,
    String subtitle,
    String description,
    String logoUrl,
    String markdownContent,
    String mainActionType,
    String mainExternalUrl,
    Long mainFileId,
    String mainLinkLabel,
    String secondaryActionType,
    String secondaryExternalUrl,
    Long secondaryFileId,
    String secondaryLinkLabel,
    String downloadUrl,
    String downloadLabel,
    String webVersionUrl,
    String webVersionLabel,
    GuideStatus status,
    Integer sortOrder,
    Long createdBy,
    Long updatedBy,
    LocalDateTime createdAt,
    LocalDateTime updatedAt
) {
}
