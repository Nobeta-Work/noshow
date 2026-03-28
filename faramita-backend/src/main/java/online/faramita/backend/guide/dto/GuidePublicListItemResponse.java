package online.faramita.backend.guide.dto;

public record GuidePublicListItemResponse(
    String slug,
    String title,
    String subtitle,
    String description,
    String logoUrl,
    String mainLink,
    String mainLinkLabel,
    String secondaryLink,
    String secondaryLinkLabel,
    Integer sortOrder
) {
}
