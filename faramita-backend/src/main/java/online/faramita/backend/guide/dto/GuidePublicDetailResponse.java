package online.faramita.backend.guide.dto;

public record GuidePublicDetailResponse(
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
    Integer sortOrder
) {
}
