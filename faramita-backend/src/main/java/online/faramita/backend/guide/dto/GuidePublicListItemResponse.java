package online.faramita.backend.guide.dto;

public record GuidePublicListItemResponse(
    String slug,
    String title,
    String subtitle,
    String description,
    String logoUrl,
    String downloadUrl,
    String downloadLabel,
    String webVersionUrl,
    String webVersionLabel,
    Integer sortOrder
) {
}
