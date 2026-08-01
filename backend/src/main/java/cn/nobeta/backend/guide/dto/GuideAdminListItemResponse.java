package cn.nobeta.backend.guide.dto;

import cn.nobeta.backend.common.enums.GuideStatus;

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
