package cn.nobeta.backend.guide.dto;

import cn.nobeta.backend.common.enums.GuideStatus;

public record GuidePublicDetailResponse(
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
    Integer sortOrder
) {
}
