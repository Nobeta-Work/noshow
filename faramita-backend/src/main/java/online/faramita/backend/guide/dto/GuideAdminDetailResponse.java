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
    String mainLink,
    String mainLinkLabel,
    String secondaryLink,
    String secondaryLinkLabel,
    GuideStatus status,
    Integer sortOrder,
    Long createdBy,
    Long updatedBy,
    LocalDateTime createdAt,
    LocalDateTime updatedAt
) {
}
