package cn.nobeta.backend.guide.dto;

import cn.nobeta.backend.common.enums.GuideStatus;

public record GuidePublicListItemResponse(
    String slug,
    String title,
    String subtitle,
    String description,
    String logoUrl,
    GuideStatus status,
    String mainUrl,
    Integer sortOrder
) {
}
