package online.faramita.backend.guide.dto;

import online.faramita.backend.common.enums.GuideStatus;

import java.time.LocalDateTime;

public record GuideAdminListItemResponse(
    Long id,
    String slug,
    String title,
    GuideStatus status,
    Integer sortOrder,
    LocalDateTime updatedAt
) {
}
