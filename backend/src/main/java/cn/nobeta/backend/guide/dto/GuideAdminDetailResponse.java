package cn.nobeta.backend.guide.dto;

import cn.nobeta.backend.common.enums.GuideStatus;

import java.time.LocalDateTime;

public record GuideAdminDetailResponse(
    Long id,
    String slug,
    String title,
    String subtitle,
    String description,
    String logoUrl,
    String mainUrl,
    String mainLabel,
    String subUrl,
    String subLabel,
    String markdownContent,
    GuideStatus status,
    Integer sortOrder,
    Long createdBy,
    Long updatedBy,
    LocalDateTime createdAt,
    LocalDateTime updatedAt
) {
}
