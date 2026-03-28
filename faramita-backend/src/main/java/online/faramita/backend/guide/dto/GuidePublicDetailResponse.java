package online.faramita.backend.guide.dto;

public record GuidePublicDetailResponse(
    String slug,
    String title,
    String subtitle,
    String description,
    String logoUrl,
    String markdownContent,
    String downloadUrl,
    String downloadLabel,
    String webVersionUrl,
    String webVersionLabel,
    Integer sortOrder
) {
}
