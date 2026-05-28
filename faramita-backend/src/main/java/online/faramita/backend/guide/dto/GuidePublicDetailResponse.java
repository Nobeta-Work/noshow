package online.faramita.backend.guide.dto;

public record GuidePublicDetailResponse(
    String slug,
    String title,
    String subtitle,
    String description,
    String logoUrl,
    String markdownContent,
    String mainActionType,
    String mainExternalUrl,
    Long mainFileId,
    String mainLinkLabel,
    String secondaryActionType,
    String secondaryExternalUrl,
    Long secondaryFileId,
    String secondaryLinkLabel,
    String downloadUrl,
    String downloadLabel,
    String webVersionUrl,
    String webVersionLabel,
    Integer sortOrder
) {
}
